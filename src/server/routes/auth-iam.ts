/**
 * ============================================================================
 * DOMAIN: Production Auth, Sessions, Strict 2FA, Role Profiles CRUD,
 *         Direct User Provisioning, Forced Password Reset & Security Settings
 * FILE: src/server/routes/auth-iam.ts
 * ============================================================================
 */

import { Hono } from 'hono';
import crypto from 'node:crypto';
import type { AppBindings } from '../types';
import { db } from '@/db';
import * as schema from '@/db/schema';
import { and, desc, eq, gt, inArray, isNull, sql } from 'drizzle-orm';
import {
  ACTIVE_ENTITY_COOKIE,
  PERMISSION_CATALOG,
  RESET_CHALLENGE_COOKIE,
  SESSION_COOKIE_NAME,
  TFA_CHALLENGE_COOKIE,
  TRUSTED_DEVICE_COOKIE,
  buildCookieHeader,
  buildOtpAuthUri,
  clearCookieHeader,
  createSignedToken,
  generateBackupCodes,
  generateSecureToken,
  generateTemporaryPassword,
  generateTotpSecret,
  hashBackupCode,
  hashPassword,
  isAdminPermissions,
  parseCookies,
  validatePasswordStrength,
  verifyPassword,
  verifySignedToken,
  verifyTotpCode,
} from '@/lib/auth-crypto';
import {
  invalidateSessionCache,
  requireAdmin,
  requireAuth,
  requirePermission,
  resolveUserSecurityContext,
} from '../middleware/auth-guard';
import {
  computeAuditHash,
  parseDeviceLabel,
  recordIsoAuditEvent,
} from '@/lib/iso-audit';
import { resolveUserUuid } from '@/lib/clean-url-resolver';

export const authIamRouter = new Hono<AppBindings>();

function parseUserAgentLabel(uaRaw: string | null | undefined): string {
  const ua = uaRaw || '';
  if (!ua || ua === 'Unknown Browser') return 'Web Browser';

  let browser = 'Web Browser';
  if (/EdgA?\/|EdgiOS\//i.test(ua)) browser = 'Microsoft Edge';
  else if (/OPR\/|Opera/i.test(ua)) browser = 'Opera';
  else if (/SamsungBrowser\//i.test(ua)) browser = 'Samsung Internet';
  else if (/Firefox\/|FxiOS\//i.test(ua)) browser = 'Mozilla Firefox';
  else if (/Chrome\/|CriOS\//i.test(ua)) browser = 'Google Chrome';
  else if (/Safari\//i.test(ua)) browser = 'Apple Safari';

  let os = '';
  if (/Windows NT/i.test(ua)) os = 'Windows';
  else if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS';
  else if (/Android/i.test(ua)) os = 'Android';
  else if (/Mac OS X|Macintosh/i.test(ua)) os = 'macOS';
  else if (/Linux/i.test(ua)) os = 'Linux';

  return os ? `${browser} on ${os}` : browser;
}

// ----------------------------------------------------------------------------
// Internal Helpers
// ----------------------------------------------------------------------------

async function getRootOrganization(orgId?: string | null) {
  if (orgId) {
    const [org] = await db
      .select()
      .from(schema.organizations)
      .where(eq(schema.organizations.id, orgId))
      .limit(1);
    if (org) return org;
  }
  const [holding] = await db
    .select()
    .from(schema.organizations)
    .where(eq(schema.organizations.isHoldingCompany, true))
    .limit(1);
  if (holding) return holding;

  const [first] = await db.select().from(schema.organizations).limit(1);
  return first || null;
}

async function getOrCreateSecurityPolicy(organizationId: string) {
  const [existing] = await db
    .select()
    .from(schema.enterpriseSecurityPolicies)
    .where(eq(schema.enterpriseSecurityPolicies.organizationId, organizationId))
    .limit(1);

  const [org] = await db
    .select()
    .from(schema.organizations)
    .where(eq(schema.organizations.id, organizationId))
    .limit(1);

  const orgSettings = (org?.settings || {}) as Record<string, unknown>;
  const allowEmailInvitations = Boolean(orgSettings.allowEmailInvitations ?? false);
  const rawEnforcement =
    (orgSettings.twoFactorPolicy as 'optional' | 'admins' | 'all' | undefined) ||
    (existing?.twoFactorEnforcement === 'mandatory_all'
      ? 'all'
      : existing?.twoFactorEnforcement === 'mandatory_admins'
        ? 'admins'
        : 'optional');
  const twoFactorPolicy: 'optional' | 'admins' | 'all' = rawEnforcement;

  if (existing) {
    return {
      policy: existing,
      allowEmailInvitations,
      twoFactorPolicy,
      org,
    };
  }

  const [created] = await db
    .insert(schema.enterpriseSecurityPolicies)
    .values({
      organizationId,
      twoFactorEnforcement: 'optional',
      sessionMaxIdleMinutes: 480,
      passwordMinLength: 10,
      passwordRequireNumbers: true,
      passwordRequireSymbols: true,
      passwordRequireUppercase: true,
    })
    .returning();

  return {
    policy: created,
    allowEmailInvitations,
    twoFactorPolicy,
    org,
  };
}

async function ensureDefaultRoleProfiles(organizationId: string) {
  const existingProfiles = await db
    .select()
    .from(schema.roleProfiles)
    .where(
      and(
        eq(schema.roleProfiles.organizationId, organizationId),
        isNull(schema.roleProfiles.deletedAt)
      )
    );

  if (existingProfiles.length > 0) {
    return existingProfiles;
  }

  const defaults = [
    {
      name: 'Super Administrator',
      code: 'ROLE_PROF_SUPER_ADMIN',
      description: 'Full administrative control across all entities, users, roles, and settings.',
      permissions: ['*'],
      isSystem: true,
    },
    {
      name: 'Group General Counsel',
      code: 'ROLE_PROF_GROUP_COUNSEL',
      description: 'Executive legal oversight with administrative governance and full approvals.',
      permissions: [
        'contracts.read',
        'contracts.create',
        'contracts.edit',
        'contracts.delete',
        'contracts.approve',
        'contracts.execute',
        'contracts.download',
        'templates.manage',
        'workflows.manage',
        'counterparties.manage',
        'departments.manage',
        'users.view',
        'users.manage',
        'users.reset_password',
        'audit.view',
      ],
      isSystem: true,
    },
    {
      name: 'Subsidiary Legal Counsel',
      code: 'ROLE_PROF_SUBSIDIARY_COUNSEL',
      description: 'Operational contract authoring, redlining, and approval within assigned entity.',
      permissions: [
        'contracts.read',
        'contracts.create',
        'contracts.edit',
        'contracts.approve',
        'contracts.execute',
        'contracts.download',
        'templates.manage',
        'counterparties.manage',
      ],
      isSystem: false,
    },
    {
      name: 'Department Contract Officer',
      code: 'ROLE_PROF_DEPT_OFFICER',
      description: 'Initiates and manages departmental contracts without administrative rights.',
      permissions: [
        'contracts.read',
        'contracts.create',
        'contracts.edit',
        'contracts.download',
      ],
      isSystem: false,
    },
    {
      name: 'Compliance & Audit Viewer',
      code: 'ROLE_PROF_AUDITOR',
      description: 'Read-only access to contracts and audit logs for compliance inspections.',
      permissions: ['contracts.read', 'audit.view', 'users.view'],
      isSystem: false,
    },
  ];

  const createdProfiles = [];
  for (const def of defaults) {
    const [role] = await db
      .insert(schema.roles)
      .values({
        organizationId,
        name: `${def.name} Permissions`,
        description: def.description,
        permissions: def.permissions,
      })
      .onConflictDoNothing()
      .returning();

    const targetRole =
      role ||
      (
        await db
          .select()
          .from(schema.roles)
          .where(
            and(
              eq(schema.roles.organizationId, organizationId),
              eq(schema.roles.name, `${def.name} Permissions`)
            )
          )
          .limit(1)
      )[0];

    const [profile] = await db
      .insert(schema.roleProfiles)
      .values({
        organizationId,
        name: def.name,
        code: def.code,
        description: def.description,
        isSystem: def.isSystem,
        status: 'active',
      })
      .onConflictDoNothing()
      .returning();

    if (profile && targetRole) {
      await db
        .insert(schema.roleProfileRoles)
        .values({
          roleProfileId: profile.id,
          roleId: targetRole.id,
        })
        .onConflictDoNothing();
      createdProfiles.push(profile);
    }
  }

  return createdProfiles;
}

async function createDbSessionAndCookie(
  c: any,
  user: typeof schema.users.$inferSelect,
  organizationId: string,
  timeoutMinutes = 480
) {
  const token = generateSecureToken(32);
  const maxAgeSeconds = Math.max(30, timeoutMinutes) * 60;
  const expiresAt = new Date(Date.now() + maxAgeSeconds * 1000);
  const ipAddress =
    c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ||
    c.req.header('x-real-ip') ||
    '127.0.0.1';
  const userAgent = c.req.header('user-agent') || 'Unknown Browser';

  const [session] = await db
    .insert(schema.sessions)
    .values({
      userId: user.id,
      token,
      expiresAt,
      ipAddress,
      userAgent,
      activeOrganizationId: organizationId,
    })
    .returning();

  c.header('Set-Cookie', buildCookieHeader(SESSION_COOKIE_NAME, token, { maxAge: maxAgeSeconds }), {
    append: true,
  });
  c.header('Set-Cookie', clearCookieHeader(RESET_CHALLENGE_COOKIE), { append: true });
  c.header('Set-Cookie', clearCookieHeader(TFA_CHALLENGE_COOKIE), { append: true });
  c.header('Set-Cookie', clearCookieHeader(ACTIVE_ENTITY_COOKIE), { append: true });

  return session;
}

async function writeAuditLog(params: {
  organizationId: string;
  userId?: string | null;
  action: string;
  resourceType?: string;
  resourceId?: string;
  resourceLabel?: string;
  outcome?: 'SUCCESS' | 'FAILURE' | 'DENIED';
  details?: Record<string, unknown>;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
  ipAddress?: string | null;
  userAgent?: string | null;
}) {
  await recordIsoAuditEvent({
    organizationId: params.organizationId,
    userId: params.userId || null,
    action: params.action,
    resourceType: params.resourceType || 'auth',
    resourceId: params.resourceId || null,
    resourceLabel: params.resourceLabel || null,
    outcome: params.outcome || 'SUCCESS',
    details: params.details || {},
    before: params.before || null,
    after: params.after || null,
    ipAddress: params.ipAddress || null,
    userAgent: params.userAgent || null,
  });
}

async function checkTrustedDevice(userId: string, cookieHeader: string | undefined): Promise<boolean> {
  const cookies = parseCookies(cookieHeader);
  const rawToken = cookies[TRUSTED_DEVICE_COOKIE];
  if (!rawToken) return false;
  const verified = verifySignedToken<{ userId: string; deviceFingerprint: string }>(rawToken);
  if (!verified || verified.userId !== userId) return false;

  const [device] = await db
    .select()
    .from(schema.trustedDevices)
    .where(
      and(
        eq(schema.trustedDevices.userId, userId),
        eq(schema.trustedDevices.deviceFingerprint, verified.deviceFingerprint),
        eq(schema.trustedDevices.isRevoked, false),
        gt(schema.trustedDevices.trustedUntil, new Date())
      )
    )
    .limit(1);

  if (device) {
    await db
      .update(schema.trustedDevices)
      .set({ updatedAt: new Date() })
      .where(eq(schema.trustedDevices.id, device.id));
    return true;
  }
  return false;
}

// ============================================================================
// 1. AUTHENTICATION: LOGIN, LOGOUT, ME, ACTIVE ENTITY SWITCHER
// ============================================================================

authIamRouter.post('/auth/login', async (c) => {
  try {
    const body = await c.req.json();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!email || !password) {
      return c.json(
        { success: false, error: { code: 'INVALID_INPUT', message: 'Email and password are required.' } },
        400
      );
    }

    const [dbUser] = await db
      .select()
      .from(schema.users)
      .where(and(eq(schema.users.email, email), isNull(schema.users.deletedAt)))
      .limit(1);

    if (!dbUser) {
      return c.json(
        { success: false, error: { code: 'INVALID_CREDENTIALS', message: 'Invalid work email or password.' } },
        401
      );
    }

    if (dbUser.banned || dbUser.status === 'suspended') {
      return c.json(
        {
          success: false,
          error: {
            code: 'ACCOUNT_SUSPENDED',
            message: 'This account has been suspended. Please contact your system administrator.',
          },
        },
        403
      );
    }

    const [account] = await db
      .select()
      .from(schema.accounts)
      .where(
        and(
          eq(schema.accounts.userId, dbUser.id),
          eq(schema.accounts.providerId, 'credential')
        )
      )
      .limit(1);

    if (!account || !account.password) {
      return c.json(
        {
          success: false,
          error: {
            code: 'NO_PASSWORD_CONFIGURED',
            message: 'No password credentials are configured for this account. Contact your administrator.',
          },
        },
        401
      );
    }

    const { valid, needsRehash } = verifyPassword(password, account.password);
    if (!valid) {
      return c.json(
        { success: false, error: { code: 'INVALID_CREDENTIALS', message: 'Invalid work email or password.' } },
        401
      );
    }

    // Automatically upgrade any legacy plaintext seeded password to scrypt (non-blocking)
    if (needsRehash) {
      void db
        .update(schema.accounts)
        .set({ password: hashPassword(password), updatedAt: new Date() })
        .where(eq(schema.accounts.id, account.id));
    }

    const org = await getRootOrganization(dbUser.organizationId);
    if (!org) {
      return c.json(
        { success: false, error: { code: 'ORG_NOT_FOUND', message: 'Organization record not found.' } },
        500
      );
    }

    const [{ policy, twoFactorPolicy }, secCtx] = await Promise.all([
      getOrCreateSecurityPolicy(org.id),
      resolveUserSecurityContext(dbUser.id, org.id, dbUser.role),
    ]);

    // STEP A: Forced Password Reset Gate (newly provisioned or admin-reset user)
    if (dbUser.mustResetPassword) {
      const challenge = createSignedToken(
        { userId: dbUser.id, email: dbUser.email, orgId: org.id, purpose: 'force_password_reset' },
        600 // 10 minutes
      );
      c.header(
        'Set-Cookie',
        buildCookieHeader(RESET_CHALLENGE_COOKIE, challenge, { maxAge: 600 }),
        { append: true }
      );
      return c.json({
        success: true,
        requiresPasswordReset: true,
        email: dbUser.email,
        name: dbUser.name,
      });
    }

    // STEP B: Two-Factor Authentication Gate (user-enabled OR org-enforced)
    const requires2faByPolicy =
      twoFactorPolicy === 'all' || (twoFactorPolicy === 'admins' && secCtx.isAdmin);

    if (dbUser.twoFactorEnabled) {
      const isTrusted = await checkTrustedDevice(dbUser.id, c.req.header('cookie'));
      if (!isTrusted) {
        const tfaChallenge = createSignedToken(
          { userId: dbUser.id, email: dbUser.email, orgId: org.id, mode: 'verify' },
          300 // 5 minutes
        );
        c.header(
          'Set-Cookie',
          buildCookieHeader(TFA_CHALLENGE_COOKIE, tfaChallenge, { maxAge: 300 }),
          { append: true }
        );
        return c.json({
          success: true,
          requires2FA: true,
          email: dbUser.email,
        });
      }
    } else if (requires2faByPolicy) {
      const tfaSetupChallenge = createSignedToken(
        { userId: dbUser.id, email: dbUser.email, orgId: org.id, mode: 'setup' },
        600 // 10 minutes
      );
      c.header(
        'Set-Cookie',
        buildCookieHeader(TFA_CHALLENGE_COOKIE, tfaSetupChallenge, { maxAge: 600 }),
        { append: true }
      );
      return c.json({
        success: true,
        requires2FASetup: true,
        email: dbUser.email,
      });
    }

    // STEP C: Issue real PostgreSQL Session & HttpOnly Cookie
    await createDbSessionAndCookie(c, dbUser, org.id, policy.sessionMaxIdleMinutes || 480);

    void writeAuditLog({
      organizationId: org.id,
      userId: dbUser.id,
      action: 'USER_LOGIN',
      resourceType: 'user',
      resourceId: dbUser.id,
      details: { email: dbUser.email, entityScope: secCtx.allowedEntityName || 'Overall Holding' },
      ipAddress: c.req.header('x-forwarded-for') || '127.0.0.1',
    });

    return c.json({
      success: true,
      requiresPasswordReset: false,
      requires2FA: false,
      requires2FASetup: false,
      user: {
        id: dbUser.id,
        name: dbUser.name,
        email: dbUser.email,
        role: dbUser.role,
        jobTitle: dbUser.jobTitle || 'Team Member',
        twoFactorEnabled: dbUser.twoFactorEnabled,
        roleProfileName: secCtx.roleProfileName || dbUser.role,
        isAdmin: secCtx.isAdmin,
        permissions: secCtx.permissions,
        entityScope: {
          type: secCtx.allowedEntityId ? 'entity' : 'overall',
          entityId: secCtx.allowedEntityId,
          entityName: secCtx.allowedEntityName || `${org.name} (All Entities)`,
        },
      },
    });
  } catch (error: any) {
    console.error('[Auth] Login error:', error);
    return c.json(
      { success: false, error: { code: 'LOGIN_FAILED', message: error.message || 'Authentication failed.' } },
      500
    );
  }
});

authIamRouter.post('/auth/logout', async (c) => {
  try {
    const cookies = parseCookies(c.req.header('cookie'));
    const token = cookies[SESSION_COOKIE_NAME];
    if (token) {
      invalidateSessionCache({ token });
      await db.delete(schema.sessions).where(eq(schema.sessions.token, token));
    }
  } catch {
    // Ignore deletion errors
  }

  c.header('Set-Cookie', clearCookieHeader(SESSION_COOKIE_NAME), { append: true });
  c.header('Set-Cookie', clearCookieHeader(RESET_CHALLENGE_COOKIE), { append: true });
  c.header('Set-Cookie', clearCookieHeader(TFA_CHALLENGE_COOKIE), { append: true });
  c.header('Set-Cookie', clearCookieHeader(ACTIVE_ENTITY_COOKIE), { append: true });

  return c.json({ success: true });
});

authIamRouter.get('/auth/me', requireAuth, async (c) => {
  const user = c.get('user')!;
  const orgId = c.get('organizationId');
  const org = await getRootOrganization(orgId);
  const allowedEntityId = c.get('allowedEntityId');
  const allowedEntityName = c.get('allowedEntityName');
  const cookies = parseCookies(c.req.header('cookie'));

  // Fetch all active internal operating entities (subsidiaries)
  const internalEntities = org
    ? await db
      .select({
        id: schema.companies.id,
        name: schema.companies.name,
        legalName: schema.companies.legalName,
        currencyCode: schema.companies.currencyCode,
        taxPin: schema.companies.taxPin,
        registrationNumber: schema.companies.registrationNumber,
      })
      .from(schema.companies)
      .where(
        and(
          eq(schema.companies.organizationId, org.id),
          eq(schema.companies.isInternalEntity, true),
          isNull(schema.companies.deletedAt)
        )
      )
    : [];

  const availableEntities = allowedEntityId
    ? internalEntities.filter((e) => e.id === allowedEntityId)
    : internalEntities;

  const activeEntityId = allowedEntityId
    ? allowedEntityId
    : cookies[ACTIVE_ENTITY_COOKIE] && cookies[ACTIVE_ENTITY_COOKIE] !== 'ALL'
      ? cookies[ACTIVE_ENTITY_COOKIE]
      : 'ALL';

  return c.json({
    success: true,
    data: {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        jobTitle: user.jobTitle || 'Team Member',
        phoneNumber: user.phoneNumber || '',
        departmentId: user.departmentId,
        twoFactorEnabled: Boolean(user.twoFactorEnabled),
        roleProfileId: c.get('roleProfileId'),
        roleProfileName: c.get('roleProfileName') || user.role,
        isAdmin: c.get('isAdmin'),
        permissions: c.get('permissions'),
      },
      holdingOrganization: org
        ? {
          id: org.id,
          name: org.name,
          legalName: org.legalName || org.name,
          defaultCurrencyCode: org.defaultCurrencyCode || 'USD',
          countryCode: org.countryCode || 'KE',
        }
        : null,
      entityScope: {
        type: allowedEntityId ? 'entity' : 'overall',
        isLocked: Boolean(allowedEntityId),
        entityId: allowedEntityId,
        entityName: allowedEntityName || (org ? `${org.name} (All Entities)` : 'All Entities'),
      },
      activeEntityId,
      availableEntities,
    },
  });
});

authIamRouter.post('/auth/active-entity', requireAuth, async (c) => {
  const lockedEntityId = c.get('allowedEntityId');
  if (lockedEntityId) {
    return c.json(
      {
        success: false,
        error: {
          code: 'ENTITY_SCOPE_LOCKED',
          message: 'Your account is restricted to your assigned operating entity.',
        },
      },
      403
    );
  }

  const body = await c.req.json();
  const entityId = String(body.entityId || 'ALL');
  c.header(
    'Set-Cookie',
    buildCookieHeader(ACTIVE_ENTITY_COOKIE, entityId, { maxAge: 30 * 86400, httpOnly: false }),
    { append: true }
  );
  return c.json({ success: true, activeEntityId: entityId });
});

// ============================================================================
// 2. FORCED & SELF PASSWORD CHANGE FLOW (`/auth/change-password`)
// ============================================================================

authIamRouter.get('/auth/change-password/status', async (c) => {
  const cookies = parseCookies(c.req.header('cookie'));
  const challenge = verifySignedToken<{
    userId: string;
    email: string;
    orgId: string;
    purpose: string;
  }>(cookies[RESET_CHALLENGE_COOKIE]);

  const activeUser = c.get('user');

  if (!challenge && !activeUser) {
    return c.json(
      {
        success: false,
        error: {
          code: 'INVALID_RESET_SESSION',
          message: 'Password reset session has expired. Please sign in again with your temporary password.',
        },
      },
      401
    );
  }

  const userId = challenge?.userId || activeUser!.id;
  const [dbUser] = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.id, userId))
    .limit(1);

  if (!dbUser) {
    return c.json({ success: false, error: { code: 'NOT_FOUND', message: 'User not found.' } }, 404);
  }

  const org = await getRootOrganization(challenge?.orgId || dbUser.organizationId);
  const { policy } = org
    ? await getOrCreateSecurityPolicy(org.id)
    : { policy: { passwordMinLength: 10 } };

  return c.json({
    success: true,
    data: {
      email: dbUser.email,
      name: dbUser.name,
      forcedReset: Boolean(challenge || dbUser.mustResetPassword),
      minPasswordLength: policy.passwordMinLength || 10,
    },
  });
});

authIamRouter.post('/auth/change-password', async (c) => {
  try {
    const body = await c.req.json();
    const newPassword = String(body.newPassword || '');
    const confirmPassword = String(body.confirmPassword || '');
    const currentPassword = body.currentPassword ? String(body.currentPassword) : null;

    if (!newPassword || newPassword !== confirmPassword) {
      return c.json(
        {
          success: false,
          error: { code: 'PASSWORD_MISMATCH', message: 'New password and confirmation do not match.' },
        },
        400
      );
    }

    const cookies = parseCookies(c.req.header('cookie'));
    const challenge = verifySignedToken<{
      userId: string;
      email: string;
      orgId: string;
      purpose: string;
    }>(cookies[RESET_CHALLENGE_COOKIE]);
    const activeUser = c.get('user');

    if (!challenge && !activeUser) {
      return c.json(
        {
          success: false,
          error: {
            code: 'EXPIRED_CHALLENGE',
            message: 'Your password change session expired. Please sign in again.',
          },
        },
        401
      );
    }

    const userId = challenge?.userId || activeUser!.id;
    const [dbUser] = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.id, userId))
      .limit(1);

    if (!dbUser) {
      return c.json({ success: false, error: { code: 'NOT_FOUND', message: 'User not found.' } }, 404);
    }

    const org = await getRootOrganization(challenge?.orgId || dbUser.organizationId);
    if (!org) {
      return c.json({ success: false, error: { code: 'ORG_NOT_FOUND', message: 'Organization not found.' } }, 500);
    }

    const { policy, twoFactorPolicy } = await getOrCreateSecurityPolicy(org.id);
    const strength = validatePasswordStrength(newPassword, policy.passwordMinLength || 10);
    if (!strength.valid) {
      return c.json(
        {
          success: false,
          error: { code: 'WEAK_PASSWORD', message: strength.errors.join(' ') },
        },
        400
      );
    }

    const [account] = await db
      .select()
      .from(schema.accounts)
      .where(
        and(
          eq(schema.accounts.userId, dbUser.id),
          eq(schema.accounts.providerId, 'credential')
        )
      )
      .limit(1);

    // If voluntary self-change (not forced challenge), verify current password
    if (!challenge && account?.password) {
      if (!currentPassword || !verifyPassword(currentPassword, account.password).valid) {
        return c.json(
          { success: false, error: { code: 'INVALID_CURRENT_PASSWORD', message: 'Current password is incorrect.' } },
          400
        );
      }
    }

    // Prevent reusing the exact same temporary password
    if (account?.password && verifyPassword(newPassword, account.password).valid) {
      return c.json(
        {
          success: false,
          error: {
            code: 'PASSWORD_REUSE',
            message: 'Your new password must be different from your temporary/previous password.',
          },
        },
        400
      );
    }

    const hashed = hashPassword(newPassword);
    if (account) {
      await db
        .update(schema.accounts)
        .set({ password: hashed, updatedAt: new Date() })
        .where(eq(schema.accounts.id, account.id));
    } else {
      await db.insert(schema.accounts).values({
        userId: dbUser.id,
        accountId: dbUser.email,
        providerId: 'credential',
        password: hashed,
      });
    }

    await db
      .update(schema.users)
      .set({ mustResetPassword: false, updatedAt: new Date() })
      .where(eq(schema.users.id, dbUser.id));

    await writeAuditLog({
      organizationId: org.id,
      userId: dbUser.id,
      action: 'USER_PASSWORD_CHANGED',
      resourceType: 'user',
      resourceId: dbUser.id,
      details: { forcedReset: Boolean(challenge) },
    });

    // Clear reset challenge cookie
    c.header('Set-Cookie', clearCookieHeader(RESET_CHALLENGE_COOKIE), { append: true });

    // If user was completing forced reset during login, check 2FA gate before creating full session
    const secCtx = await resolveUserSecurityContext(dbUser.id, org.id, dbUser.role);
    const requires2faByPolicy =
      twoFactorPolicy === 'all' || (twoFactorPolicy === 'admins' && secCtx.isAdmin);

    if (dbUser.twoFactorEnabled) {
      const tfaChallenge = createSignedToken(
        { userId: dbUser.id, email: dbUser.email, orgId: org.id, mode: 'verify' },
        300
      );
      c.header(
        'Set-Cookie',
        buildCookieHeader(TFA_CHALLENGE_COOKIE, tfaChallenge, { maxAge: 300 }),
        { append: true }
      );
      return c.json({ success: true, requires2FA: true, email: dbUser.email });
    }

    if (requires2faByPolicy) {
      const tfaSetup = createSignedToken(
        { userId: dbUser.id, email: dbUser.email, orgId: org.id, mode: 'setup' },
        600
      );
      c.header(
        'Set-Cookie',
        buildCookieHeader(TFA_CHALLENGE_COOKIE, tfaSetup, { maxAge: 600 }),
        { append: true }
      );
      return c.json({ success: true, requires2FASetup: true, email: dbUser.email });
    }

    // Issue real PostgreSQL session immediately so the user lands straight in the workspace
    await createDbSessionAndCookie(c, dbUser, org.id, policy.sessionMaxIdleMinutes || 480);

    return c.json({
      success: true,
      requires2FA: false,
      requires2FASetup: false,
      message: 'Password updated successfully.',
    });
  } catch (error: any) {
    return c.json(
      { success: false, error: { code: 'CHANGE_PASSWORD_FAILED', message: error.message } },
      500
    );
  }
});

// ============================================================================
// 3. STRICT TOTP 2FA LIFECYCLE (ZERO LIVE-CODE LEAKS, LOCKOUT & SINGLE-USE BACKUP CODES)
// ============================================================================

async function resolve2faActor(c: any): Promise<{
  user: typeof schema.users.$inferSelect;
  orgId: string;
  fromChallenge: boolean;
  challengeMode?: 'verify' | 'setup';
} | null> {
  const cookies = parseCookies(c.req.header('cookie'));
  const tfaChallenge = verifySignedToken<{
    userId: string;
    email: string;
    orgId: string;
    mode: 'verify' | 'setup';
  }>(cookies[TFA_CHALLENGE_COOKIE]);

  if (tfaChallenge) {
    const [dbUser] = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.id, tfaChallenge.userId))
      .limit(1);
    if (dbUser) {
      return {
        user: dbUser,
        orgId: tfaChallenge.orgId,
        fromChallenge: true,
        challengeMode: tfaChallenge.mode,
      };
    }
  }

  const authed = c.get('user');
  if (authed) {
    const [dbUser] = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.id, authed.id))
      .limit(1);
    const org = await getRootOrganization(c.get('organizationId') || dbUser?.organizationId);
    if (dbUser && org) {
      return { user: dbUser, orgId: org.id, fromChallenge: false };
    }
  }

  return null;
}

authIamRouter.get('/auth/2fa/status', async (c) => {
  const actor = await resolve2faActor(c);
  if (!actor) {
    return c.json(
      { success: false, error: { code: 'UNAUTHORIZED', message: 'Sign in required to access 2FA settings.' } },
      401
    );
  }

  const { user, fromChallenge, challengeMode } = actor;
  let [tf] = await db
    .select()
    .from(schema.twoFactors)
    .where(eq(schema.twoFactors.userId, user.id))
    .limit(1);

  // Only generate a pending secret when the user is setting up 2FA (never expose secret on verify challenge!)
  const allowSecretExposure = !user.twoFactorEnabled && (!fromChallenge || challengeMode === 'setup');

  if (!tf && allowSecretExposure) {
    const newSecret = generateTotpSecret(20);
    const [inserted] = await db
      .insert(schema.twoFactors)
      .values({
        userId: user.id,
        secret: newSecret,
        backupCodes: '[]',
        verified: false,
      })
      .returning();
    tf = inserted;
  }

  let backupCodesRemaining = 0;
  try {
    const parsed = JSON.parse(tf?.backupCodes || '[]');
    if (Array.isArray(parsed)) backupCodesRemaining = parsed.length;
  } catch {
    backupCodesRemaining = 0;
  }

  return c.json({
    success: true,
    data: {
      email: user.email,
      name: user.name,
      twoFactorEnabled: Boolean(user.twoFactorEnabled),
      enforcedSetup: fromChallenge && challengeMode === 'setup',
      backupCodesRemaining,
      lockedUntil: tf?.lockedUntil || null,
      // Only return provisioning secret + otpauth URI while unenrolled (never return live TOTP codes!)
      secret: allowSecretExposure && tf ? tf.secret : undefined,
      otpauthUri: allowSecretExposure && tf ? buildOtpAuthUri(user.email, tf.secret) : undefined,
    },
  });
});

authIamRouter.post('/auth/2fa/enable', async (c) => {
  const actor = await resolve2faActor(c);
  if (!actor) {
    return c.json(
      { success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required to enable 2FA.' } },
      401
    );
  }

  const body = await c.req.json();
  const code = String(body.code || '').replace(/\D/g, '');
  if (code.length !== 6) {
    return c.json(
      { success: false, error: { code: 'INVALID_CODE', message: 'Enter a valid 6-digit authenticator code.' } },
      400
    );
  }

  const { user, orgId, fromChallenge } = actor;
  const [tf] = await db
    .select()
    .from(schema.twoFactors)
    .where(eq(schema.twoFactors.userId, user.id))
    .limit(1);

  if (!tf?.secret) {
    return c.json(
      { success: false, error: { code: 'NOT_INITIALIZED', message: 'Reload the page to initialize your 2FA secret.' } },
      400
    );
  }

  // STRICT RFC 6238 verification
  if (!verifyTotpCode(tf.secret, code, 1)) {
    return c.json(
      {
        success: false,
        error: {
          code: 'INVALID_TOTP',
          message: 'The 6-digit code does not match your authenticator app. Ensure your device clock is synced and try again.',
        },
      },
      400
    );
  }

  const { plain, hashed } = generateBackupCodes(8);

  await db
    .update(schema.twoFactors)
    .set({
      backupCodes: JSON.stringify(hashed),
      verified: true,
      failedVerificationCount: 0,
      lockedUntil: null,
      updatedAt: new Date(),
    })
    .where(eq(schema.twoFactors.id, tf.id));

  await db
    .update(schema.users)
    .set({ twoFactorEnabled: true, updatedAt: new Date() })
    .where(eq(schema.users.id, user.id));

  // If this was mandatory first-login 2FA setup, complete login and set session cookie now
  if (fromChallenge) {
    const { policy } = await getOrCreateSecurityPolicy(orgId);
    await createDbSessionAndCookie(c, user, orgId, policy.sessionMaxIdleMinutes || 480);
  }

  await writeAuditLog({
    organizationId: orgId,
    userId: user.id,
    action: 'USER_2FA_ENABLED',
    resourceType: 'user',
    resourceId: user.id,
  });

  return c.json({
    success: true,
    data: {
      twoFactorEnabled: true,
      backupCodes: plain, // Shown ONCE to the user for safekeeping
    },
  });
});

authIamRouter.post('/auth/2fa/verify', async (c) => {
  const actor = await resolve2faActor(c);
  if (!actor) {
    return c.json(
      {
        success: false,
        error: {
          code: 'EXPIRED_2FA_SESSION',
          message: 'Your two-factor login session expired. Please sign in again.',
        },
      },
      401
    );
  }

  const { user, orgId } = actor;
  const body = await c.req.json();
  const code = String(body.code || '').replace(/\D/g, '');
  const backupCode = body.backupCode ? String(body.backupCode).trim() : '';
  const rememberDevice = Boolean(body.rememberDevice);

  const [tf] = await db
    .select()
    .from(schema.twoFactors)
    .where(eq(schema.twoFactors.userId, user.id))
    .limit(1);

  if (!tf || !tf.secret) {
    return c.json(
      { success: false, error: { code: 'TFA_NOT_CONFIGURED', message: 'Two-factor authentication is not configured.' } },
      400
    );
  }

  // Enforce lockout window
  if (tf.lockedUntil && new Date(tf.lockedUntil) > new Date()) {
    const mins = Math.ceil((new Date(tf.lockedUntil).getTime() - Date.now()) / 60000);
    return c.json(
      {
        success: false,
        error: {
          code: 'TFA_LOCKED',
          message: `Too many failed 2FA attempts. Try again in ${mins} minute(s).`,
        },
      },
      429
    );
  }

  let verified = false;
  let updatedBackupHashes: string[] | null = null;

  if (backupCode) {
    const candidateHash = hashBackupCode(backupCode);
    let storedHashes: string[] = [];
    try {
      storedHashes = JSON.parse(tf.backupCodes || '[]');
    } catch {
      storedHashes = [];
    }
    const matchIdx = storedHashes.findIndex((h) => h === candidateHash);
    if (matchIdx !== -1) {
      verified = true;
      updatedBackupHashes = storedHashes.filter((_, idx) => idx !== matchIdx);
    }
  } else if (code.length === 6) {
    verified = verifyTotpCode(tf.secret, code, 1);
  }

  if (!verified) {
    const nextFailures = (tf.failedVerificationCount || 0) + 1;
    const lockedUntil = nextFailures >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null;

    await db
      .update(schema.twoFactors)
      .set({
        failedVerificationCount: nextFailures,
        lockedUntil,
        updatedAt: new Date(),
      })
      .where(eq(schema.twoFactors.id, tf.id));

    return c.json(
      {
        success: false,
        error: {
          code: 'INVALID_2FA_CODE',
          message: lockedUntil
            ? 'Too many invalid codes. 2FA verification locked for 15 minutes.'
            : `Invalid verification code. ${Math.max(0, 5 - nextFailures)} attempt(s) remaining.`,
        },
      },
      401
    );
  }

  // Success: reset failure counter & consume backup code if used
  await db
    .update(schema.twoFactors)
    .set({
      failedVerificationCount: 0,
      lockedUntil: null,
      ...(updatedBackupHashes !== null ? { backupCodes: JSON.stringify(updatedBackupHashes) } : {}),
      updatedAt: new Date(),
    })
    .where(eq(schema.twoFactors.id, tf.id));

  // Optional 30-day trusted device registration in PostgreSQL + HttpOnly cookie
  if (rememberDevice) {
    const ua = c.req.header('user-agent') || 'Browser';
    const ip = c.req.header('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
    const fingerprint = crypto
      .createHash('sha256')
      .update(`${user.id}:${ua}:${generateSecureToken(8)}`)
      .digest('hex');
    const trustedUntil = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    await db.insert(schema.trustedDevices).values({
      userId: user.id,
      deviceName: ua.slice(0, 120),
      deviceFingerprint: fingerprint,
      ipAddress: ip,
      userAgent: ua,
      trustedUntil,
    });

    const signedDevice = createSignedToken(
      { userId: user.id, deviceFingerprint: fingerprint },
      30 * 24 * 60 * 60
    );
    c.header(
      'Set-Cookie',
      buildCookieHeader(TRUSTED_DEVICE_COOKIE, signedDevice, { maxAge: 30 * 24 * 60 * 60 }),
      { append: true }
    );
  }

  const { policy } = await getOrCreateSecurityPolicy(orgId);
  await createDbSessionAndCookie(c, user, orgId, policy.sessionMaxIdleMinutes || 480);

  return c.json({ success: true, verified: true });
});

authIamRouter.post('/auth/2fa/disable', requireAuth, async (c) => {
  const user = c.get('user')!;
  const orgId = c.get('organizationId')!;
  const body = await c.req.json().catch(() => ({}));
  const targetUserId = body.userId && c.get('isAdmin') ? String(body.userId) : user.id;

  // If user is disabling their own 2FA, check org policy first
  if (targetUserId === user.id) {
    const { twoFactorPolicy } = await getOrCreateSecurityPolicy(orgId);
    if (twoFactorPolicy === 'all' || (twoFactorPolicy === 'admins' && c.get('isAdmin'))) {
      return c.json(
        {
          success: false,
          error: {
            code: 'TFA_POLICY_REQUIRED',
            message: 'Two-Factor Authentication is enforced by your organization security policy and cannot be disabled.',
          },
        },
        403
      );
    }
  }

  await db
    .update(schema.users)
    .set({ twoFactorEnabled: false, updatedAt: new Date() })
    .where(eq(schema.users.id, targetUserId));

  await db.delete(schema.twoFactors).where(eq(schema.twoFactors.userId, targetUserId));
  await db
    .update(schema.trustedDevices)
    .set({ isRevoked: true, updatedAt: new Date() })
    .where(eq(schema.trustedDevices.userId, targetUserId));

  await writeAuditLog({
    organizationId: orgId,
    userId: user.id,
    action: 'USER_2FA_DISABLED',
    resourceType: 'user',
    resourceId: targetUserId,
  });

  return c.json({ success: true, twoFactorEnabled: false });
});

// ============================================================================
// 4. ROLE PROFILES CRUD (100% DATABASE-DRIVEN RBAC)
// ============================================================================

authIamRouter.get('/role-profiles', requireAuth, async (c) => {
  const org = await getRootOrganization(c.get('organizationId'));
  if (!org) {
    return c.json({ success: true, data: [], permissionCatalog: PERMISSION_CATALOG });
  }

  await ensureDefaultRoleProfiles(org.id);

  const profiles = await db
    .select()
    .from(schema.roleProfiles)
    .where(
      and(
        eq(schema.roleProfiles.organizationId, org.id),
        isNull(schema.roleProfiles.deletedAt)
      )
    )
    .orderBy(desc(schema.roleProfiles.isSystem), schema.roleProfiles.name);

  const links = await db
    .select({
      roleProfileId: schema.roleProfileRoles.roleProfileId,
      roleId: schema.roles.id,
      permissions: schema.roles.permissions,
    })
    .from(schema.roleProfileRoles)
    .innerJoin(schema.roles, eq(schema.roleProfileRoles.roleId, schema.roles.id));

  const assignments = await db
    .select({
      roleProfileId: schema.userSecurityProfiles.roleProfileId,
      count: sql<number>`count(*)::int`,
    })
    .from(schema.userSecurityProfiles)
    .where(eq(schema.userSecurityProfiles.organizationId, org.id))
    .groupBy(schema.userSecurityProfiles.roleProfileId);

  const assignMap = new Map<string, number>();
  for (const row of assignments) {
    if (row.roleProfileId) assignMap.set(row.roleProfileId, Number(row.count) || 0);
  }

  const data = profiles.map((rp) => {
    const permSet = new Set<string>();
    for (const l of links) {
      if (l.roleProfileId === rp.id && Array.isArray(l.permissions)) {
        for (const p of l.permissions) {
          if (typeof p === 'string') permSet.add(p);
        }
      }
    }
    const permissions = Array.from(permSet);
    return {
      id: rp.id,
      name: rp.name,
      code: rp.code,
      description: rp.description || '',
      isSystem: rp.isSystem,
      status: rp.status,
      permissions,
      isAdmin: isAdminPermissions(permissions),
      assignedUsersCount: assignMap.get(rp.id) || 0,
      createdAt: rp.createdAt,
    };
  });

  return c.json({
    success: true,
    data,
    permissionCatalog: PERMISSION_CATALOG,
  });
});

authIamRouter.post('/role-profiles', requirePermission('roles.manage'), async (c) => {
  try {
    const org = await getRootOrganization(c.get('organizationId'));
    if (!org) {
      return c.json({ success: false, error: { code: 'ORG_NOT_FOUND', message: 'Organization not found.' } }, 500);
    }

    const body = await c.req.json();
    const name = String(body.name || '').trim();
    const description = String(body.description || '').trim();
    const permissions: string[] = Array.isArray(body.permissions)
      ? body.permissions.filter((p: unknown) => typeof p === 'string')
      : [];

    if (!name) {
      return c.json(
        { success: false, error: { code: 'INVALID_INPUT', message: 'Role profile name is required.' } },
        400
      );
    }

    const code =
      'ROLE_PROF_' +
      name
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, '_')
        .replace(/^_|_$/g, '')
        .slice(0, 40) +
      '_' +
      Date.now().toString(36).slice(-4).toUpperCase();

    const [profile] = await db
      .insert(schema.roleProfiles)
      .values({
        organizationId: org.id,
        name,
        code,
        description,
        isSystem: false,
        status: 'active',
      })
      .returning();

    const [role] = await db
      .insert(schema.roles)
      .values({
        organizationId: org.id,
        name: `${name} (${code})`,
        description,
        permissions,
      })
      .returning();

    await db.insert(schema.roleProfileRoles).values({
      roleProfileId: profile.id,
      roleId: role.id,
    });

    await writeAuditLog({
      organizationId: org.id,
      userId: c.get('user')?.id,
      action: 'ROLE_PROFILE_CREATED',
      resourceType: 'role_profile',
      resourceId: profile.id,
      details: { name, permissions },
    });

    return c.json(
      {
        success: true,
        data: {
          ...profile,
          permissions,
          isAdmin: isAdminPermissions(permissions),
          assignedUsersCount: 0,
        },
      },
      201
    );
  } catch (error: any) {
    return c.json(
      { success: false, error: { code: 'CREATE_ROLE_FAILED', message: error.message } },
      400
    );
  }
});

authIamRouter.patch('/role-profiles/:id', requirePermission('roles.manage'), async (c) => {
  try {
    const id = c.req.param('id');
    const org = await getRootOrganization(c.get('organizationId'));
    if (!org) {
      return c.json({ success: false, error: { code: 'ORG_NOT_FOUND', message: 'Organization not found.' } }, 500);
    }

    const [existing] = await db
      .select()
      .from(schema.roleProfiles)
      .where(and(eq(schema.roleProfiles.id, id), eq(schema.roleProfiles.organizationId, org.id)))
      .limit(1);

    if (!existing) {
      return c.json({ success: false, error: { code: 'NOT_FOUND', message: 'Role profile not found.' } }, 404);
    }

    const body = await c.req.json();
    const name = body.name !== undefined ? String(body.name).trim() : existing.name;
    const description = body.description !== undefined ? String(body.description).trim() : existing.description;
    const permissions: string[] | undefined = Array.isArray(body.permissions)
      ? body.permissions.filter((p: unknown) => typeof p === 'string')
      : undefined;

    const [updated] = await db
      .update(schema.roleProfiles)
      .set({ name, description, updatedAt: new Date() })
      .where(eq(schema.roleProfiles.id, id))
      .returning();

    if (permissions !== undefined) {
      const existingLinks = await db
        .select()
        .from(schema.roleProfileRoles)
        .where(eq(schema.roleProfileRoles.roleProfileId, id));

      if (existingLinks.length > 0) {
        await db
          .update(schema.roles)
          .set({ permissions, description, updatedAt: new Date() })
          .where(eq(schema.roles.id, existingLinks[0].roleId));
      } else {
        const [newRole] = await db
          .insert(schema.roles)
          .values({
            organizationId: org.id,
            name: `${name} (${existing.code})`,
            description,
            permissions,
          })
          .returning();
        await db.insert(schema.roleProfileRoles).values({
          roleProfileId: id,
          roleId: newRole.id,
        });
      }
    }

    await writeAuditLog({
      organizationId: org.id,
      userId: c.get('user')?.id,
      action: 'ROLE_PROFILE_UPDATED',
      resourceType: 'role_profile',
      resourceId: id,
      details: { name, permissions },
    });

    return c.json({
      success: true,
      data: {
        ...updated,
        permissions: permissions ?? [],
        isAdmin: permissions ? isAdminPermissions(permissions) : false,
      },
    });
  } catch (error: any) {
    return c.json(
      { success: false, error: { code: 'UPDATE_ROLE_FAILED', message: error.message } },
      400
    );
  }
});

authIamRouter.delete('/role-profiles/:id', requirePermission('roles.manage'), async (c) => {
  const id = c.req.param('id');
  const org = await getRootOrganization(c.get('organizationId'));
  if (!org) {
    return c.json({ success: false, error: { code: 'ORG_NOT_FOUND', message: 'Organization not found.' } }, 500);
  }

  const [existing] = await db
    .select()
    .from(schema.roleProfiles)
    .where(and(eq(schema.roleProfiles.id, id), eq(schema.roleProfiles.organizationId, org.id)))
    .limit(1);

  if (!existing) {
    return c.json({ success: false, error: { code: 'NOT_FOUND', message: 'Role profile not found.' } }, 404);
  }

  if (existing.isSystem) {
    return c.json(
      { success: false, error: { code: 'SYSTEM_ROLE_LOCKED', message: 'System role profiles cannot be deleted.' } },
      400
    );
  }

  const assigned = await db
    .select({ id: schema.userSecurityProfiles.id })
    .from(schema.userSecurityProfiles)
    .where(eq(schema.userSecurityProfiles.roleProfileId, id))
    .limit(1);

  if (assigned.length > 0) {
    return c.json(
      {
        success: false,
        error: {
          code: 'ROLE_IN_USE',
          message: 'Reassign users currently using this Role Profile before deleting it.',
        },
      },
      400
    );
  }

  await db
    .update(schema.roleProfiles)
    .set({ deletedAt: new Date(), status: 'archived' })
    .where(eq(schema.roleProfiles.id, id));

  return c.json({ success: true });
});

// ============================================================================
// 5. USERS DIRECTORY, PROVISIONING, DETAIL, ADMIN PASSWORD RESET & SESSIONS
// ============================================================================

authIamRouter.get('/users', requireAuth, async (c) => {
  const org = await getRootOrganization(c.get('organizationId'));
  if (!org) return c.json({ success: true, data: [] });

  const lockedEntityId = c.get('allowedEntityId');

  const [allUsers, allDepts, allSecProfiles, allRoleProfiles, allRestrictions, activeSessions, internalEntities] =
    await Promise.all([
      db
        .select()
        .from(schema.users)
        .where(and(eq(schema.users.organizationId, org.id), isNull(schema.users.deletedAt)))
        .orderBy(desc(schema.users.createdAt)),
      db.select().from(schema.departments).where(eq(schema.departments.organizationId, org.id)),
      db
        .select()
        .from(schema.userSecurityProfiles)
        .where(eq(schema.userSecurityProfiles.organizationId, org.id)),
      db
        .select()
        .from(schema.roleProfiles)
        .where(and(eq(schema.roleProfiles.organizationId, org.id), isNull(schema.roleProfiles.deletedAt))),
      db
        .select()
        .from(schema.userPermissionRestrictions)
        .where(
          and(
            eq(schema.userPermissionRestrictions.organizationId, org.id),
            inArray(schema.userPermissionRestrictions.restrictedDocType, ['entity', 'company']),
            eq(schema.userPermissionRestrictions.allowAccess, true)
          )
        ),
      db
        .select({ userId: schema.sessions.userId })
        .from(schema.sessions)
        .where(gt(schema.sessions.expiresAt, new Date())),
      db
        .select({ id: schema.companies.id, name: schema.companies.name })
        .from(schema.companies)
        .where(and(eq(schema.companies.organizationId, org.id), eq(schema.companies.isInternalEntity, true))),
    ]);

  const deptMap = new Map(allDepts.map((d) => [d.id, d.name]));
  const rpMap = new Map(allRoleProfiles.map((r) => [r.id, r]));
  const secMap = new Map(allSecProfiles.map((s) => [s.userId, s]));
  const restMap = new Map(allRestrictions.map((r) => [r.userId, r.restrictedDocValue]));
  const entityMap = new Map(internalEntities.map((e) => [e.id, e.name]));

  const sessionCounts = new Map<string, number>();
  for (const s of activeSessions) {
    sessionCounts.set(s.userId, (sessionCounts.get(s.userId) || 0) + 1);
  }

  let formatted = allUsers.map((u) => {
    const sec = secMap.get(u.id);
    const rp = sec?.roleProfileId ? rpMap.get(sec.roleProfileId) : null;
    const entityId = restMap.get(u.id) || null;
    const entityName = entityId && entityId !== 'ALL' ? entityMap.get(entityId) || 'Scoped Entity' : 'Overall / Group Holding';

    return {
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      roleProfileId: rp?.id || null,
      roleProfileName: rp?.name || u.role,
      jobTitle: u.jobTitle || 'Team Member',
      phoneNumber: u.phoneNumber || '',
      departmentId: u.departmentId || null,
      department: (u.departmentId && deptMap.get(u.departmentId)) || 'Unassigned',
      entityScopeType: entityId && entityId !== 'ALL' ? 'entity' : 'overall',
      entityId: entityId && entityId !== 'ALL' ? entityId : 'ALL',
      entityName,
      status: u.banned ? 'suspended' : u.status,
      twoFactorEnabled: Boolean(u.twoFactorEnabled),
      mustResetPassword: Boolean(u.mustResetPassword),
      activeSessionsCount: sessionCounts.get(u.id) || 0,
      createdAt: u.createdAt,
    };
  });

  // If the caller is scoped to a specific entity, only show users within that same entity
  if (lockedEntityId) {
    formatted = formatted.filter((u) => u.entityId === lockedEntityId);
  }

  return c.json({ success: true, data: formatted });
});

authIamRouter.post('/users', requirePermission('users.manage'), async (c) => {
  try {
    const org = await getRootOrganization(c.get('organizationId'));
    if (!org) {
      return c.json({ success: false, error: { code: 'ORG_NOT_FOUND', message: 'Organization not found.' } }, 500);
    }

    const { allowEmailInvitations, policy } = await getOrCreateSecurityPolicy(org.id);
    const body = await c.req.json();

    const provisioningMode = String(body.provisioningMode || 'direct');
    if (provisioningMode === 'email_invite' && !allowEmailInvitations) {
      return c.json(
        {
          success: false,
          error: {
            code: 'EMAIL_INVITES_DISABLED',
            message: 'Email invitations are disabled in Company Settings. Use Direct Account Provisioning.',
          },
        },
        403
      );
    }

    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const jobTitle = String(body.jobTitle || '').trim();
    const phoneNumber = String(body.phoneNumber || '').trim();
    const departmentId = body.departmentId ? String(body.departmentId) : null;
    const roleProfileId = body.roleProfileId ? String(body.roleProfileId) : null;
    const entityId = body.entityId ? String(body.entityId) : 'ALL';
    const mustResetPassword = body.mustResetPassword !== false;
    const rawPassword =
      provisioningMode === 'direct'
        ? String(body.temporaryPassword || body.password || '').trim() || generateTemporaryPassword(14)
        : generateTemporaryPassword(18);

    if (!name || !email) {
      return c.json(
        { success: false, error: { code: 'INVALID_INPUT', message: 'Full name and work email are required.' } },
        400
      );
    }

    if (provisioningMode === 'direct' && rawPassword.length < (policy.passwordMinLength || 8)) {
      return c.json(
        {
          success: false,
          error: {
            code: 'WEAK_PASSWORD',
            message: `Temporary password must be at least ${policy.passwordMinLength || 8} characters long.`,
          },
        },
        400
      );
    }

    // Check duplicate email
    const [existingEmail] = await db
      .select({ id: schema.users.id })
      .from(schema.users)
      .where(eq(schema.users.email, email))
      .limit(1);

    if (existingEmail) {
      return c.json(
        { success: false, error: { code: 'EMAIL_EXISTS', message: `A user with email '${email}' already exists.` } },
        409
      );
    }

    // Validate DB Role Profile
    let resolvedRoleSlug = 'contract_manager';
    let resolvedRoleProfileName = 'Standard User';
    if (roleProfileId) {
      const [rp] = await db
        .select()
        .from(schema.roleProfiles)
        .where(and(eq(schema.roleProfiles.id, roleProfileId), eq(schema.roleProfiles.organizationId, org.id)))
        .limit(1);

      if (!rp) {
        return c.json(
          { success: false, error: { code: 'INVALID_ROLE_PROFILE', message: 'Selected Role Profile does not exist.' } },
          400
        );
      }
      resolvedRoleProfileName = rp.name;
      resolvedRoleSlug = rp.code.toLowerCase();
    }

    // Validate DB Department if provided
    let validDeptId: string | null = null;
    if (departmentId && departmentId !== 'NONE') {
      const [dept] = await db
        .select({ id: schema.departments.id })
        .from(schema.departments)
        .where(and(eq(schema.departments.id, departmentId), eq(schema.departments.organizationId, org.id)))
        .limit(1);
      if (!dept) {
        return c.json(
          { success: false, error: { code: 'INVALID_DEPARTMENT', message: 'Selected department does not exist.' } },
          400
        );
      }
      validDeptId = dept.id;
    }

    // Enforce entity scope lock: if creating admin is scoped to an entity, new user MUST inherit that entity
    const callerLockedEntityId = c.get('allowedEntityId');
    const effectiveEntityId = callerLockedEntityId || (entityId !== 'ALL' ? entityId : null);

    let resolvedEntityName = `${org.name} (Overall / All Entities)`;
    if (effectiveEntityId) {
      const [ent] = await db
        .select({ id: schema.companies.id, name: schema.companies.name })
        .from(schema.companies)
        .where(
          and(
            eq(schema.companies.id, effectiveEntityId),
            eq(schema.companies.organizationId, org.id),
            eq(schema.companies.isInternalEntity, true)
          )
        )
        .limit(1);

      if (!ent) {
        return c.json(
          { success: false, error: { code: 'INVALID_ENTITY', message: 'Selected operating entity does not exist.' } },
          400
        );
      }
      resolvedEntityName = ent.name;
    }

    // 1. Create User row
    const [newUser] = await db
      .insert(schema.users)
      .values({
        organizationId: org.id,
        departmentId: validDeptId,
        name,
        email,
        emailVerified: provisioningMode === 'direct',
        role: resolvedRoleSlug,
        jobTitle: jobTitle || 'Team Member',
        phoneNumber: phoneNumber || null,
        status: provisioningMode === 'direct' ? 'active' : 'invited',
        mustResetPassword: provisioningMode === 'direct' ? mustResetPassword : true,
        twoFactorEnabled: false,
        banned: false,
      })
      .returning();

    // 2. Store scrypt-hashed credential in `accounts`
    await db.insert(schema.accounts).values({
      userId: newUser.id,
      accountId: email,
      providerId: 'credential',
      password: hashPassword(rawPassword),
    });

    // 3. Bind Role Profile in `user_security_profiles`
    if (roleProfileId) {
      await db.insert(schema.userSecurityProfiles).values({
        userId: newUser.id,
        organizationId: org.id,
        roleProfileId,
        isSuspended: false,
      });
    }

    // 4. Bind Entity Scope restriction if assigned to a specific entity
    if (effectiveEntityId) {
      await db.insert(schema.userPermissionRestrictions).values({
        organizationId: org.id,
        userId: newUser.id,
        restrictedDocType: 'entity',
        restrictedDocValue: effectiveEntityId,
        isApplicableToAll: true,
        allowAccess: true,
      });
    }

    // 5. If email invite mode is enabled & selected, also record invitation token
    let inviteToken: string | null = null;
    if (provisioningMode === 'email_invite') {
      inviteToken = generateSecureToken(24);
      await db.insert(schema.organizationInvitations).values({
        organizationId: org.id,
        email,
        role: resolvedRoleSlug,
        status: 'pending',
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        inviterId: c.get('user')!.id,
      });
    }

    await writeAuditLog({
      organizationId: org.id,
      userId: c.get('user')?.id,
      action: 'USER_PROVISIONED',
      resourceType: 'user',
      resourceId: newUser.id,
      details: {
        email,
        provisioningMode,
        roleProfileName: resolvedRoleProfileName,
        entityScope: resolvedEntityName,
        mustResetPassword: newUser.mustResetPassword,
      },
    });

    return c.json(
      {
        success: true,
        data: {
          id: newUser.id,
          name: newUser.name,
          email: newUser.email,
          jobTitle: newUser.jobTitle,
          phoneNumber: newUser.phoneNumber,
          roleProfileName: resolvedRoleProfileName,
          entityName: resolvedEntityName,
          mustResetPassword: newUser.mustResetPassword,
          status: newUser.status,
          temporaryPassword: provisioningMode === 'direct' ? rawPassword : undefined,
          inviteToken,
        },
      },
      201
    );
  } catch (error: any) {
    console.error('[Users] Provision error:', error);
    return c.json(
      { success: false, error: { code: 'PROVISION_FAILED', message: error.message } },
      400
    );
  }
});

authIamRouter.get('/users/:id', requireAuth, async (c) => {
  const id = await resolveUserUuid(c.req.param('id'));
  if (!id) {
    return c.json({ success: false, error: { code: 'NOT_FOUND', message: 'User not found.' } }, 404);
  }
  const org = await getRootOrganization(c.get('organizationId'));
  if (!org) {
    return c.json({ success: false, error: { code: 'ORG_NOT_FOUND', message: 'Organization not found.' } }, 500);
  }

  const [dbUser] = await db
    .select()
    .from(schema.users)
    .where(and(eq(schema.users.id, id), eq(schema.users.organizationId, org.id), isNull(schema.users.deletedAt)))
    .limit(1);

  if (!dbUser) {
    return c.json({ success: false, error: { code: 'NOT_FOUND', message: 'User not found.' } }, 404);
  }

  const secCtx = await resolveUserSecurityContext(dbUser.id, org.id, dbUser.role);

  // Enforce entity isolation if caller is entity-scoped
  const callerLockedEntity = c.get('allowedEntityId');
  if (callerLockedEntity && secCtx.allowedEntityId !== callerLockedEntity) {
    return c.json({ success: false, error: { code: 'FORBIDDEN', message: 'Access denied to this user.' } }, 403);
  }

  let departmentName = 'Unassigned';
  if (dbUser.departmentId) {
    const [dept] = await db
      .select({ name: schema.departments.name })
      .from(schema.departments)
      .where(eq(schema.departments.id, dbUser.departmentId))
      .limit(1);
    if (dept) departmentName = dept.name;
  }

  const sessions = await db
    .select()
    .from(schema.sessions)
    .where(and(eq(schema.sessions.userId, dbUser.id), gt(schema.sessions.expiresAt, new Date())))
    .orderBy(desc(schema.sessions.createdAt));

  const currentSessionId = c.get('session')?.id;

  // Check if user has any linked contract or transactional records
  const [linkedAgreements, linkedComments] = await Promise.all([
    db
      .select({ id: schema.agreements.id })
      .from(schema.agreements)
      .where(and(eq(schema.agreements.createdBy, dbUser.id), isNull(schema.agreements.deletedAt)))
      .limit(1),
    db
      .select({ id: schema.comments.id })
      .from(schema.comments)
      .where(and(eq(schema.comments.userId, dbUser.id), isNull(schema.comments.deletedAt)))
      .limit(1),
  ]);
  const hasLinkedTransactions = linkedAgreements.length > 0 || linkedComments.length > 0;

  return c.json({
    success: true,
    data: {
      id: dbUser.id,
      name: dbUser.name,
      email: dbUser.email,
      jobTitle: dbUser.jobTitle || 'Team Member',
      phoneNumber: dbUser.phoneNumber || '',
      role: dbUser.role,
      roleProfileId: secCtx.roleProfileId,
      roleProfileName: secCtx.roleProfileName || dbUser.role,
      permissions: secCtx.permissions,
      isAdmin: secCtx.isAdmin,
      departmentId: dbUser.departmentId,
      department: departmentName,
      entityScopeType: secCtx.allowedEntityId ? 'entity' : 'overall',
      entityId: secCtx.allowedEntityId || 'ALL',
      entityName: secCtx.allowedEntityName || `${org.name} (Overall / All Entities)`,
      status: dbUser.banned ? 'suspended' : dbUser.status,
      twoFactorEnabled: Boolean(dbUser.twoFactorEnabled),
      mustResetPassword: Boolean(dbUser.mustResetPassword),
      hasLinkedTransactions,
      createdAt: dbUser.createdAt,
      sessions: sessions.map((s) => ({
        id: s.id,
        ipAddress: s.ipAddress || 'Unknown IP',
        deviceLabel: parseUserAgentLabel(s.userAgent),
        userAgent: s.userAgent || 'Web Browser',
        createdAt: s.createdAt,
        expiresAt: s.expiresAt,
        isCurrent: s.id === currentSessionId,
      })),
    },
  });
});

authIamRouter.patch('/users/:id', requirePermission('users.manage'), async (c) => {
  try {
    const id = await resolveUserUuid(c.req.param('id'));
    if (!id) {
      return c.json({ success: false, error: { code: 'NOT_FOUND', message: 'User not found.' } }, 404);
    }
    const org = await getRootOrganization(c.get('organizationId'));
    if (!org) {
      return c.json({ success: false, error: { code: 'ORG_NOT_FOUND', message: 'Organization not found.' } }, 500);
    }

    const [existing] = await db
      .select()
      .from(schema.users)
      .where(and(eq(schema.users.id, id), eq(schema.users.organizationId, org.id)))
      .limit(1);

    if (!existing) {
      return c.json({ success: false, error: { code: 'NOT_FOUND', message: 'User not found.' } }, 404);
    }

    const body = await c.req.json();
    const updates: Record<string, unknown> = { updatedAt: new Date() };

    if (body.name !== undefined) updates.name = String(body.name).trim();
    if (body.jobTitle !== undefined) updates.jobTitle = String(body.jobTitle).trim();
    if (body.phoneNumber !== undefined) updates.phoneNumber = String(body.phoneNumber).trim() || null;
    if (body.departmentId !== undefined) {
      updates.departmentId = body.departmentId && body.departmentId !== 'NONE' ? String(body.departmentId) : null;
    }
    if (body.status !== undefined) {
      const nextStatus = String(body.status);
      updates.status = nextStatus;
      updates.banned = nextStatus === 'suspended';
      if (nextStatus === 'suspended') {
        await db.delete(schema.sessions).where(eq(schema.sessions.userId, id));
      }
    }

    // Update Role Profile assignment
    if (body.roleProfileId !== undefined && body.roleProfileId) {
      const [rp] = await db
        .select()
        .from(schema.roleProfiles)
        .where(and(eq(schema.roleProfiles.id, String(body.roleProfileId)), eq(schema.roleProfiles.organizationId, org.id)))
        .limit(1);

      if (rp) {
        updates.role = rp.code.toLowerCase();
        const [existingSec] = await db
          .select()
          .from(schema.userSecurityProfiles)
          .where(and(eq(schema.userSecurityProfiles.userId, id), eq(schema.userSecurityProfiles.organizationId, org.id)))
          .limit(1);

        if (existingSec) {
          await db
            .update(schema.userSecurityProfiles)
            .set({ roleProfileId: rp.id, updatedAt: new Date() })
            .where(eq(schema.userSecurityProfiles.id, existingSec.id));
        } else {
          await db.insert(schema.userSecurityProfiles).values({
            userId: id,
            organizationId: org.id,
            roleProfileId: rp.id,
            isSuspended: false,
          });
        }
      }
    }

    // Update Entity Scope assignment (Overall vs Specific Entity)
    if (body.entityId !== undefined) {
      const callerLockedEntity = c.get('allowedEntityId');
      const nextEntityId = callerLockedEntity || (body.entityId && body.entityId !== 'ALL' ? String(body.entityId) : null);

      await db
        .delete(schema.userPermissionRestrictions)
        .where(
          and(
            eq(schema.userPermissionRestrictions.userId, id),
            eq(schema.userPermissionRestrictions.organizationId, org.id),
            inArray(schema.userPermissionRestrictions.restrictedDocType, ['entity', 'company'])
          )
        );

      if (nextEntityId) {
        await db.insert(schema.userPermissionRestrictions).values({
          organizationId: org.id,
          userId: id,
          restrictedDocType: 'entity',
          restrictedDocValue: nextEntityId,
          isApplicableToAll: true,
          allowAccess: true,
        });
      }
    }

    await db.update(schema.users).set(updates).where(eq(schema.users.id, id));
    invalidateSessionCache({ userId: id });

    void writeAuditLog({
      organizationId: org.id,
      userId: c.get('user')?.id,
      action: 'USER_UPDATED',
      resourceType: 'user',
      resourceId: id,
      details: { updatedFields: Object.keys(body) },
    });

    return c.json({ success: true });
  } catch (error: any) {
    return c.json(
      { success: false, error: { code: 'UPDATE_USER_FAILED', message: error.message } },
      400
    );
  }
});

// Safe Delete User (Only allowed if ZERO linked transactions; otherwise must disable)
authIamRouter.delete('/users/:id', requirePermission('users.manage'), async (c) => {
  try {
    const id = await resolveUserUuid(c.req.param('id'));
    if (!id) {
      return c.json({ success: false, error: { code: 'NOT_FOUND', message: 'User not found.' } }, 404);
    }
    const currentUser = c.get('user')!;
    const org = await getRootOrganization(c.get('organizationId'));
    if (!org) {
      return c.json({ success: false, error: { code: 'ORG_NOT_FOUND', message: 'Organization not found.' } }, 500);
    }

    if (currentUser.id === id) {
      return c.json(
        {
          success: false,
          error: { code: 'CANNOT_DELETE_SELF', message: 'You cannot delete your own active account.' },
        },
        400
      );
    }

    const [target] = await db
      .select()
      .from(schema.users)
      .where(and(eq(schema.users.id, id), eq(schema.users.organizationId, org.id), isNull(schema.users.deletedAt)))
      .limit(1);

    if (!target) {
      return c.json({ success: false, error: { code: 'NOT_FOUND', message: 'User not found.' } }, 404);
    }

    // Check for any linked transactions
    const [linkedAgreements, linkedComments] = await Promise.all([
      db
        .select({ id: schema.agreements.id })
        .from(schema.agreements)
        .where(eq(schema.agreements.createdBy, id))
        .limit(1),
      db
        .select({ id: schema.comments.id })
        .from(schema.comments)
        .where(eq(schema.comments.userId, id))
        .limit(1),
    ]);

    if (linkedAgreements.length > 0 || linkedComments.length > 0) {
      return c.json(
        {
          success: false,
          error: {
            code: 'USER_HAS_TRANSACTIONS',
            message:
              'This user has linked contract transactions or review activity and cannot be deleted. Please disable their account instead.',
          },
        },
        409
      );
    }

    // Cleanly remove auth records & delete user
    invalidateSessionCache({ userId: id });
    await Promise.all([
      db.delete(schema.sessions).where(eq(schema.sessions.userId, id)),
      db.delete(schema.accounts).where(eq(schema.accounts.userId, id)),
      db.delete(schema.twoFactors).where(eq(schema.twoFactors.userId, id)),
      db.delete(schema.trustedDevices).where(eq(schema.trustedDevices.userId, id)),
      db.delete(schema.userSecurityProfiles).where(eq(schema.userSecurityProfiles.userId, id)),
      db.delete(schema.userPermissionRestrictions).where(eq(schema.userPermissionRestrictions.userId, id)),
      db.delete(schema.organizationMembers).where(eq(schema.organizationMembers.userId, id)),
    ]);

    await db.delete(schema.users).where(eq(schema.users.id, id));

    void writeAuditLog({
      organizationId: org.id,
      userId: currentUser.id,
      action: 'USER_DELETED',
      resourceType: 'user',
      resourceId: id,
      details: { email: target.email, name: target.name },
    });

    return c.json({ success: true });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: {
          code: 'DELETE_USER_FAILED',
          message:
            'This user has linked records in the system and cannot be permanently deleted. Please disable the account instead.',
        },
      },
      409
    );
  }
});

// Admin-only Password Reset for Existing Users
authIamRouter.post('/users/:id/reset-password', requirePermission('users.reset_password'), async (c) => {
  try {
    const id = await resolveUserUuid(c.req.param('id'));
    if (!id) {
      return c.json({ success: false, error: { code: 'NOT_FOUND', message: 'User not found.' } }, 404);
    }
    const org = await getRootOrganization(c.get('organizationId'));
    if (!org) {
      return c.json({ success: false, error: { code: 'ORG_NOT_FOUND', message: 'Organization not found.' } }, 500);
    }

    const [targetUser] = await db
      .select()
      .from(schema.users)
      .where(and(eq(schema.users.id, id), eq(schema.users.organizationId, org.id), isNull(schema.users.deletedAt)))
      .limit(1);

    if (!targetUser) {
      return c.json({ success: false, error: { code: 'NOT_FOUND', message: 'User not found.' } }, 404);
    }

    const body = await c.req.json().catch(() => ({}));
    const temporaryPassword =
      String(body.temporaryPassword || '').trim() || generateTemporaryPassword(14);
    const forceResetOnNextLogin = body.forceResetOnNextLogin !== false;
    const revokeSessions = body.revokeSessions !== false;

    const { policy } = await getOrCreateSecurityPolicy(org.id);
    if (temporaryPassword.length < (policy.passwordMinLength || 8)) {
      return c.json(
        {
          success: false,
          error: {
            code: 'WEAK_PASSWORD',
            message: `Temporary password must be at least ${policy.passwordMinLength || 8} characters.`,
          },
        },
        400
      );
    }

    const hashed = hashPassword(temporaryPassword);
    const [existingAccount] = await db
      .select()
      .from(schema.accounts)
      .where(and(eq(schema.accounts.userId, targetUser.id), eq(schema.accounts.providerId, 'credential')))
      .limit(1);

    if (existingAccount) {
      await db
        .update(schema.accounts)
        .set({ password: hashed, updatedAt: new Date() })
        .where(eq(schema.accounts.id, existingAccount.id));
    } else {
      await db.insert(schema.accounts).values({
        userId: targetUser.id,
        accountId: targetUser.email,
        providerId: 'credential',
        password: hashed,
      });
    }

    await db
      .update(schema.users)
      .set({ mustResetPassword: forceResetOnNextLogin, updatedAt: new Date() })
      .where(eq(schema.users.id, targetUser.id));

    let revokedSessionsCount = 0;
    if (revokeSessions) {
      const deleted = await db
        .delete(schema.sessions)
        .where(eq(schema.sessions.userId, targetUser.id))
        .returning({ id: schema.sessions.id });
      revokedSessionsCount = deleted.length;
    }
    invalidateSessionCache({ userId: targetUser.id });

    await writeAuditLog({
      organizationId: org.id,
      userId: c.get('user')?.id,
      action: 'ADMIN_PASSWORD_RESET',
      resourceType: 'user',
      resourceId: targetUser.id,
      details: {
        targetEmail: targetUser.email,
        forceResetOnNextLogin,
        revokedSessionsCount,
      },
    });

    return c.json({
      success: true,
      data: {
        userId: targetUser.id,
        email: targetUser.email,
        temporaryPassword,
        mustResetPassword: forceResetOnNextLogin,
        revokedSessionsCount,
      },
    });
  } catch (error: any) {
    return c.json(
      { success: false, error: { code: 'RESET_PASSWORD_FAILED', message: error.message } },
      500
    );
  }
});

// Active Session Revocation (single or all)
authIamRouter.delete('/users/:id/sessions/:sessionId', requireAuth, async (c) => {
  const id = await resolveUserUuid(c.req.param('id'));
  if (!id) {
    return c.json({ success: false, error: { code: 'NOT_FOUND', message: 'User not found.' } }, 404);
  }
  const sessionId = c.req.param('sessionId');
  const currentUser = c.get('user')!;

  if (currentUser.id !== id && !c.get('isAdmin')) {
    return c.json({ success: false, error: { code: 'FORBIDDEN', message: 'Admin privileges required.' } }, 403);
  }

  await db
    .delete(schema.sessions)
    .where(and(eq(schema.sessions.id, sessionId), eq(schema.sessions.userId, id)));
  invalidateSessionCache({ userId: id });

  return c.json({ success: true });
});

authIamRouter.delete('/users/:id/sessions', requireAuth, async (c) => {
  const id = await resolveUserUuid(c.req.param('id'));
  if (!id) {
    return c.json({ success: false, error: { code: 'NOT_FOUND', message: 'User not found.' } }, 404);
  }
  const currentUser = c.get('user')!;

  if (currentUser.id !== id && !c.get('isAdmin')) {
    return c.json({ success: false, error: { code: 'FORBIDDEN', message: 'Admin privileges required.' } }, 403);
  }

  const deleted = await db
    .delete(schema.sessions)
    .where(eq(schema.sessions.userId, id))
    .returning({ id: schema.sessions.id });
  invalidateSessionCache({ userId: id });

  return c.json({ success: true, revokedCount: deleted.length });
});

// ============================================================================
// 6. COMPANY SECURITY SETTINGS & HOLDING ORGANIZATION PROFILE
// ============================================================================

authIamRouter.get('/settings/security', requireAuth, async (c) => {
  const org = await getRootOrganization(c.get('organizationId'));
  if (!org) {
    return c.json({ success: false, error: { code: 'ORG_NOT_FOUND', message: 'Organization not found.' } }, 404);
  }

  const [{ policy, allowEmailInvitations, twoFactorPolicy }, dbCurrencies] =
    await Promise.all([
      getOrCreateSecurityPolicy(org.id),
      db
        .select()
        .from(schema.currencies)
        .where(eq(schema.currencies.isActive, true)),
    ]);

  const fallbackCurrencies = [
    { code: 'KES', name: 'Kenyan Shilling', symbol: 'KSh', decimalPlaces: 2, isBaseCurrency: false, isActive: true },
    { code: 'USD', name: 'US Dollar', symbol: '$', decimalPlaces: 2, isBaseCurrency: true, isActive: true },
    { code: 'UGX', name: 'Ugandan Shilling', symbol: 'USh', decimalPlaces: 0, isBaseCurrency: false, isActive: true },
    { code: 'TZS', name: 'Tanzanian Shilling', symbol: 'TSh', decimalPlaces: 0, isBaseCurrency: false, isActive: true },
    { code: 'RWF', name: 'Rwandan Franc', symbol: 'FRw', decimalPlaces: 0, isBaseCurrency: false, isActive: true },
    { code: 'EUR', name: 'Euro', symbol: '€', decimalPlaces: 2, isBaseCurrency: false, isActive: true },
    { code: 'GBP', name: 'British Pound', symbol: '£', decimalPlaces: 2, isBaseCurrency: false, isActive: true },
  ];

  const currencyRows = dbCurrencies.length > 0 ? dbCurrencies : fallbackCurrencies;
  const availableCurrencies = [...currencyRows]
    .sort((a, b) => a.code.localeCompare(b.code))
    .map((c) => ({ code: c.code, label: `${c.code} — ${c.name}` }));

  return c.json({
    success: true,
    data: {
      allowEmailInvitations,
      twoFactorPolicy,
      enforceTwoFactor: policy.twoFactorEnforcement === 'mandatory_all',
      sessionTimeoutMinutes: policy.sessionMaxIdleMinutes || 480,
      minPasswordLength: policy.passwordMinLength || 10,
      requirePasswordSpecialChar: policy.passwordRequireSymbols,
      availableCurrencies,
      holdingOrganization: {
        id: org.id,
        name: org.name,
        legalName: org.legalName || '',
        tradeName: org.tradeName || '',
        registrationNumber: org.registrationNumber || '',
        taxPin: org.taxPin || '',
        countryCode: org.countryCode || 'KE',
        defaultCurrencyCode: org.defaultCurrencyCode || 'USD',
        officialEmail: org.officialEmail || '',
        industry: org.industry || '',
      },
    },
  });
});

authIamRouter.patch('/settings/security', requirePermission('settings.manage'), async (c) => {
  try {
    const org = await getRootOrganization(c.get('organizationId'));
    if (!org) {
      return c.json({ success: false, error: { code: 'ORG_NOT_FOUND', message: 'Organization not found.' } }, 404);
    }

    const body = await c.req.json();
    const { policy } = await getOrCreateSecurityPolicy(org.id);

    const nextSettings = {
      ...((org.settings || {}) as Record<string, unknown>),
      ...(body.allowEmailInvitations !== undefined
        ? { allowEmailInvitations: Boolean(body.allowEmailInvitations) }
        : {}),
      ...(body.twoFactorPolicy !== undefined ? { twoFactorPolicy: body.twoFactorPolicy } : {}),
    };

    const orgUpdates: Record<string, unknown> = {
      settings: nextSettings,
      updatedAt: new Date(),
    };

    if (body.holdingOrganization) {
      const h = body.holdingOrganization;
      if (h.name !== undefined) orgUpdates.name = String(h.name).trim();
      if (h.legalName !== undefined) orgUpdates.legalName = String(h.legalName).trim();
      if (h.tradeName !== undefined) orgUpdates.tradeName = String(h.tradeName).trim();
      if (h.registrationNumber !== undefined) orgUpdates.registrationNumber = String(h.registrationNumber).trim();
      if (h.taxPin !== undefined) orgUpdates.taxPin = String(h.taxPin).trim();
      if (h.countryCode !== undefined) orgUpdates.countryCode = String(h.countryCode).trim().toUpperCase();
      if (h.defaultCurrencyCode !== undefined) orgUpdates.defaultCurrencyCode = String(h.defaultCurrencyCode).trim().toUpperCase();
      if (h.officialEmail !== undefined) orgUpdates.officialEmail = String(h.officialEmail).trim();
      if (h.industry !== undefined) orgUpdates.industry = String(h.industry).trim();
    }

    await db.update(schema.organizations).set(orgUpdates).where(eq(schema.organizations.id, org.id));

    const enforcementVal =
      body.twoFactorPolicy === 'all'
        ? 'mandatory_all'
        : body.twoFactorPolicy === 'admins'
          ? 'mandatory_admins'
          : 'optional';

    await db
      .update(schema.enterpriseSecurityPolicies)
      .set({
        twoFactorEnforcement: enforcementVal,
        ...(body.sessionTimeoutMinutes !== undefined
          ? { sessionMaxIdleMinutes: Math.max(30, Number(body.sessionTimeoutMinutes) || 480) }
          : {}),
        ...(body.minPasswordLength !== undefined
          ? { passwordMinLength: Math.max(8, Math.min(32, Number(body.minPasswordLength) || 10)) }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(schema.enterpriseSecurityPolicies.id, policy.id));

    await writeAuditLog({
      organizationId: org.id,
      userId: c.get('user')?.id,
      action: 'SECURITY_SETTINGS_UPDATED',
      resourceType: 'organization',
      resourceId: org.id,
      details: {
        allowEmailInvitations: nextSettings.allowEmailInvitations,
        twoFactorPolicy: nextSettings.twoFactorPolicy,
      },
    });

    return c.json({ success: true });
  } catch (error: any) {
    return c.json(
      { success: false, error: { code: 'SETTINGS_UPDATE_FAILED', message: error.message } },
      400
    );
  }
});

// Quick helper endpoint for generating a strong temporary password on demand
authIamRouter.get('/auth/generate-password', requireAdmin, (c) => {
  return c.json({ success: true, password: generateTemporaryPassword(14) });
});

// ============================================================================
// 7. PLATFORM CURRENCIES & EXCHANGE RATES CRUD (/api/v1/settings/currencies)
// ============================================================================

const DEFAULT_CURRENCIES = [
  { code: 'USD', name: 'US Dollar', symbol: '$', decimalPlaces: 2, isBaseCurrency: true, isActive: true, rate: '1.000000' },
  { code: 'KES', name: 'Kenyan Shilling', symbol: 'KSh', decimalPlaces: 2, isBaseCurrency: false, isActive: true, rate: '129.500000' },
  { code: 'UGX', name: 'Ugandan Shilling', symbol: 'USh', decimalPlaces: 0, isBaseCurrency: false, isActive: true, rate: '3720.000000' },
  { code: 'TZS', name: 'Tanzanian Shilling', symbol: 'TSh', decimalPlaces: 0, isBaseCurrency: false, isActive: true, rate: '2640.000000' },
  { code: 'RWF', name: 'Rwandan Franc', symbol: 'FRw', decimalPlaces: 0, isBaseCurrency: false, isActive: true, rate: '1360.000000' },
  { code: 'EUR', name: 'Euro', symbol: '€', decimalPlaces: 2, isBaseCurrency: false, isActive: true, rate: '0.920000' },
  { code: 'GBP', name: 'British Pound', symbol: '£', decimalPlaces: 2, isBaseCurrency: false, isActive: true, rate: '0.790000' },
];

async function ensureSeedCurrencies() {
  const existing = await db.select().from(schema.currencies);
  if (existing.length > 0) return existing;
  for (const item of DEFAULT_CURRENCIES) {
    await db
      .insert(schema.currencies)
      .values({
        code: item.code,
        name: item.name,
        symbol: item.symbol,
        decimalPlaces: item.decimalPlaces,
        isBaseCurrency: item.isBaseCurrency,
        isActive: item.isActive,
      })
      .onConflictDoNothing();
  }
  return db.select().from(schema.currencies);
}

authIamRouter.get('/settings/currencies', requireAuth, async (c) => {
  const rows = await ensureSeedCurrencies();
  const rates = await db
    .select()
    .from(schema.exchangeRates)
    .orderBy(desc(schema.exchangeRates.effectiveDate));

  const latestRateByTarget = new Map<string, { rate: string; source: string; effectiveDate: Date }>();
  for (const r of rates) {
    if (!latestRateByTarget.has(r.targetCurrency)) {
      latestRateByTarget.set(r.targetCurrency, {
        rate: String(r.rate),
        source: r.source,
        effectiveDate: r.effectiveDate,
      });
    }
  }

  const base = rows.find((r) => r.isBaseCurrency)?.code || 'USD';
  const data = [...rows]
    .sort((a, b) => (a.isBaseCurrency ? -1 : b.isBaseCurrency ? 1 : a.code.localeCompare(b.code)))
    .map((row) => {
      const rateInfo = latestRateByTarget.get(row.code);
      const defaultRate = DEFAULT_CURRENCIES.find((d) => d.code === row.code)?.rate || '1.000000';
      return {
        code: row.code,
        name: row.name,
        symbol: row.symbol,
        decimalPlaces: row.decimalPlaces,
        isBaseCurrency: row.isBaseCurrency,
        isActive: row.isActive,
        exchangeRate: row.isBaseCurrency ? '1.00' : Number(rateInfo?.rate || defaultRate).toString(),
        rateSource: rateInfo?.source || 'corporate_treasury',
        updatedAt: row.updatedAt,
      };
    });

  return c.json({ success: true, baseCurrency: base, data });
});

authIamRouter.post('/settings/currencies', requirePermission('settings.manage'), async (c) => {
  try {
    const org = await getRootOrganization(c.get('organizationId'));
    const body = await c.req.json();
    const code = String(body.code || '').trim().toUpperCase();
    const name = String(body.name || '').trim();
    const symbol = String(body.symbol || '').trim();
    const decimalPlaces = Math.max(0, Math.min(4, Number(body.decimalPlaces ?? 2)));
    const isBaseCurrency = Boolean(body.isBaseCurrency);
    const isActive = body.isActive !== undefined ? Boolean(body.isActive) : true;
    const exchangeRate = Number(body.exchangeRate || 1);

    if (!/^[A-Z]{3}$/.test(code) || !name || !symbol) {
      return c.json(
        { success: false, error: { code: 'VALIDATION_ERROR', message: 'Valid 3-letter ISO code, name, and symbol are required.' } },
        400
      );
    }

    if (isBaseCurrency) {
      await db.update(schema.currencies).set({ isBaseCurrency: false, updatedAt: new Date() });
    }

    const [created] = await db
      .insert(schema.currencies)
      .values({ code, name, symbol, decimalPlaces, isBaseCurrency, isActive })
      .onConflictDoUpdate({
        target: schema.currencies.code,
        set: { name, symbol, decimalPlaces, isBaseCurrency, isActive, updatedAt: new Date() },
      })
      .returning();

    const allCurrencies = await db.select().from(schema.currencies);
    const baseCode = allCurrencies.find((r) => r.isBaseCurrency)?.code || 'USD';
    if (exchangeRate > 0 && org) {
      await db.insert(schema.exchangeRates).values({
        organizationId: org.id,
        baseCurrency: baseCode,
        targetCurrency: code,
        rate: exchangeRate.toFixed(6),
        source: 'admin_configured',
      });
    }

    if (org) {
      await writeAuditLog({
        organizationId: org.id,
        userId: c.get('user')?.id,
        action: 'CURRENCY_CONFIGURED',
        resourceType: 'currency',
        resourceLabel: `${code} — ${name}`,
        after: { code, name, symbol, decimalPlaces, isBaseCurrency, isActive, exchangeRate },
        ipAddress: c.req.header('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1',
        userAgent: c.req.header('user-agent') || '',
      });
    }

    return c.json({ success: true, data: created }, 201);
  } catch (error: any) {
    return c.json(
      { success: false, error: { code: 'CURRENCY_CREATE_FAILED', message: error.message } },
      400
    );
  }
});

authIamRouter.patch('/settings/currencies/:code', requirePermission('settings.manage'), async (c) => {
  try {
    const org = await getRootOrganization(c.get('organizationId'));
    const code = c.req.param('code').toUpperCase();
    const [existing] = await db
      .select()
      .from(schema.currencies)
      .where(eq(schema.currencies.code, code))
      .limit(1);

    if (!existing) {
      return c.json({ success: false, error: { code: 'NOT_FOUND', message: `Currency ${code} not found.` } }, 404);
    }

    const body = await c.req.json();
    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (body.name !== undefined) updates.name = String(body.name).trim();
    if (body.symbol !== undefined) updates.symbol = String(body.symbol).trim();
    if (body.decimalPlaces !== undefined) updates.decimalPlaces = Math.max(0, Math.min(4, Number(body.decimalPlaces)));
    if (body.isActive !== undefined) updates.isActive = Boolean(body.isActive);
    if (body.isBaseCurrency !== undefined) {
      const nextBase = Boolean(body.isBaseCurrency);
      if (nextBase) {
        await db.update(schema.currencies).set({ isBaseCurrency: false, updatedAt: new Date() });
      }
      updates.isBaseCurrency = nextBase;
    }

    const [updated] = await db
      .update(schema.currencies)
      .set(updates)
      .where(eq(schema.currencies.code, code))
      .returning();

    if (body.exchangeRate !== undefined && Number(body.exchangeRate) > 0 && org) {
      const allCurrencies = await db.select().from(schema.currencies);
      const baseCode = allCurrencies.find((r) => r.isBaseCurrency)?.code || 'USD';
      await db.insert(schema.exchangeRates).values({
        organizationId: org.id,
        baseCurrency: baseCode,
        targetCurrency: code,
        rate: Number(body.exchangeRate).toFixed(6),
        source: 'admin_configured',
      });
    }

    if (org) {
      await writeAuditLog({
        organizationId: org.id,
        userId: c.get('user')?.id,
        action: 'CURRENCY_UPDATED',
        resourceType: 'currency',
        resourceLabel: `${code} — ${updated.name}`,
        before: {
          name: existing.name,
          symbol: existing.symbol,
          decimalPlaces: existing.decimalPlaces,
          isBaseCurrency: existing.isBaseCurrency,
          isActive: existing.isActive,
        },
        after: {
          name: updated.name,
          symbol: updated.symbol,
          decimalPlaces: updated.decimalPlaces,
          isBaseCurrency: updated.isBaseCurrency,
          isActive: updated.isActive,
          exchangeRate: body.exchangeRate,
        },
        ipAddress: c.req.header('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1',
        userAgent: c.req.header('user-agent') || '',
      });
    }

    return c.json({ success: true, data: updated });
  } catch (error: any) {
    return c.json(
      { success: false, error: { code: 'CURRENCY_UPDATE_FAILED', message: error.message } },
      400
    );
  }
});

authIamRouter.delete('/settings/currencies/:code', requirePermission('settings.manage'), async (c) => {
  try {
    const org = await getRootOrganization(c.get('organizationId'));
    const code = c.req.param('code').toUpperCase();
    const [existing] = await db
      .select()
      .from(schema.currencies)
      .where(eq(schema.currencies.code, code))
      .limit(1);

    if (!existing) {
      return c.json({ success: false, error: { code: 'NOT_FOUND', message: 'Currency not found.' } }, 404);
    }
    if (existing.isBaseCurrency) {
      return c.json(
        { success: false, error: { code: 'CANNOT_DELETE_BASE', message: 'Cannot delete the active base currency. Assign another base currency first.' } },
        400
      );
    }

    await db.delete(schema.currencies).where(eq(schema.currencies.code, code));

    if (org) {
      await writeAuditLog({
        organizationId: org.id,
        userId: c.get('user')?.id,
        action: 'CURRENCY_DELETED',
        resourceType: 'currency',
        resourceLabel: `${code} — ${existing.name}`,
        before: { code: existing.code, name: existing.name, symbol: existing.symbol },
        ipAddress: c.req.header('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1',
        userAgent: c.req.header('user-agent') || '',
      });
    }

    return c.json({ success: true });
  } catch (error: any) {
    return c.json(
      { success: false, error: { code: 'CURRENCY_DELETE_FAILED', message: error.message } },
      400
    );
  }
});

// ============================================================================
// 8. PLATFORM ENTITIES CONFIGURATION (/api/v1/settings/entities)
// ============================================================================

authIamRouter.get('/settings/entities', requireAuth, async (c) => {
  const org = await getRootOrganization(c.get('organizationId'));
  if (!org) {
    return c.json({ success: false, error: { code: 'ORG_NOT_FOUND', message: 'Organization not found.' } }, 404);
  }

  const [entities, countries] = await Promise.all([
    db
      .select()
      .from(schema.companies)
      .where(
        and(
          eq(schema.companies.organizationId, org.id),
          eq(schema.companies.isInternalEntity, true),
          isNull(schema.companies.deletedAt)
        )
      )
      .orderBy(schema.companies.name),
    db.select().from(schema.countries).where(eq(schema.countries.isActive, true)),
  ]);

  const countryById = new Map(countries.map((ct) => [ct.id, ct]));

  const data = entities.map((e) => {
    const ct = e.incorporationCountryId ? countryById.get(e.incorporationCountryId) : null;
    return {
      id: e.id,
      name: e.name,
      legalName: e.legalName,
      registrationNumber: e.registrationNumber || '',
      taxPin: e.taxPin || '',
      entityType: e.entityType,
      currencyCode: e.currencyCode || 'USD',
      countryId: e.incorporationCountryId || '',
      countryName: ct?.name || '',
      countryCode: ct?.code || '',
      industry: e.industry || '',
      email: e.email || '',
      phone: e.phone || '',
      status: e.status,
      updatedAt: e.updatedAt,
    };
  });

  return c.json({
    success: true,
    data,
    countries: countries.map((ct) => ({ id: ct.id, code: ct.code, name: ct.name, currencyCode: ct.currencyCode })),
  });
});

authIamRouter.post('/settings/entities', requirePermission('settings.manage'), async (c) => {
  try {
    const org = await getRootOrganization(c.get('organizationId'));
    if (!org) {
      return c.json({ success: false, error: { code: 'ORG_NOT_FOUND', message: 'Organization not found.' } }, 404);
    }

    const body = await c.req.json();
    const name = String(body.name || '').trim();
    const legalName = String(body.legalName || name).trim();
    if (!name) {
      return c.json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Entity display name is required.' } }, 400);
    }

    const [created] = await db
      .insert(schema.companies)
      .values({
        organizationId: org.id,
        name,
        legalName,
        registrationNumber: body.registrationNumber ? String(body.registrationNumber).trim() : null,
        taxPin: body.taxPin ? String(body.taxPin).trim() : null,
        entityType: String(body.entityType || 'private_limited'),
        incorporationCountryId: body.countryId ? String(body.countryId) : null,
        currencyCode: String(body.currencyCode || 'USD').trim().toUpperCase(),
        industry: body.industry ? String(body.industry).trim() : null,
        email: body.email ? String(body.email).trim() : null,
        phone: body.phone ? String(body.phone).trim() : null,
        isInternalEntity: true,
        status: String(body.status || 'active'),
      })
      .returning();

    await writeAuditLog({
      organizationId: org.id,
      userId: c.get('user')?.id,
      action: 'OPERATING_ENTITY_CREATED',
      resourceType: 'entity',
      resourceId: created.id,
      resourceLabel: created.name,
      after: {
        name: created.name,
        legalName: created.legalName,
        currencyCode: created.currencyCode,
        registrationNumber: created.registrationNumber,
        taxPin: created.taxPin,
        status: created.status,
      },
      ipAddress: c.req.header('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1',
      userAgent: c.req.header('user-agent') || '',
    });

    return c.json({ success: true, data: created }, 201);
  } catch (error: any) {
    return c.json(
      { success: false, error: { code: 'ENTITY_CREATE_FAILED', message: error.message } },
      400
    );
  }
});

authIamRouter.patch('/settings/entities/:id', requirePermission('settings.manage'), async (c) => {
  try {
    const org = await getRootOrganization(c.get('organizationId'));
    if (!org) {
      return c.json({ success: false, error: { code: 'ORG_NOT_FOUND', message: 'Organization not found.' } }, 404);
    }

    const id = c.req.param('id');
    const [existing] = await db
      .select()
      .from(schema.companies)
      .where(
        and(
          eq(schema.companies.id, id),
          eq(schema.companies.organizationId, org.id),
          eq(schema.companies.isInternalEntity, true)
        )
      )
      .limit(1);

    if (!existing) {
      return c.json({ success: false, error: { code: 'NOT_FOUND', message: 'Operating entity not found.' } }, 404);
    }

    const body = await c.req.json();
    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (body.name !== undefined) updates.name = String(body.name).trim();
    if (body.legalName !== undefined) updates.legalName = String(body.legalName).trim();
    if (body.registrationNumber !== undefined) updates.registrationNumber = String(body.registrationNumber).trim();
    if (body.taxPin !== undefined) updates.taxPin = String(body.taxPin).trim();
    if (body.currencyCode !== undefined) updates.currencyCode = String(body.currencyCode).trim().toUpperCase();
    if (body.entityType !== undefined) updates.entityType = String(body.entityType);
    if (body.countryId !== undefined) updates.incorporationCountryId = body.countryId || null;
    if (body.industry !== undefined) updates.industry = String(body.industry).trim();
    if (body.email !== undefined) updates.email = String(body.email).trim();
    if (body.phone !== undefined) updates.phone = String(body.phone).trim();
    if (body.status !== undefined) updates.status = String(body.status);

    const [updated] = await db
      .update(schema.companies)
      .set(updates)
      .where(eq(schema.companies.id, id))
      .returning();

    await writeAuditLog({
      organizationId: org.id,
      userId: c.get('user')?.id,
      action: 'OPERATING_ENTITY_UPDATED',
      resourceType: 'entity',
      resourceId: updated.id,
      resourceLabel: updated.name,
      before: {
        name: existing.name,
        legalName: existing.legalName,
        currencyCode: existing.currencyCode,
        taxPin: existing.taxPin,
        status: existing.status,
      },
      after: {
        name: updated.name,
        legalName: updated.legalName,
        currencyCode: updated.currencyCode,
        taxPin: updated.taxPin,
        status: updated.status,
      },
      ipAddress: c.req.header('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1',
      userAgent: c.req.header('user-agent') || '',
    });

    return c.json({ success: true, data: updated });
  } catch (error: any) {
    return c.json(
      { success: false, error: { code: 'ENTITY_UPDATE_FAILED', message: error.message } },
      400
    );
  }
});

// ============================================================================
// 9. LIVE ISO/IEC 27001:2022 AUDIT TRAIL (/api/v1/settings/audit-logs)
// ============================================================================

authIamRouter.get('/settings/audit-logs', requireAuth, async (c) => {
  const org = await getRootOrganization(c.get('organizationId'));
  if (!org) {
    return c.json({ success: false, error: { code: 'ORG_NOT_FOUND', message: 'Organization not found.' } }, 404);
  }

  const q = (c.req.query('q') || '').trim().toLowerCase();
  const categoryFilter = (c.req.query('category') || 'ALL').toUpperCase();
  const outcomeFilter = (c.req.query('outcome') || 'ALL').toUpperCase();
  const severityFilter = (c.req.query('severity') || 'ALL').toUpperCase();
  const page = Math.max(1, Number(c.req.query('page') || 1));
  const pageSize = Math.min(100, Math.max(5, Number(c.req.query('pageSize') || 15)));

  const rawRows = await db
    .select({
      id: schema.auditLogs.id,
      organizationId: schema.auditLogs.organizationId,
      userId: schema.auditLogs.userId,
      action: schema.auditLogs.action,
      entityType: schema.auditLogs.entityType,
      entityId: schema.auditLogs.entityId,
      changes: schema.auditLogs.changes,
      ipAddress: schema.auditLogs.ipAddress,
      userAgent: schema.auditLogs.userAgent,
      createdAt: schema.auditLogs.createdAt,
      userName: schema.users.name,
      userEmail: schema.users.email,
      userRole: schema.users.role,
    })
    .from(schema.auditLogs)
    .leftJoin(schema.users, eq(schema.auditLogs.userId, schema.users.id))
    .where(eq(schema.auditLogs.organizationId, org.id))
    .orderBy(desc(schema.auditLogs.createdAt))
    .limit(500);

  const normalized = rawRows.map((row) => {
    const ch = (row.changes && typeof row.changes === 'object' ? row.changes : {}) as Record<string, any>;
    const iso = (ch.iso && typeof ch.iso === 'object' ? ch.iso : {}) as Record<string, any>;

    const actorName = iso.actorName || row.userName || 'System Engine';
    const actorEmail = iso.actorEmail || row.userEmail || 'system@mkataba.internal';
    const actorRole = iso.actorRole || row.userRole || 'system';
    const category = String(iso.category || (row.entityType || 'GOVERNANCE').toUpperCase());
    const severity = String(iso.severity || 'INFO');
    const outcome = String(iso.outcome || 'SUCCESS');
    const controlRef = String(iso.controlRef || 'ISO 27001 A.8.15');
    const resourceLabel = String(iso.resourceLabel || row.entityId || row.entityType);
    const deviceLabel = String(iso.deviceLabel || parseDeviceLabel(row.userAgent));
    const summary = String(iso.summary || row.action.replace(/_/g, ' '));
    const integrityHash =
      String(
        iso.integrityHash ||
        computeAuditHash({
          id: row.id,
          action: row.action,
          entityType: row.entityType,
          entityId: row.entityId,
          createdAt: row.createdAt,
        })
      );

    return {
      id: row.id,
      timestamp: row.createdAt instanceof Date ? row.createdAt.toISOString() : String(row.createdAt),
      actorName,
      actorEmail,
      actorRole,
      action: row.action,
      category,
      severity,
      outcome,
      controlRef,
      isoStandard: String(iso.standard || 'ISO/IEC 27001:2022 A.8.15'),
      entityType: row.entityType,
      entityId: String(iso.resourceId || row.entityId),
      resourceLabel,
      summary,
      ipAddress: row.ipAddress || '127.0.0.1',
      deviceLabel,
      userAgent: row.userAgent || '',
      httpMethod: iso.httpMethod || null,
      httpPath: iso.httpPath || null,
      httpStatus: iso.httpStatus || null,
      integrityHash,
      before: ch.before || null,
      after: ch.after || null,
      details: ch.details || (Object.keys(iso).length === 0 ? ch : {}),
    };
  });

  const summaryStats = {
    total: normalized.length,
    successCount: normalized.filter((r) => r.outcome === 'SUCCESS').length,
    deniedOrFailedCount: normalized.filter((r) => r.outcome !== 'SUCCESS').length,
    highSeverityCount: normalized.filter((r) => r.severity === 'HIGH' || r.severity === 'CRITICAL').length,
    uniqueActors: new Set(normalized.map((r) => r.actorEmail)).size,
  };

  const filtered = normalized.filter((item) => {
    if (categoryFilter !== 'ALL' && item.category !== categoryFilter) return false;
    if (outcomeFilter !== 'ALL' && item.outcome !== outcomeFilter) return false;
    if (severityFilter !== 'ALL' && item.severity !== severityFilter) return false;
    if (q) {
      const hay = `${item.actorName} ${item.actorEmail} ${item.action} ${item.resourceLabel} ${item.entityType} ${item.ipAddress} ${item.controlRef} ${item.summary} ${item.integrityHash}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const totalFiltered = filtered.length;
  const start = (page - 1) * pageSize;
  const paginated = filtered.slice(start, start + pageSize);

  return c.json({
    success: true,
    data: paginated,
    meta: {
      total: totalFiltered,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(totalFiltered / pageSize)),
      standard: 'ISO/IEC 27001:2022 A.8.15 & SOC-2 CC7.2',
    },
    stats: summaryStats,
  });
});

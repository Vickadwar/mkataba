/**
 * ============================================================================
 * DOMAIN: Production Authentication & Enterprise IAM Authorization Middleware
 * FILE: src/server/middleware/auth-guard.ts
 * ============================================================================
 *
 * Enforces real PostgreSQL session cookies (`mkataba_session`), caches resolved
 * session + security contexts in-memory for 30 seconds (invalidated immediately
 * on logout, session revoke, user/role edit, or password reset) so navigation
 * and parallel API calls remain fast and never starve the database pool.
 */

import type { Context, MiddlewareHandler } from 'hono';
import type { AppBindings, AuthUser, AuthSession } from '../types';
import { canUserAccessModule } from '@/lib/enterprise-iam';
import type { EnterpriseModule } from '@/db/schema/enums';
import { db } from '@/db';
import * as schema from '@/db/schema';
import { and, eq, gt, inArray, isNull } from 'drizzle-orm';
import {
  ACTIVE_ENTITY_COOKIE,
  SESSION_COOKIE_NAME,
  hasPermission,
  isAdminPermissions,
  parseCookies,
} from '@/lib/auth-crypto';

interface CachedSessionEntry {
  user: AuthUser;
  session: AuthSession;
  organizationId: string | null;
  permissions: string[];
  isAdmin: boolean;
  roleProfileId: string | null;
  roleProfileName: string | null;
  allowedEntityId: string | null;
  allowedEntityName: string | null;
  cachedAt: number;
}

const SESSION_CACHE_TTL_MS = 30_000;
const sessionCache = new Map<string, CachedSessionEntry>();

export function invalidateSessionCache(opts?: { token?: string; userId?: string; all?: boolean }) {
  if (!opts || opts.all) {
    sessionCache.clear();
    return;
  }
  if (opts.token) {
    sessionCache.delete(opts.token);
  }
  if (opts.userId) {
    for (const [token, entry] of sessionCache.entries()) {
      if (entry.user.id === opts.userId) {
        sessionCache.delete(token);
      }
    }
  }
}

function inferDefaultPermissionsFromRole(role: string | null | undefined): string[] {
  const r = (role || '').toLowerCase();
  if (r === 'super_admin' || r === 'admin' || r === 'group_general_counsel') {
    return ['*'];
  }
  if (r === 'executive' || r === 'cfo') {
    return [
      'contracts.read',
      'contracts.approve',
      'contracts.execute',
      'contracts.download',
      'users.view',
      'audit.view',
    ];
  }
  if (r === 'legal_counsel' || r === 'senior_legal_counsel') {
    return [
      'contracts.read',
      'contracts.create',
      'contracts.edit',
      'contracts.approve',
      'contracts.execute',
      'contracts.download',
      'templates.manage',
      'workflows.manage',
      'counterparties.manage',
      'users.view',
    ];
  }
  if (r === 'auditor') {
    return ['contracts.read', 'users.view', 'audit.view'];
  }
  return [
    'contracts.read',
    'contracts.create',
    'contracts.edit',
    'contracts.download',
    'counterparties.manage',
  ];
}

export async function resolveUserSecurityContext(
  userId: string,
  organizationId: string,
  fallbackRole: string
): Promise<{
  permissions: string[];
  isAdmin: boolean;
  roleProfileId: string | null;
  roleProfileName: string | null;
  allowedEntityId: string | null;
  allowedEntityName: string | null;
}> {
  // Run all 3 primary security lookups in parallel (1 network round-trip instead of 3)
  const [secProfiles, directRoles, entityRestrictions] = await Promise.all([
    db
      .select()
      .from(schema.userSecurityProfiles)
      .where(
        and(
          eq(schema.userSecurityProfiles.userId, userId),
          eq(schema.userSecurityProfiles.organizationId, organizationId)
        )
      )
      .limit(1),
    db
      .select({ permissions: schema.roles.permissions })
      .from(schema.userRoles)
      .innerJoin(schema.roles, eq(schema.userRoles.roleId, schema.roles.id))
      .where(eq(schema.userRoles.userId, userId)),
    db
      .select()
      .from(schema.userPermissionRestrictions)
      .where(
        and(
          eq(schema.userPermissionRestrictions.userId, userId),
          eq(schema.userPermissionRestrictions.organizationId, organizationId),
          inArray(schema.userPermissionRestrictions.restrictedDocType, ['entity', 'company']),
          eq(schema.userPermissionRestrictions.allowAccess, true)
        )
      )
      .limit(1),
  ]);

  const secProfile = secProfiles[0];
  const entityRestriction = entityRestrictions[0];
  const targetEntityId =
    entityRestriction?.restrictedDocValue && entityRestriction.restrictedDocValue !== 'ALL'
      ? entityRestriction.restrictedDocValue
      : null;

  // Second parallel round-trip (only for what exists)
  const [rpRows, linkedRoles, entityRows] = await Promise.all([
    secProfile?.roleProfileId
      ? db
          .select()
          .from(schema.roleProfiles)
          .where(eq(schema.roleProfiles.id, secProfile.roleProfileId))
          .limit(1)
      : Promise.resolve([]),
    secProfile?.roleProfileId
      ? db
          .select({ permissions: schema.roles.permissions })
          .from(schema.roleProfileRoles)
          .innerJoin(schema.roles, eq(schema.roleProfileRoles.roleId, schema.roles.id))
          .where(eq(schema.roleProfileRoles.roleProfileId, secProfile.roleProfileId))
      : Promise.resolve([]),
    targetEntityId
      ? db
          .select({ name: schema.companies.name })
          .from(schema.companies)
          .where(eq(schema.companies.id, targetEntityId))
          .limit(1)
      : Promise.resolve([]),
  ]);

  const rp = rpRows[0];
  const roleProfileId = rp?.id || null;
  const roleProfileName = rp?.name || null;

  const permSet = new Set<string>();
  for (const row of linkedRoles) {
    if (Array.isArray(row.permissions)) {
      for (const p of row.permissions) {
        if (typeof p === 'string') permSet.add(p);
      }
    }
  }
  for (const row of directRoles) {
    if (Array.isArray(row.permissions)) {
      for (const p of row.permissions) {
        if (typeof p === 'string') permSet.add(p);
      }
    }
  }

  let permissions = Array.from(permSet);
  if (permissions.length === 0) {
    permissions = inferDefaultPermissionsFromRole(fallbackRole);
  }

  const allowedEntityId = targetEntityId;
  const allowedEntityName = targetEntityId ? entityRows[0]?.name || 'Scoped Entity' : null;
  const isAdmin = isAdminPermissions(permissions, fallbackRole);

  return {
    permissions,
    isAdmin,
    roleProfileId,
    roleProfileName,
    allowedEntityId,
    allowedEntityName,
  };
}

function isPublicApiRoute(path: string): boolean {
  if (
    path === '/api/health' ||
    path === '/api/docs' ||
    path === '/api/openapi.json'
  ) {
    return true;
  }

  const publicAuthSuffixes = [
    '/auth/login',
    '/auth/logout',
    '/auth/change-password/status',
    '/auth/change-password',
    '/auth/2fa/status',
    '/auth/2fa/enable',
    '/auth/2fa/verify',
  ];

  for (const suffix of publicAuthSuffixes) {
    if (path === `/api/v1${suffix}` || path === `/api/poc${suffix}`) {
      return true;
    }
  }
  return false;
}

/**
 * Global Session Middleware
 */
export const sessionMiddleware: MiddlewareHandler<AppBindings> = async (c, next) => {
  c.set('user', null);
  c.set('session', null);
  c.set('organizationId', null);
  c.set('permissions', []);
  c.set('isAdmin', false);
  c.set('roleProfileId', null);
  c.set('roleProfileName', null);
  c.set('allowedEntityId', null);
  c.set('allowedEntityName', null);

  const cookies = parseCookies(c.req.header('cookie'));
  const authHeader = c.req.header('authorization');
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  const sessionToken = cookies[SESSION_COOKIE_NAME] || bearerToken;

  if (sessionToken && sessionToken.length >= 16) {
    const cached = sessionCache.get(sessionToken);
    if (
      cached &&
      Date.now() - cached.cachedAt < SESSION_CACHE_TTL_MS &&
      cached.session.expiresAt > new Date()
    ) {
      c.set('user', cached.user);
      c.set('session', cached.session);
      c.set('organizationId', cached.organizationId);
      c.set('permissions', cached.permissions);
      c.set('isAdmin', cached.isAdmin);
      c.set('roleProfileId', cached.roleProfileId);
      c.set('roleProfileName', cached.roleProfileName);
      c.set('allowedEntityId', cached.allowedEntityId);
      c.set('allowedEntityName', cached.allowedEntityName);
    } else {
      try {
        const now = new Date();
        const rows = await db
          .select({
            session: schema.sessions,
            user: schema.users,
          })
          .from(schema.sessions)
          .innerJoin(schema.users, eq(schema.sessions.userId, schema.users.id))
          .where(
            and(
              eq(schema.sessions.token, sessionToken),
              gt(schema.sessions.expiresAt, now),
              isNull(schema.users.deletedAt)
            )
          )
          .limit(1);

        const record = rows[0];
        if (record) {
          const { session, user } = record;
          const isAccountActive =
            user.status === 'active' && !user.banned && !user.mustResetPassword;

          if (isAccountActive) {
            let orgId = session.activeOrganizationId || user.organizationId || null;
            if (!orgId) {
              const [org] = await db
                .select({ id: schema.organizations.id })
                .from(schema.organizations)
                .limit(1);
              orgId = org?.id || null;
            }

            const authUser: AuthUser = {
              id: user.id,
              name: user.name,
              email: user.email,
              emailVerified: user.emailVerified,
              image: user.image,
              role: user.role,
              status: user.status,
              organizationId: orgId,
              departmentId: user.departmentId,
              phoneNumber: user.phoneNumber,
              jobTitle: user.jobTitle,
              twoFactorEnabled: user.twoFactorEnabled,
              mustResetPassword: user.mustResetPassword,
              banned: user.banned,
            };

            const authSession: AuthSession = {
              id: session.id,
              userId: session.userId,
              token: session.token,
              expiresAt: session.expiresAt,
              ipAddress: session.ipAddress,
              userAgent: session.userAgent,
              activeOrganizationId: orgId,
            };

            const sec = orgId
              ? await resolveUserSecurityContext(user.id, orgId, user.role)
              : {
                  permissions: inferDefaultPermissionsFromRole(user.role),
                  isAdmin: isAdminPermissions([], user.role),
                  roleProfileId: null,
                  roleProfileName: null,
                  allowedEntityId: null,
                  allowedEntityName: null,
                };

            c.set('user', authUser);
            c.set('session', authSession);
            c.set('organizationId', orgId);
            c.set('permissions', sec.permissions);
            c.set('isAdmin', sec.isAdmin);
            c.set('roleProfileId', sec.roleProfileId);
            c.set('roleProfileName', sec.roleProfileName);
            c.set('allowedEntityId', sec.allowedEntityId);
            c.set('allowedEntityName', sec.allowedEntityName);

            sessionCache.set(sessionToken, {
              user: authUser,
              session: authSession,
              organizationId: orgId,
              permissions: sec.permissions,
              isAdmin: sec.isAdmin,
              roleProfileId: sec.roleProfileId,
              roleProfileName: sec.roleProfileName,
              allowedEntityId: sec.allowedEntityId,
              allowedEntityName: sec.allowedEntityName,
              cachedAt: Date.now(),
            });
          }
        }
      } catch (err) {
        console.error('[AuthGuard] Session lookup error:', err);
      }
    }
  }

  const path = c.req.path;
  if (!isPublicApiRoute(path) && !c.get('user')) {
    return c.json(
      {
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required. Please sign in to access this resource.',
        },
      },
      401
    );
  }

  await next();
};

export function resolveEffectiveEntityId(c: Context<AppBindings>): string | null {
  const lockedEntityId = c.get('allowedEntityId');
  if (lockedEntityId) {
    return lockedEntityId;
  }

  const queryEntity = c.req.query('entityId');
  if (queryEntity) {
    return queryEntity === 'ALL' ? null : queryEntity;
  }

  const cookies = parseCookies(c.req.header('cookie'));
  const cookieEntity = cookies[ACTIVE_ENTITY_COOKIE];
  if (cookieEntity && cookieEntity !== 'ALL') {
    return cookieEntity;
  }

  return null;
}

export const requireAuth: MiddlewareHandler<AppBindings> = async (c, next) => {
  const user = c.get('user');
  if (!user) {
    return c.json(
      {
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required. Please sign in to access this resource.',
        },
      },
      401
    );
  }

  if (user.banned || user.status !== 'active') {
    return c.json(
      {
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'Your user account is not active. Contact your organization administrator.',
        },
      },
      403
    );
  }

  await next();
};

export function requirePermission(permissionKey: string): MiddlewareHandler<AppBindings> {
  return async (c, next) => {
    const user = c.get('user');
    const perms = c.get('permissions') || [];

    if (!user) {
      return c.json(
        {
          success: false,
          error: { code: 'UNAUTHORIZED', message: 'Authentication required.' },
        },
        401
      );
    }

    if (!hasPermission(perms, permissionKey)) {
      return c.json(
        {
          success: false,
          error: {
            code: 'FORBIDDEN',
            message: `Administrative permission '${permissionKey}' is required for this action.`,
          },
        },
        403
      );
    }

    await next();
  };
}

export const requireAdmin: MiddlewareHandler<AppBindings> = async (c, next) => {
  const user = c.get('user');
  const isAdmin = c.get('isAdmin');

  if (!user) {
    return c.json(
      {
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Authentication required.' },
      },
      401
    );
  }

  if (!isAdmin) {
    return c.json(
      {
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'This action requires Administrative role rights.',
        },
      },
      403
    );
  }

  await next();
};

export function requireModule(moduleName: EnterpriseModule): MiddlewareHandler<AppBindings> {
  return async (c, next) => {
    const user = c.get('user');
    const orgId = c.get('organizationId');

    if (c.get('isAdmin')) {
      return await next();
    }

    if (user && orgId) {
      const accessCheck = await canUserAccessModule(user.id, orgId, moduleName);
      if (!accessCheck.allowed) {
        return c.json(
          {
            success: false,
            error: {
              code: 'MODULE_ACCESS_DENIED',
              message:
                accessCheck.reason ||
                `Access to the '${moduleName}' module is restricted by your profile.`,
            },
          },
          403
        );
      }
    }

    await next();
  };
}

export function requireRoles(allowedRoles: string[]): MiddlewareHandler<AppBindings> {
  return async (c, next) => {
    const user = c.get('user');

    if (!user || (!allowedRoles.includes(user.role) && !c.get('isAdmin'))) {
      return c.json(
        {
          success: false,
          error: {
            code: 'INSUFFICIENT_PERMISSIONS',
            message: `Requires one of the following roles: ${allowedRoles.join(', ')}`,
          },
        },
        403
      );
    }

    await next();
  };
}

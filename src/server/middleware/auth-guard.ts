/**
 * ============================================================================
 * DOMAIN: Production Authentication & Enterprise IAM Authorization Middleware
 * FILE: src/server/middleware/auth-guard.ts
 * ============================================================================
 *
 * Enforces real PostgreSQL session cookies (`mkataba_session`), resolves
 * database-backed Role Profile permissions, and computes row-level Entity
 * Scoping (`user_permission_restrictions` -> Overall Holding vs. Subsidiary).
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

/**
 * Fallback permission set derived from `users.role` only when a user has not yet
 * been linked to an explicit `role_profiles` entry in `user_security_profiles`.
 */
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
  let permissions: string[] = [];
  let roleProfileId: string | null = null;
  let roleProfileName: string | null = null;

  // 1. Check user_security_profiles -> role_profiles -> role_profile_roles -> roles
  const [secProfile] = await db
    .select()
    .from(schema.userSecurityProfiles)
    .where(
      and(
        eq(schema.userSecurityProfiles.userId, userId),
        eq(schema.userSecurityProfiles.organizationId, organizationId)
      )
    )
    .limit(1);

  if (secProfile?.roleProfileId) {
    const [rp] = await db
      .select()
      .from(schema.roleProfiles)
      .where(eq(schema.roleProfiles.id, secProfile.roleProfileId))
      .limit(1);

    if (rp) {
      roleProfileId = rp.id;
      roleProfileName = rp.name;

      const linkedRoles = await db
        .select({ permissions: schema.roles.permissions })
        .from(schema.roleProfileRoles)
        .innerJoin(schema.roles, eq(schema.roleProfileRoles.roleId, schema.roles.id))
        .where(eq(schema.roleProfileRoles.roleProfileId, rp.id));

      const permSet = new Set<string>();
      for (const row of linkedRoles) {
        if (Array.isArray(row.permissions)) {
          for (const p of row.permissions) {
            if (typeof p === 'string') permSet.add(p);
          }
        }
      }
      permissions = Array.from(permSet);
    }
  }

  // 2. Also merge direct user_roles assignments
  const directRoles = await db
    .select({ permissions: schema.roles.permissions })
    .from(schema.userRoles)
    .innerJoin(schema.roles, eq(schema.userRoles.roleId, schema.roles.id))
    .where(eq(schema.userRoles.userId, userId));

  if (directRoles.length > 0) {
    const permSet = new Set<string>(permissions);
    for (const row of directRoles) {
      if (Array.isArray(row.permissions)) {
        for (const p of row.permissions) {
          if (typeof p === 'string') permSet.add(p);
        }
      }
    }
    permissions = Array.from(permSet);
  }

  if (permissions.length === 0) {
    permissions = inferDefaultPermissionsFromRole(fallbackRole);
  }

  // 3. Resolve Entity Scope Restriction (`user_permission_restrictions` where restrictedDocType = 'entity')
  let allowedEntityId: string | null = null;
  let allowedEntityName: string | null = null;

  const [entityRestriction] = await db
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
    .limit(1);

  if (
    entityRestriction?.restrictedDocValue &&
    entityRestriction.restrictedDocValue !== 'ALL'
  ) {
    allowedEntityId = entityRestriction.restrictedDocValue;
    const [entityCompany] = await db
      .select({ name: schema.companies.name })
      .from(schema.companies)
      .where(eq(schema.companies.id, allowedEntityId))
      .limit(1);
    allowedEntityName = entityCompany?.name || 'Scoped Entity';
  }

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
 * Validates the `mkataba_session` HttpOnly cookie against PostgreSQL `sessions`
 * and populates user, permissions, and Entity Scope on every request.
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
            const [org] = await db.select({ id: schema.organizations.id }).from(schema.organizations).limit(1);
            orgId = org?.id || null;
          }

          c.set('user', {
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
          } as AuthUser);

          c.set('session', {
            id: session.id,
            userId: session.userId,
            token: session.token,
            expiresAt: session.expiresAt,
            ipAddress: session.ipAddress,
            userAgent: session.userAgent,
            activeOrganizationId: orgId,
          } as AuthSession);

          c.set('organizationId', orgId);

          if (orgId) {
            const sec = await resolveUserSecurityContext(user.id, orgId, user.role);
            c.set('permissions', sec.permissions);
            c.set('isAdmin', sec.isAdmin);
            c.set('roleProfileId', sec.roleProfileId);
            c.set('roleProfileName', sec.roleProfileName);
            c.set('allowedEntityId', sec.allowedEntityId);
            c.set('allowedEntityName', sec.allowedEntityName);
          }
        }
      }
    } catch (err) {
      console.error('[AuthGuard] Session lookup error:', err);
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

/**
 * Resolves the effective Operating Entity ID for the current request:
 * - Entity-scoped users are ALWAYS locked to their assigned `allowedEntityId`.
 * - Overall / Group Holding users (`allowedEntityId === null`) see all entities
 *   by default, or can narrow their view via `?entityId=` or the active-entity cookie.
 */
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

/**
 * Authentication Guard
 */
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

/**
 * Granular Permission Guard backed by DB Role Profiles
 */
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

/**
 * Administrative Rights Guard
 */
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

/**
 * Module Profile Guard (Frappe / SAP Style)
 */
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

/**
 * Role-Based Access Guard
 */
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

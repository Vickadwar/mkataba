/**
 * ============================================================================
 * DOMAIN: Authentication & Enterprise IAM Authorization Middleware
 * FILE: src/server/middleware/auth-guard.ts
 * ============================================================================
 * 
 * Bridges Better Auth session cookies/bearer tokens AND POC user headers/cookies
 * with our SAP/Frappe-inspired Enterprise IAM engine and Supabase PostgreSQL.
 */

import type { MiddlewareHandler } from 'hono';
import type { AppBindings, AuthUser, AuthSession } from '../types';
import { auth } from '@/lib/auth';
import { canUserAccessModule } from '@/lib/enterprise-iam';
import type { EnterpriseModule } from '@/db/schema/enums';
import { db } from '@/db';
import * as schema from '@/db/schema';
import { eq } from 'drizzle-orm';

let cachedFallbackContext: {
  user: AuthUser;
  orgId: string;
  fetchedAt: number;
} | null = null;

async function resolveDefaultTenantContext(emailHint?: string | null) {
  if (
    !emailHint &&
    cachedFallbackContext &&
    Date.now() - cachedFallbackContext.fetchedAt < 300_000
  ) {
    return cachedFallbackContext;
  }

  try {
    let [org] = await db
      .select()
      .from(schema.organizations)
      .where(eq(schema.organizations.slug, 'mkataba-holdings'))
      .limit(1);

    if (!org) {
      [org] = await db.select().from(schema.organizations).limit(1);
    }

    let [dbUser] = emailHint
      ? await db
          .select()
          .from(schema.users)
          .where(eq(schema.users.email, emailHint))
          .limit(1)
      : [];

    if (!dbUser) {
      [dbUser] = await db.select().from(schema.users).limit(1);
    }

    if (org && dbUser) {
      const ctx = {
        user: {
          id: dbUser.id,
          name: dbUser.name,
          email: dbUser.email,
          role: dbUser.role || 'super_admin',
          organizationId: org.id,
          departmentId: dbUser.departmentId,
          twoFactorEnabled: dbUser.twoFactorEnabled,
          banned: dbUser.banned,
          status: dbUser.status,
        } as AuthUser,
        orgId: org.id,
        fetchedAt: Date.now(),
      };
      if (!emailHint) {
        cachedFallbackContext = ctx;
      }
      return ctx;
    }
  } catch {
    // Ignore DB lookup errors
  }

  return null;
}

/**
 * Global Session Middleware
 * Extracts the Better Auth session or active database user/tenant context.
 */
export const sessionMiddleware: MiddlewareHandler<AppBindings> = async (c, next) => {
  const path = c.req.path;
  if (
    path === '/api/health' ||
    path === '/api/docs' ||
    path === '/api/openapi.json' ||
    path.startsWith('/api/v1/') ||
    path.startsWith('/api/poc/')
  ) {
    if (cachedFallbackContext) {
      c.set('user', cachedFallbackContext.user);
      c.set('session', {
        id: 'enterprise-db-session',
        userId: cachedFallbackContext.user.id,
        expiresAt: new Date(Date.now() + 86400000),
        activeOrganizationId: cachedFallbackContext.orgId,
      } as AuthSession);
      c.set('organizationId', cachedFallbackContext.orgId);
    } else {
      c.set('user', null);
      c.set('session', null);
      c.set('organizationId', null);
      // Warm fallback context asynchronously without blocking the request
      resolveDefaultTenantContext().catch(() => {});
    }
    return await next();
  }

  try {
    const sessionData = await auth.api.getSession({
      headers: c.req.raw.headers,
    });

    if (sessionData && sessionData.user && sessionData.session) {
      c.set('user', sessionData.user as unknown as AuthUser);
      c.set('session', sessionData.session as unknown as AuthSession);
      c.set(
        'organizationId',
        (sessionData.session as any).activeOrganizationId ||
          (sessionData.user as any).organizationId ||
          null
      );
      return await next();
    }
  } catch {
    // Fallback to database tenant resolution below
  }

  const emailHeader = c.req.header('x-mkataba-user-email');
  const fallback = await resolveDefaultTenantContext(emailHeader);

  if (fallback) {
    c.set('user', fallback.user);
    c.set('session', {
      id: 'poc-db-session',
      userId: fallback.user.id,
      expiresAt: new Date(Date.now() + 86400000),
      activeOrganizationId: fallback.orgId,
    } as AuthSession);
    c.set('organizationId', fallback.orgId);
  } else {
    c.set('user', null);
    c.set('session', null);
    c.set('organizationId', null);
  }

  await next();
};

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

  if (user.banned || user.status === 'suspended') {
    return c.json(
      {
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'Your user account is suspended. Contact your organization administrator.',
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

    if (
      user?.role === 'super_admin' ||
      user?.role === 'admin' ||
      user?.role === 'group_general_counsel' ||
      user?.role === 'legal_counsel' ||
      user?.role === 'executive'
    ) {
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

    if (
      !user ||
      (!allowedRoles.includes(user.role) &&
        user.role !== 'super_admin' &&
        user.role !== 'group_general_counsel')
    ) {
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

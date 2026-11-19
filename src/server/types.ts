/**
 * ============================================================================
 * DOMAIN: Hono API Server Types & Context Definitions
 * FILE: src/server/types.ts
 * ============================================================================
 */

import type { Hono } from 'hono';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image?: string | null;
  role: string;
  status: string;
  organizationId?: string | null;
  departmentId?: string | null;
  phoneNumber?: string | null;
  jobTitle?: string | null;
  twoFactorEnabled?: boolean;
  mustResetPassword?: boolean;
  banned?: boolean;
}

export interface AuthSession {
  id: string;
  userId: string;
  token: string;
  expiresAt: Date;
  ipAddress?: string | null;
  userAgent?: string | null;
  activeOrganizationId?: string | null;
}

export interface AppVariables {
  user: AuthUser | null;
  session: AuthSession | null;
  organizationId: string | null;
  permissions: string[];
  isAdmin: boolean;
  roleProfileId: string | null;
  roleProfileName: string | null;
  /**
   * null => Overall / Group Holding (unrestricted access across all entities)
   * uuid => Strictly restricted to this operating entity (companies.id)
   */
  allowedEntityId: string | null;
  allowedEntityName: string | null;
  requestId: string;
}

export interface AppBindings {
  Variables: AppVariables;
}

/**
 * Standard typed Hono instance with Enterprise Context
 */
export type AppHono = Hono<AppBindings>;

/**
 * ============================================================================
 * DOMAIN: Hono API Server Types & Context Definitions
 * FILE: src/server/types.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * An enterprise API layer requires strictly-typed request contexts so that
 * route handlers, middleware guards, and CRUD controllers have instant, compile-time
 * access to the currently authenticated user, active tenant organization, and
 * session telemetry.
 * 
 * WHAT THIS FILE DOES EXCLUSIVELY:
 * - Defines `AppBindings`: Environment variables and contextual state for Hono.
 * - Defines `AuthUser`: The canonical user object passed down by Better Auth.
 * - Defines `AuthSession`: The active cryptographic session token context.
 * - Exports the `AppHono` type used by all domain routers across the system.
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
  requestId: string;
}

export interface AppBindings {
  Variables: AppVariables;
}

/**
 * Standard typed Hono instance with Enterprise Context
 */
export type AppHono = Hono<AppBindings>;

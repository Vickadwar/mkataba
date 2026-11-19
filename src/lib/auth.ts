/**
 * ============================================================================
 * DOMAIN: Better Auth Server Instance & Drizzle Adapter
 * FILE: src/lib/auth.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * Initializes Better Auth (Open Source) backed by Supabase PostgreSQL via Drizzle ORM.
 * Powers multi-tenant organizations, credential auth, Google/Microsoft OAuth,
 * TOTP 2FA, enterprise admin RBAC, and multi-session management.
 */

import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { db } from '@/db';
import * as schema from '@/db/schema';
import { organization, twoFactor, admin, bearer, multiSession, openAPI } from 'better-auth/plugins';

const resolvedBaseUrl =
  process.env.BETTER_AUTH_URL ||
  process.env.NEXT_PUBLIC_APP_URL ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000');

export const auth = betterAuth({
  secret: process.env.BETTER_AUTH_SECRET || 'mkataba-enterprise-clm-auth-secret-key-32-chars!',
  baseURL: resolvedBaseUrl,
  trustedOrigins: [
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    ...(process.env.NEXT_PUBLIC_APP_URL ? [process.env.NEXT_PUBLIC_APP_URL] : []),
    ...(process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : []),
    ...(process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? [`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`]
      : []),
  ],
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema: {
      user: schema.users,
      session: schema.sessions,
      account: schema.accounts,
      verification: schema.verifications,
      organization: schema.organizations,
      member: schema.organizationMembers,
      invitation: schema.organizationInvitations,
      twoFactor: schema.twoFactors,
      passkey: schema.passkeys,
      ssoProvider: schema.ssoProviders,
    },
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
      enabled: Boolean(process.env.GOOGLE_CLIENT_ID),
    },
    microsoft: {
      clientId: process.env.MICROSOFT_CLIENT_ID || '',
      clientSecret: process.env.MICROSOFT_CLIENT_SECRET || '',
      enabled: Boolean(process.env.MICROSOFT_CLIENT_ID),
    },
  },
  plugins: [
    organization({
      allowUserToCreateOrganization: true,
    }),
    twoFactor({
      issuer: 'Mkataba CLM',
    }),
    admin(),
    bearer(),
    multiSession(),
    openAPI(),
  ],
});

export type Auth = typeof auth;

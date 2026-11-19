/**
 * ============================================================================
 * DOMAIN: Better Auth React Client SDK
 * FILE: src/lib/auth-client.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * Provides client-side hooks and methods (`signIn`, `signUp`, `signOut`, `useSession`,
 * `organization`, `twoFactor`, `admin`) for Next.js interactive UI components.
 */

import { createAuthClient } from 'better-auth/react';
import { organizationClient, twoFactorClient, adminClient, multiSessionClient } from 'better-auth/client/plugins';

export const authClient = createAuthClient({
  baseURL:
    typeof window !== 'undefined'
      ? window.location.origin
      : process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
  plugins: [
    organizationClient(),
    twoFactorClient(),
    adminClient(),
    multiSessionClient(),
  ],
});

export const {
  signIn,
  signUp,
  signOut,
  useSession,
  organization,
  twoFactor,
  admin,
} = authClient;

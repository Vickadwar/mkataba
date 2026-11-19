/**
 * ============================================================================
 * ROUTE: Better Auth Catch-All API Handler
 * FILE: src/app/api/auth/[...all]/route.ts
 * ============================================================================
 * 
 * Handles all Better Auth endpoints:
 * - /api/auth/sign-in/email
 * - /api/auth/sign-up/email
 * - /api/auth/sign-out
 * - /api/auth/session
 * - /api/auth/organization/*
 * - /api/auth/two-factor/*
 * - /api/auth/passkey/*
 * - /api/auth/sso/*
 */

import { auth } from '@/lib/auth';
import { toNextJsHandler } from 'better-auth/next-js';

export const { GET, POST } = toNextJsHandler(auth);

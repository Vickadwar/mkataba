/**
 * ============================================================================
 * NEXT.JS APP ROUTER GATEWAY: Catch-all Route for Hono API
 * FILE: src/app/api/[[...route]]/route.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * Next.js 15 uses filesystem-based App Router conventions. By using an optional
 * catch-all route `[[...route]]`, Next.js intercepts any HTTP request targeting
 * `/api/*` (except for more specific folders like `/api/auth/[...all]`) and
 * delegates execution directly to the Hono master application via `handle(app)`.
 * 
 * WHAT THIS FILE DOES EXCLUSIVELY:
 * - Exports standard HTTP handlers (GET, POST, PUT, PATCH, DELETE, OPTIONS)
 *   connected to the Hono API gateway in `src/server/index.ts`.
 * - Enables running our high-throughput API layer inside the Next.js process
 *   with zero additional servers or complex infrastructure required.
 */

import { handle } from 'hono/vercel';
import { app } from '@/server';

export const GET = handle(app);
export const POST = handle(app);
export const PUT = handle(app);
export const PATCH = handle(app);
export const DELETE = handle(app);
export const OPTIONS = handle(app);

/**
 * ============================================================================
 * CLIENT SDK: End-to-End Type-Safe Hono RPC Client
 * FILE: src/lib/api-client.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * Eliminates manual `fetch('/api/...')` URL typing and untyped `any` casts.
 * By importing `AppType` from the Hono server gateway, Hono's RPC client (`hc`)
 * generates full TypeScript auto-completion, parameter validation, and response
 * type safety directly inside our Next.js React frontend.
 * 
 * WHAT THIS FILE DOES EXCLUSIVELY:
 * - Exports the configured `api` client singleton.
 * 
 * USAGE EXAMPLE (In any React Client Component or Server Component):
 * ```typescript
 * import { api } from '@/lib/api-client';
 * 
 * // Fully type-safe GET request:
 * const res = await api.agreements.$get({ query: { page: '1', limit: '10' } });
 * const { data, pagination } = await res.json();
 * ```
 */

import { hc } from 'hono/client';
import type { AppType } from '@/server';

const baseUrl =
  typeof window !== 'undefined'
    ? window.location.origin
    : process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

export const api = hc<AppType>(baseUrl);

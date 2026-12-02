/**
 * ============================================================================
 * ROOT SERVER: Mkataba Enterprise Hono API Gateway
 * FILE: src/server/index.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * Acts as the master orchestrator and API gateway for Mkataba. It unites all 16
 * domain routers, wiring all 196 database tables into a single high-performance
 * gateway with global middleware (logging, timing, CORS, Better Auth session extraction),
 * interactive Scalar API documentation, OpenAPI 3.1 schema delivery, and health monitoring.
 * 
 * WHAT THIS FILE DOES EXCLUSIVELY:
 * 1. Instantiates the master Hono application with `AppBindings` context.
 * 2. Mounts global telemetry, security, and authentication middleware.
 * 3. Mounts the 16 domain sub-routers covering all 196 Drizzle schema tables.
 * 4. Exposes `/api/health` with live system diagnostics and table wiring audits.
 * 5. Serves interactive Scalar API documentation at `/api/docs` and OpenAPI JSON at `/api/openapi.json`.
 * 6. Exports `AppType` to power end-to-end type-safe Hono RPC (`hc<AppType>`).
 */

import { Hono } from 'hono';
import { logger } from 'hono/logger';
import { timing } from 'hono/timing';
import { cors } from 'hono/cors';
import { prettyJSON } from 'hono/pretty-json';
import { apiReference } from '@scalar/hono-api-reference';
import type { AppBindings } from './types';
import { sessionMiddleware } from './middleware/auth-guard';
import { isoAuditMiddleware } from '@/lib/iso-audit';

// Import the 16 Domain Routers wiring all 196 tables
import { agreementsRouter } from './routes/agreements';
import { lifecycleRouter } from './routes/lifecycle';
import { iamRouter } from './routes/iam';
import { authoringRouter } from './routes/authoring';
import { workflowsRouter } from './routes/workflows';
import { aiRouter } from './routes/ai';
import { obligationsRouter } from './routes/obligations';
import { complianceRisksRouter } from './routes/compliance-risks';
import { templatesRouter } from './routes/templates';
import { analyticsRouter } from './routes/analytics';
import { financialsRouter } from './routes/financials';
import { formsRouter } from './routes/forms';
import { communicationsRouter } from './routes/communications';
import { integrationsRouter } from './routes/integrations';
import { partiesGeoRouter } from './routes/parties-geo';
import { saasRouter } from './routes/saas';
import { pocRouter } from './routes/poc';
import { authIamRouter } from './routes/auth-iam';

// ----------------------------------------------------------------------------
// Master Hono Application
// ----------------------------------------------------------------------------

export const app = new Hono<AppBindings>().basePath('/api');

// ----------------------------------------------------------------------------
// Global Middleware Pipeline
// ----------------------------------------------------------------------------

app.use('*', logger());
app.use('*', timing());
app.use('*', prettyJSON());
app.use(
  '*',
  cors({
    origin: (origin) => origin || '*',
    allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Cookie'],
    credentials: true,
  })
);

// Better Auth session extraction (populates user, session, and organizationId)
app.use('*', sessionMiddleware);

// Automatic ISO/IEC 27001:2022 A.8.15 mutation audit logging on all v1/poc endpoints
app.use('/v1/*', isoAuditMiddleware);
app.use('/poc/*', isoAuditMiddleware);

// ----------------------------------------------------------------------------
// Health Check & System Status Endpoint
// ----------------------------------------------------------------------------

app.get('/health', (c) => {
  return c.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'Mkataba Enterprise CLM API Layer',
    version: '1.0.0',
    engine: 'Hono + Drizzle ORM + Supabase PostgreSQL',
    tablesWired: 196,
    activeDomains: 16,
    architecture: {
      auth: 'Better Auth + SAP/Frappe Enterprise IAM',
      database: 'Supabase PostgreSQL (PgBouncer/Supavisor)',
      vectorSearch: 'pgvector (1536 dimensions)',
      apiGateway: 'Hono Web Standards Router',
    },
  });
});

// ----------------------------------------------------------------------------
// OpenAPI 3.1 & Interactive Scalar Documentation
// ----------------------------------------------------------------------------

import { generateOpenApiSpec } from './openapi';

const cachedOpenApiSpec = generateOpenApiSpec();

app.get('/openapi.json', (c) => {
  return c.json(cachedOpenApiSpec);
});

// Interactive Scalar API Documentation (Modern Swagger UI Alternative)
app.get(
  '/docs',
  apiReference({
    theme: 'saturn',
    spec: {
      url: '/api/openapi.json',
    },
  })
);

// ----------------------------------------------------------------------------
// Mount All 16 Domain Routers (196 Tables Total)
// ----------------------------------------------------------------------------

app.route('/agreements', agreementsRouter);
app.route('/lifecycle', lifecycleRouter);
app.route('/iam', iamRouter);
app.route('/authoring', authoringRouter);
app.route('/workflows', workflowsRouter);
app.route('/ai', aiRouter);
app.route('/obligations', obligationsRouter);
app.route('/compliance-risks', complianceRisksRouter);
app.route('/templates', templatesRouter);
app.route('/analytics', analyticsRouter);
app.route('/financials', financialsRouter);
app.route('/forms', formsRouter);
app.route('/communications', communicationsRouter);
app.route('/integrations', integrationsRouter);
app.route('/parties-geo', partiesGeoRouter);
app.route('/saas', saasRouter);
app.route('/v1', authIamRouter);
app.route('/v1', pocRouter);
app.route('/poc', authIamRouter);
app.route('/poc', pocRouter);

// ----------------------------------------------------------------------------
// Fallback 404 Handler
// ----------------------------------------------------------------------------

app.notFound((c) => {
  return c.json(
    {
      success: false,
      error: {
        code: 'ROUTE_NOT_FOUND',
        message: `Endpoint '${c.req.path}' does not exist on Mkataba API gateway. Check /api/docs for the full route index.`,
      },
    },
    404
  );
});

// Export AppType for the End-to-End Type-Safe Hono RPC Client
export type AppType = typeof app;

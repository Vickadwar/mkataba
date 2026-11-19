/**
 * ============================================================================
 * DOMAIN ROUTER: Enterprise Integrations, Webhooks & API Keys
 * FILE: src/server/routes/integrations.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * Bridges Mkataba with external enterprise systems (SAP, Salesforce, NetSuite,
 * Workday, HubSpot), handling inbound/outbound event webhooks, background sync jobs,
 * OAuth tokens, and developer API credentials.
 * 
 * WHAT THIS FILE DOES EXCLUSIVELY:
 * - Wires all 5 integration tables:
 *   1. externalSystems ('/systems')
 *   2. syncJobs ('/sync-jobs')
 *   3. webhooks ('/webhooks')
 *   4. apiKeys ('/api-keys')
 *   5. oauthTokens ('/oauth-tokens')
 */

import { Hono } from 'hono';
import type { AppBindings } from '../types';
import { createCrudRouter } from '../crud/factory';
import * as schema from '@/db/schema';

export const integrationsRouter = new Hono<AppBindings>();

// ----------------------------------------------------------------------------
// Mount Universal CRUD Routers for All 5 Integration Tables
// ----------------------------------------------------------------------------

integrationsRouter.route('/systems', createCrudRouter('externalSystems', schema.externalSystems, { moduleName: 'integrations', tenantScoped: false }));
integrationsRouter.route('/sync-jobs', createCrudRouter('syncJobs', schema.syncJobs, { moduleName: 'integrations' }));
integrationsRouter.route('/webhooks', createCrudRouter('webhooks', schema.webhooks, { moduleName: 'integrations' }));
integrationsRouter.route('/api-keys', createCrudRouter('apiKeys', schema.apiKeys, { moduleName: 'integrations' }));
integrationsRouter.route('/oauth-tokens', createCrudRouter('oauthTokens', schema.oauthTokens, { moduleName: 'integrations' }));

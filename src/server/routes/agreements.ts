/**
 * ============================================================================
 * DOMAIN ROUTER: Agreements & Contract Header Management
 * FILE: src/server/routes/agreements.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * Agreements represent the core contractual entities in Mkataba. Every commercial
 * transaction, NDA, Master Services Agreement (MSA), Statement of Work (SOW),
 * or Data Processing Agreement (DPA) anchors to this domain.
 * 
 * WHAT THIS FILE DOES EXCLUSIVELY:
 * - Wires 10 primary contract repository tables to REST endpoints:
 *   1. agreements ('/agreements')
 *   2. contractTypes ('/contract-types')
 *   3. contractStatuses ('/contract-statuses')
 *   4. contractVersions ('/contract-versions')
 *   5. contractDocuments ('/contract-documents')
 *   6. contractMetadata ('/contract-metadata')
 *   7. contractRelationships ('/contract-relationships')
 *   8. contractParties ('/contract-parties')
 *   9. contractTerms ('/contract-terms')
 *   10. contractIntakes ('/contract-intakes')
 * - Adds nested child sub-resource endpoints (versions, documents, parties, terms, metadata).
 * - Adds specialized business endpoints for hierarchy traversal and version freezing.
 */

import { Hono } from 'hono';
import type { AppBindings } from '../types';
import { createCrudRouter } from '../crud/factory';
import * as schema from '@/db/schema';
import { db } from '@/db';
import { eq, or } from 'drizzle-orm';

export const agreementsRouter = new Hono<AppBindings>();

// ----------------------------------------------------------------------------
// Mount Universal CRUD Routers for All 10 Agreements Tables
// ----------------------------------------------------------------------------

agreementsRouter.route(
  '/agreements',
  createCrudRouter('agreements', schema.agreements, {
    moduleName: 'agreements',
    withRelations: {
      versions: true,
      documents: true,
      parties: true,
      terms: true,
      metadata: true,
    },
  })
);

agreementsRouter.route('/contract-types', createCrudRouter('contractTypes', schema.contractTypes, { moduleName: 'agreements', tenantScoped: false }));
agreementsRouter.route('/contract-statuses', createCrudRouter('contractStatuses', schema.contractStatuses, { moduleName: 'agreements', tenantScoped: false }));
agreementsRouter.route('/contract-versions', createCrudRouter('contractVersions', schema.contractVersions, { moduleName: 'agreements', tenantScoped: false }));
agreementsRouter.route('/contract-documents', createCrudRouter('contractDocuments', schema.contractDocuments, { moduleName: 'agreements', tenantScoped: false }));
agreementsRouter.route('/contract-metadata', createCrudRouter('contractMetadata', schema.contractMetadata, { moduleName: 'agreements', tenantScoped: false }));
agreementsRouter.route('/contract-relationships', createCrudRouter('contractRelationships', schema.contractRelationships, { moduleName: 'agreements', tenantScoped: false }));
agreementsRouter.route('/contract-parties', createCrudRouter('contractParties', schema.contractParties, { moduleName: 'agreements', tenantScoped: false }));
agreementsRouter.route('/contract-terms', createCrudRouter('contractTerms', schema.contractTerms, { moduleName: 'agreements', tenantScoped: false }));
agreementsRouter.route('/contract-intakes', createCrudRouter('contractIntakes', schema.contractIntakes, { moduleName: 'agreements' }));

// ----------------------------------------------------------------------------
// Child Sub-Resource (Nested Child Table) Endpoints
// ----------------------------------------------------------------------------

/**
 * GET /agreements/agreements/:id/versions
 * Returns all semantic versions belonging to an agreement.
 */
agreementsRouter.get('/agreements/:id/versions', async (c) => {
  const agreementId = c.req.param('id');
  const versions = await db
    .select()
    .from(schema.contractVersions)
    .where(eq(schema.contractVersions.agreementId, agreementId));

  return c.json({ success: true, agreementId, data: versions });
});

/**
 * GET /agreements/agreements/:id/documents
 * Returns all physical document artifacts uploaded for this agreement.
 */
agreementsRouter.get('/agreements/:id/documents', async (c) => {
  const agreementId = c.req.param('id');
  const docs = await db
    .select()
    .from(schema.contractDocuments)
    .where(eq(schema.contractDocuments.agreementId, agreementId));

  return c.json({ success: true, agreementId, data: docs });
});

/**
 * GET /agreements/agreements/:id/parties
 * Returns all bound counterparty companies and signatories.
 */
agreementsRouter.get('/agreements/agreements/:id/parties', async (c) => {
  const agreementId = c.req.param('id');
  const parties = await db
    .select()
    .from(schema.contractParties)
    .where(eq(schema.contractParties.agreementId, agreementId));

  return c.json({ success: true, agreementId, data: parties });
});

/**
 * GET /agreements/agreements/:id/terms
 * Returns structured commercial and legal terms for this agreement.
 */
agreementsRouter.get('/agreements/agreements/:id/terms', async (c) => {
  const agreementId = c.req.param('id');
  const terms = await db
    .select()
    .from(schema.contractTerms)
    .where(eq(schema.contractTerms.agreementId, agreementId));

  return c.json({ success: true, agreementId, data: terms });
});

/**
 * GET /agreements/agreements/:id/metadata
 * Returns custom key-value metadata tags for this agreement.
 */
agreementsRouter.get('/agreements/agreements/:id/metadata', async (c) => {
  const agreementId = c.req.param('id');
  const meta = await db
    .select()
    .from(schema.contractMetadata)
    .where(eq(schema.contractMetadata.agreementId, agreementId));

  return c.json({ success: true, agreementId, data: meta });
});

// ----------------------------------------------------------------------------
// Specialized Business Logic Endpoints
// ----------------------------------------------------------------------------

/**
 * GET /agreements/agreements/:id/hierarchy
 * Traverses parent agreements, child subcontracts, and related variations.
 */
agreementsRouter.get('/agreements/:id/hierarchy', async (c) => {
  const agreementId = c.req.param('id');

  const relationships = await db
    .select()
    .from(schema.contractRelationships)
    .where(
      or(
        eq(schema.contractRelationships.agreementId, agreementId),
        eq(schema.contractRelationships.relatedAgreementId, agreementId)
      )
    );

  return c.json({
    success: true,
    agreementId,
    relationships,
  });
});

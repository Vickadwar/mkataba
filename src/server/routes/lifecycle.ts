/**
 * ============================================================================
 * DOMAIN ROUTER: Contract Lifecycle Stages (1 to 10)
 * FILE: src/server/routes/lifecycle.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * Wires the 29 enterprise tables governing the complete 10-Stage Contract Lifecycle:
 * Ingestion, Word 365 Sync, Collaborative Presence, Guest Negotiation, Diff Runs,
 * Quorum Approvals, Digital Witnessing, SLA Incidents, Deliverable Acceptances,
 * Amendments, Price Indexations, Renewals, Terminations, Sanctions Screenings,
 * COI Insurance, Vendor Scorecards, Financial Leakage, Legal Holds, and Retention.
 * 
 * WHAT THIS FILE DOES EXCLUSIVELY:
 * - Mounts CRUD and business endpoints for all 29 lifecycle tables.
 * - Adds child sub-resource endpoints for amendment clause actions.
 */

import { Hono } from 'hono';
import type { AppBindings } from '../types';
import { createCrudRouter } from '../crud/factory';
import * as schema from '@/db/schema';
import { db } from '@/db';
import { eq } from 'drizzle-orm';

export const lifecycleRouter = new Hono<AppBindings>();

// ----------------------------------------------------------------------------
// Mount Universal CRUD Routers for All 29 Lifecycle Tables
// ----------------------------------------------------------------------------

// Stage 1: Ingestion
lifecycleRouter.route('/ingestion-sources', createCrudRouter('contractIngestionSources', schema.contractIngestionSources, { moduleName: 'agreements' }));
lifecycleRouter.route('/ingestion-batch-jobs', createCrudRouter('ingestionBatchJobs', schema.ingestionBatchJobs, { moduleName: 'agreements' }));

// Stage 2 & 3: Collaborative Sessions, Word Add-in & Negotiation
lifecycleRouter.route('/collaborative-sessions', createCrudRouter('draftCollaborativeSessions', schema.draftCollaborativeSessions, { moduleName: 'negotiation' }));
lifecycleRouter.route('/word-sync-sessions', createCrudRouter('wordAddinSyncSessions', schema.wordAddinSyncSessions, { moduleName: 'negotiation' }));
lifecycleRouter.route('/guest-access-tokens', createCrudRouter('counterpartyGuestAccessTokens', schema.counterpartyGuestAccessTokens, { moduleName: 'negotiation' }));
lifecycleRouter.route('/diff-runs', createCrudRouter('contractDiffRuns', schema.contractDiffRuns, { moduleName: 'negotiation' }));
lifecycleRouter.route('/conditional-rules', createCrudRouter('templateConditionalRules', schema.templateConditionalRules, { moduleName: 'authoring' }));
lifecycleRouter.route('/contract-packages', createCrudRouter('contractPackages', schema.contractPackages, { moduleName: 'agreements' }));
lifecycleRouter.route('/clause-dependencies', createCrudRouter('clauseDependencies', schema.clauseDependencies, { moduleName: 'authoring' }));

// Stage 4: Governance & Approval Quorums
lifecycleRouter.route('/approval-quorums', createCrudRouter('approvalQuorums', schema.approvalQuorums, { moduleName: 'workflows' }));
lifecycleRouter.route('/approval-escalation-rules', createCrudRouter('approvalEscalationRules', schema.approvalEscalationRules, { moduleName: 'workflows' }));
lifecycleRouter.route('/approval-bypass-rules', createCrudRouter('approvalBypassRules', schema.approvalBypassRules, { moduleName: 'workflows' }));

// Stage 5: E-Sign Fields, 2FA Signer Verification & Witnesses
lifecycleRouter.route('/esign-fields', createCrudRouter('esignFields', schema.esignFields, { moduleName: 'execution' }));
lifecycleRouter.route('/signer-verifications', createCrudRouter('signerVerificationFactors', schema.signerVerificationFactors, { moduleName: 'execution' }));
lifecycleRouter.route('/signature-witnesses', createCrudRouter('signatureWitnesses', schema.signatureWitnesses, { moduleName: 'execution' }));

// Stage 6: SLA Incidents & Deliverable Acceptances
lifecycleRouter.route('/sla-incidents', createCrudRouter('slaIncidents', schema.slaIncidents, { moduleName: 'obligations' }));
lifecycleRouter.route('/deliverable-acceptances', createCrudRouter('deliverableAcceptances', schema.deliverableAcceptances, { moduleName: 'obligations' }));

// Stage 7: Amendments, Clause Actions & Price Indexation
lifecycleRouter.route(
  '/amendments',
  createCrudRouter('contractAmendments', schema.contractAmendments, {
    moduleName: 'agreements',
    withRelations: {
      clauseActions: true,
    },
  })
);
lifecycleRouter.route('/amendment-clause-actions', createCrudRouter('amendmentClauseActions', schema.amendmentClauseActions, { moduleName: 'agreements', tenantScoped: false }));
lifecycleRouter.route('/price-indexations', createCrudRouter('priceIndexations', schema.priceIndexations, { moduleName: 'agreements' }));

// Stage 8: Renewal Decisions & Termination Protocols
lifecycleRouter.route('/renewal-decisions', createCrudRouter('renewalDecisionRecords', schema.renewalDecisionRecords, { moduleName: 'obligations' }));
lifecycleRouter.route('/termination-protocols', createCrudRouter('terminationProtocols', schema.terminationProtocols, { moduleName: 'agreements' }));

// Stage 9: Compliance Screenings, Statutory Checklists & Certificates of Insurance
lifecycleRouter.route('/compliance-screenings', createCrudRouter('complianceScreenings', schema.complianceScreenings, { moduleName: 'compliance_risk' }));
lifecycleRouter.route('/statutory-checklists', createCrudRouter('complianceStatutoryChecklists', schema.complianceStatutoryChecklists, { moduleName: 'compliance_risk' }));
lifecycleRouter.route('/insurance-certificates', createCrudRouter('contractCertificatesOfInsurance', schema.contractCertificatesOfInsurance, { moduleName: 'compliance_risk' }));

// Stage 10: Vendor Scorecards, Financial Leakage, Legal Holds & Retention
lifecycleRouter.route('/vendor-scorecards', createCrudRouter('vendorPerformanceScorecards', schema.vendorPerformanceScorecards, { moduleName: 'analytics' }));
lifecycleRouter.route('/financial-leakage', createCrudRouter('contractFinancialLeakage', schema.contractFinancialLeakage, { moduleName: 'analytics' }));
lifecycleRouter.route('/legal-holds', createCrudRouter('legalHolds', schema.legalHolds, { moduleName: 'settings_admin' }));
lifecycleRouter.route('/retention-policies', createCrudRouter('retentionPolicies', schema.retentionPolicies, { moduleName: 'settings_admin' }));

// ----------------------------------------------------------------------------
// Child Sub-Resource Endpoints (Amendment Clause Actions)
// ----------------------------------------------------------------------------

/**
 * GET /lifecycle/amendments/:id/actions
 * Returns all granular clause operations (Added, Replaced, Revoked, Restated) executed by this amendment.
 */
lifecycleRouter.get('/amendments/:id/actions', async (c) => {
  const amendmentId = c.req.param('id');
  const actions = await db
    .select()
    .from(schema.amendmentClauseActions)
    .where(eq(schema.amendmentClauseActions.amendmentId, amendmentId));

  return c.json({ success: true, amendmentId, data: actions });
});

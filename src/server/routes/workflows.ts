/**
 * ============================================================================
 * DOMAIN ROUTER: Approval Workflows, Tasks & E-Signature Envelopes
 * FILE: src/server/routes/workflows.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * Enterprise contracts must pass through multi-tier approvals (Finance, Legal,
 * Procurement) before dispatching digital signature envelopes to counterparties.
 * 
 * WHAT THIS FILE DOES EXCLUSIVELY:
 * - Wires all 11 workflow, governance, and e-sign tables:
 *   1. workflows ('/workflows')
 *   2. workflowSteps ('/workflow-steps')
 *   3. workflowInstances ('/workflow-instances')
 *   4. approvals ('/approvals')
 *   5. approvalRules ('/approval-rules')
 *   6. approvalConditions ('/approval-conditions')
 *   7. tasks ('/tasks')
 *   8. taskAssignments ('/task-assignments')
 *   9. signatures ('/signatures')
 *   10. esignEnvelopes ('/esign-envelopes')
 *   11. signers ('/signers')
 * - Adds child sub-resource endpoints for workflow steps and e-sign participants.
 */

import { Hono } from 'hono';
import type { AppBindings } from '../types';
import { createCrudRouter } from '../crud/factory';
import * as schema from '@/db/schema';
import { db } from '@/db';
import { eq, asc } from 'drizzle-orm';

export const workflowsRouter = new Hono<AppBindings>();

// ----------------------------------------------------------------------------
// Mount Universal CRUD Routers for All 11 Workflow Tables
// ----------------------------------------------------------------------------

workflowsRouter.route(
  '/workflows',
  createCrudRouter('workflows', schema.workflows, {
    moduleName: 'workflows',
    withRelations: {
      steps: true,
      rules: true,
    },
  })
);

workflowsRouter.route('/workflow-steps', createCrudRouter('workflowSteps', schema.workflowSteps, { moduleName: 'workflows', tenantScoped: false }));
workflowsRouter.route('/workflow-instances', createCrudRouter('workflowInstances', schema.workflowInstances, { moduleName: 'workflows' }));
workflowsRouter.route('/approvals', createCrudRouter('approvals', schema.approvals, { moduleName: 'workflows', tenantScoped: false }));
workflowsRouter.route('/approval-rules', createCrudRouter('approvalRules', schema.approvalRules, { moduleName: 'workflows' }));
workflowsRouter.route('/approval-conditions', createCrudRouter('approvalConditions', schema.approvalConditions, { moduleName: 'workflows', tenantScoped: false }));
workflowsRouter.route('/tasks', createCrudRouter('tasks', schema.tasks, { moduleName: 'workflows' }));
workflowsRouter.route('/task-assignments', createCrudRouter('taskAssignments', schema.taskAssignments, { moduleName: 'workflows', tenantScoped: false }));
workflowsRouter.route('/signatures', createCrudRouter('signatures', schema.signatures, { moduleName: 'execution', tenantScoped: false }));

workflowsRouter.route(
  '/esign-envelopes',
  createCrudRouter('esignEnvelopes', schema.esignEnvelopes, {
    moduleName: 'execution',
    withRelations: {
      signers: true,
      signatures: true,
    },
  })
);

workflowsRouter.route('/signers', createCrudRouter('signers', schema.signers, { moduleName: 'execution', tenantScoped: false }));

// ----------------------------------------------------------------------------
// Child Sub-Resource Endpoints (Workflow & Envelope Child Tables)
// ----------------------------------------------------------------------------

/**
 * GET /workflows/workflows/:id/steps
 * Returns sequential steps configured for an approval workflow.
 */
workflowsRouter.get('/workflows/:id/steps', async (c) => {
  const workflowId = c.req.param('id');
  const steps = await db
    .select()
    .from(schema.workflowSteps)
    .where(eq(schema.workflowSteps.workflowId, workflowId))
    .orderBy(asc(schema.workflowSteps.order));

  return c.json({ success: true, workflowId, data: steps });
});

/**
 * GET /workflows/esign-envelopes/:id/signers
 * Returns all designated signers and their signing statuses for an envelope.
 */
workflowsRouter.get('/esign-envelopes/:id/signers', async (c) => {
  const envelopeId = c.req.param('id');
  const signersList = await db
    .select()
    .from(schema.signers)
    .where(eq(schema.signers.envelopeId, envelopeId))
    .orderBy(asc(schema.signers.order));

  return c.json({ success: true, envelopeId, data: signersList });
});

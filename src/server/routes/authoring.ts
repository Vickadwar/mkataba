/**
 * ============================================================================
 * DOMAIN ROUTER: Smart Authoring & Negotiation
 * FILE: src/server/routes/authoring.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * Wires collaborative draft editing, tracked redline diffs, threaded clause
 * commentary, formal change request review gates, and negotiation issue matrix tracking.
 * 
 * WHAT THIS FILE DOES EXCLUSIVELY:
 * - Wires all 8 authoring and negotiation tables:
 *   1. drafts ('/drafts')
 *   2. draftSections ('/draft-sections')
 *   3. revisions ('/revisions')
 *   4. redlines ('/redlines')
 *   5. comments ('/comments')
 *   6. changeRequests ('/change-requests')
 *   7. negotiationSessions ('/negotiation-sessions')
 *   8. negotiationPositions ('/negotiation-positions')
 * - Adds child sub-resource endpoints for sections, redlines, comments, and revisions.
 */

import { Hono } from 'hono';
import type { AppBindings } from '../types';
import { createCrudRouter } from '../crud/factory';
import * as schema from '@/db/schema';
import { db } from '@/db';
import { eq, asc, and, isNull } from 'drizzle-orm';

export const authoringRouter = new Hono<AppBindings>();

// ----------------------------------------------------------------------------
// Mount Universal CRUD Routers for All 8 Authoring Tables
// ----------------------------------------------------------------------------

authoringRouter.route(
  '/drafts',
  createCrudRouter('drafts', schema.drafts, {
    moduleName: 'authoring',
    withRelations: {
      sections: true,
      revisions: true,
      redlines: true,
      comments: true,
      changeRequests: true,
    },
  })
);

authoringRouter.route('/draft-sections', createCrudRouter('draftSections', schema.draftSections, { moduleName: 'authoring', tenantScoped: false }));
authoringRouter.route('/revisions', createCrudRouter('revisions', schema.revisions, { moduleName: 'authoring', tenantScoped: false }));
authoringRouter.route('/redlines', createCrudRouter('redlines', schema.redlines, { moduleName: 'negotiation', tenantScoped: false }));
authoringRouter.route('/comments', createCrudRouter('comments', schema.comments, { moduleName: 'negotiation', tenantScoped: false }));
authoringRouter.route('/change-requests', createCrudRouter('changeRequests', schema.changeRequests, { moduleName: 'negotiation', tenantScoped: false }));
authoringRouter.route('/negotiation-sessions', createCrudRouter('negotiationSessions', schema.negotiationSessions, { moduleName: 'negotiation' }));
authoringRouter.route('/negotiation-positions', createCrudRouter('negotiationPositions', schema.negotiationPositions, { moduleName: 'negotiation', tenantScoped: false }));

// ----------------------------------------------------------------------------
// Child Sub-Resource Endpoints (Draft Child Tables)
// ----------------------------------------------------------------------------

/**
 * GET /authoring/drafts/:id/sections
 * Returns granular modular sections of the working draft.
 */
authoringRouter.get('/drafts/:id/sections', async (c) => {
  const draftId = c.req.param('id');
  const sections = await db
    .select()
    .from(schema.draftSections)
    .where(eq(schema.draftSections.draftId, draftId))
    .orderBy(asc(schema.draftSections.order));

  return c.json({ success: true, draftId, data: sections });
});

/**
 * GET /authoring/revisions/:id/redlines
 * Returns all tracked insertions, deletions, and formatting diffs on this revision.
 */
authoringRouter.get('/revisions/:id/redlines', async (c) => {
  const revisionId = c.req.param('id');
  const redlines = await db
    .select()
    .from(schema.redlines)
    .where(eq(schema.redlines.revisionId, revisionId));

  return c.json({ success: true, revisionId, data: redlines });
});

/**
 * GET /authoring/drafts/:id/comments
 * Returns inline margin comments and legal debate threads for a draft.
 */
authoringRouter.get('/drafts/:id/comments', async (c) => {
  const draftId = c.req.param('id');
  const comments = await db
    .select()
    .from(schema.comments)
    .where(
      and(
        eq(schema.comments.entityType, 'draft'),
        eq(schema.comments.entityId, draftId),
        isNull(schema.comments.deletedAt)
      )
    );

  return c.json({ success: true, draftId, data: comments });
});

/**
 * GET /authoring/drafts/:id/revisions
 * Returns timestamped micro-revisions of this draft.
 */
authoringRouter.get('/drafts/:id/revisions', async (c) => {
  const draftId = c.req.param('id');
  const revisions = await db
    .select()
    .from(schema.revisions)
    .where(eq(schema.revisions.draftId, draftId))
    .orderBy(asc(schema.revisions.versionNumber));

  return c.json({ success: true, draftId, data: revisions });
});


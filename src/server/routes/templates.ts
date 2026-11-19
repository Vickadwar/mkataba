/**
 * ============================================================================
 * DOMAIN ROUTER: Clause Libraries, Templates & Playbooks
 * FILE: src/server/routes/templates.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * Establishes the standard contract creation backbone: pre-approved standard
 * clauses, tiered fallback ladders, dynamic template assembly tokens, and
 * corporate negotiation playbooks.
 * 
 * WHAT THIS FILE DOES EXCLUSIVELY:
 * - Wires all 10 clause and template tables:
 *   1. clauseCategories ('/clause-categories')
 *   2. clauses ('/clauses')
 *   3. clauseVersions ('/clause-versions')
 *   4. clauseVariants ('/clause-variants')
 *   5. fallbackClauses ('/fallback-clauses')
 *   6. templates ('/templates')
 *   7. templateVersions ('/template-versions')
 *   8. templateFields ('/template-fields')
 *   9. playbooks ('/playbooks')
 *   10. playbookRules ('/playbook-rules')
 * - Adds nested child sub-resource endpoints for template versions, fields, clause variants, and fallbacks.
 */

import { Hono } from 'hono';
import type { AppBindings } from '../types';
import { createCrudRouter } from '../crud/factory';
import * as schema from '@/db/schema';
import { db } from '@/db';
import { eq } from 'drizzle-orm';

export const templatesRouter = new Hono<AppBindings>();

// ----------------------------------------------------------------------------
// Mount Universal CRUD Routers for All 10 Template Tables
// ----------------------------------------------------------------------------

templatesRouter.route('/clause-categories', createCrudRouter('clauseCategories', schema.clauseCategories, { moduleName: 'authoring' }));

templatesRouter.route(
  '/clauses',
  createCrudRouter('clauses', schema.clauses, {
    moduleName: 'authoring',
    withRelations: {
      versions: true,
      variants: true,
      fallbacks: true,
    },
  })
);

templatesRouter.route('/clause-versions', createCrudRouter('clauseVersions', schema.clauseVersions, { moduleName: 'authoring', tenantScoped: false }));
templatesRouter.route('/clause-variants', createCrudRouter('clauseVariants', schema.clauseVariants, { moduleName: 'authoring', tenantScoped: false }));
templatesRouter.route('/fallback-clauses', createCrudRouter('fallbackClauses', schema.fallbackClauses, { moduleName: 'authoring', tenantScoped: false }));

templatesRouter.route(
  '/templates',
  createCrudRouter('templates', schema.templates, {
    moduleName: 'authoring',
    withRelations: {
      versions: true,
      fields: true,
    },
  })
);

templatesRouter.route('/template-versions', createCrudRouter('templateVersions', schema.templateVersions, { moduleName: 'authoring', tenantScoped: false }));
templatesRouter.route('/template-fields', createCrudRouter('templateFields', schema.templateFields, { moduleName: 'authoring', tenantScoped: false }));
templatesRouter.route('/playbooks', createCrudRouter('playbooks', schema.playbooks, { moduleName: 'authoring' }));
templatesRouter.route('/playbook-rules', createCrudRouter('playbookRules', schema.playbookRules, { moduleName: 'authoring', tenantScoped: false }));

// ----------------------------------------------------------------------------
// Child Sub-Resource Endpoints (Template & Clause Child Tables)
// ----------------------------------------------------------------------------

/**
 * GET /templates/templates/:id/versions
 * Returns all historical versions of a contract template.
 */
templatesRouter.get('/templates/:id/versions', async (c) => {
  const templateId = c.req.param('id');
  const versions = await db
    .select()
    .from(schema.templateVersions)
    .where(eq(schema.templateVersions.templateId, templateId));

  return c.json({ success: true, templateId, data: versions });
});

/**
 * GET /templates/templates/:id/fields
 * Returns dynamic merge tokens/variables defined on this template.
 */
templatesRouter.get('/templates/:id/fields', async (c) => {
  const templateId = c.req.param('id');
  const fields = await db
    .select()
    .from(schema.templateFields)
    .where(eq(schema.templateFields.templateId, templateId));

  return c.json({ success: true, templateId, data: fields });
});

/**
 * GET /templates/clauses/:id/variants
 * Returns tailored variants (Aggressive, Balanced, Customer-friendly) for a standard clause.
 */
templatesRouter.get('/clauses/:id/variants', async (c) => {
  const clauseId = c.req.param('id');
  const variants = await db
    .select()
    .from(schema.clauseVariants)
    .where(eq(schema.clauseVariants.clauseId, clauseId));

  return c.json({ success: true, clauseId, data: variants });
});

/**
 * GET /templates/clauses/:id/fallbacks
 * Returns tiered fallback clauses for negotiation.
 */
templatesRouter.get('/clauses/:id/fallbacks', async (c) => {
  const clauseId = c.req.param('id');
  const fallbacks = await db
    .select()
    .from(schema.fallbackClauses)
    .where(eq(schema.fallbackClauses.clauseId, clauseId));

  return c.json({ success: true, clauseId, data: fallbacks });
});

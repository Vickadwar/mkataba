/**
 * ============================================================================
 * DOMAIN ROUTER: Dynamic Intake Forms & Custom Fields
 * FILE: src/server/routes/forms.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * Powers Stage 1 (Contract Initiation) by providing self-service intake form
 * builders, dynamic field validations, department routing rules, and tenant-level
 * custom field extensions and industry blueprints.
 * 
 * WHAT THIS FILE DOES EXCLUSIVELY:
 * - Wires 8 forms and custom field tables:
 *   1. forms ('/forms')
 *   2. formFields ('/fields')
 *   3. formSubmissions ('/submissions')
 *   4. formSubmissionSignatures ('/signatures')
 *   5. formDepartmentAssignments ('/department-assignments')
 *   6. customFieldDefinitions ('/custom-field-definitions')
 *   7. customFieldValues ('/custom-field-values')
 *   8. industryBlueprints ('/industry-blueprints')
 * - Adds nested child sub-resource endpoints for `/forms/:id/fields` and `/forms/:id/submissions`.
 */

import { Hono } from 'hono';
import type { AppBindings } from '../types';
import { createCrudRouter } from '../crud/factory';
import * as schema from '@/db/schema';
import { db } from '@/db';
import { eq, asc } from 'drizzle-orm';

export const formsRouter = new Hono<AppBindings>();

// ----------------------------------------------------------------------------
// Mount Universal CRUD Routers for All 8 Form & Custom Field Tables
// ----------------------------------------------------------------------------

formsRouter.route(
  '/forms',
  createCrudRouter('forms', schema.forms, {
    moduleName: 'forms_intake',
    withRelations: {
      fields: true,
      submissions: true,
      departmentAssignments: true,
    },
  })
);

formsRouter.route('/fields', createCrudRouter('formFields', schema.formFields, { moduleName: 'forms_intake', tenantScoped: false }));
formsRouter.route('/submissions', createCrudRouter('formSubmissions', schema.formSubmissions, { moduleName: 'forms_intake' }));
formsRouter.route('/signatures', createCrudRouter('formSubmissionSignatures', schema.formSubmissionSignatures, { moduleName: 'forms_intake', tenantScoped: false }));
formsRouter.route('/department-assignments', createCrudRouter('formDepartmentAssignments', schema.formDepartmentAssignments, { moduleName: 'forms_intake', tenantScoped: false }));

// Custom Fields & Industry Blueprints
formsRouter.route('/custom-field-definitions', createCrudRouter('customFieldDefinitions', schema.customFieldDefinitions, { moduleName: 'settings_admin' }));
formsRouter.route('/custom-field-values', createCrudRouter('customFieldValues', schema.customFieldValues, { moduleName: 'settings_admin', tenantScoped: false }));
formsRouter.route('/industry-blueprints', createCrudRouter('industryBlueprints', schema.industryBlueprints, { moduleName: 'settings_admin', tenantScoped: false }));

// ----------------------------------------------------------------------------
// Child Sub-Resource Endpoints (Frappe Child Table Pattern)
// ----------------------------------------------------------------------------

/**
 * GET /forms/forms/:id/fields
 * Returns the child fields belonging to an intake form in sequence order.
 */
formsRouter.get('/forms/:id/fields', async (c) => {
  const formId = c.req.param('id');
  const fields = await db
    .select()
    .from(schema.formFields)
    .where(eq(schema.formFields.formId, formId))
    .orderBy(asc(schema.formFields.order));

  return c.json({ success: true, formId, data: fields });
});

/**
 * GET /forms/forms/:id/submissions
 * Returns all submitted request payloads for this intake form.
 */
formsRouter.get('/forms/:id/submissions', async (c) => {
  const formId = c.req.param('id');
  const submissions = await db
    .select()
    .from(schema.formSubmissions)
    .where(eq(schema.formSubmissions.formId, formId));

  return c.json({ success: true, formId, data: submissions });
});

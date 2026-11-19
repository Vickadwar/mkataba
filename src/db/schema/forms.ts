/**
 * ============================================================================
 * DOMAIN: Dynamic Forms, Departmental Requisitions & Electronic Intake
 * FILE: src/db/schema/forms.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * In modern enterprise organizations, 80% of contracts begin not in legal offices,
 * but across business departments (Procurement, Engineering, HR, Enterprise Sales,
 * Facilities, and Marketing). Departments initiate agreements through requisitions
 * (e.g. Capex spend, vendor onboarding, candidate offer approvals, SaaS software tools).
 * 
 * This domain powers an enterprise Intake & Form Requisition Engine allowing:
 * - Dynamic questionnaire design with conditional branching logic.
 * - Role-scoped and department-scoped visibility (e.g. Capex only for Procurement).
 * - Cryptographically signed electronic sign-offs by departmental heads.
 * - Automatic conversion from approved form answers into drafted agreements.
 */

import {
  pgTable,
  uuid,
  varchar,
  text,
  boolean,
  integer,
  jsonb,
  timestamp,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { primaryKeyId, timestamps, softDelete } from './helpers';
import { organizations, users, departments } from './core';
import { agreements, contractTypes } from './agreements';
import { templates } from './templates';
import { workflows } from './workflows';

// ----------------------------------------------------------------------------
// 1. Forms (Master Intake & Requisition Form Definitions)
// ----------------------------------------------------------------------------

export const forms = pgTable(
  'forms',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    title: varchar('title', { length: 255 }).notNull(),
    slug: varchar('slug', { length: 100 }).notNull(),
    description: text('description'),
    category: varchar('category', { length: 100 }).default('procurement').notNull(),
    // 'procurement', 'hr_employment', 'sales_deal_desk', 'vendor_onboarding', 'nda_request', 'capex_requisition', 'it_software_licensing', 'legal_review', 'custom'
    targetContractTypeId: uuid('target_contract_type_id')
      .references(() => contractTypes.id, { onDelete: 'set null' }),
    targetTemplateId: uuid('target_template_id')
      .references(() => templates.id, { onDelete: 'set null' }),
    workflowId: uuid('workflow_id')
      .references(() => workflows.id, { onDelete: 'set null' }), // Workflow launched on submission
    requiresSignature: boolean('requires_signature').default(true).notNull(),
    signatureDeclarationText: text('signature_declaration_text')
      .default('I hereby certify that the information provided is accurate and authorized under my departmental budget.'),
    isPublished: boolean('is_published').default(false).notNull(),
    isPublic: boolean('is_public').default(false).notNull(), // For external vendor onboarding intake
    settings: jsonb('settings').default({}).notNull(),
    createdBy: uuid('created_by').references(() => users.id, { onDelete: 'set null' }),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('forms_org_id_idx').on(table.organizationId),
    index('forms_category_idx').on(table.category),
    index('forms_published_idx').on(table.isPublished),
    index('forms_target_contract_type_id_idx').on(table.targetContractTypeId),
    index('forms_target_template_id_idx').on(table.targetTemplateId),
    index('forms_workflow_id_idx').on(table.workflowId),
    index('forms_created_by_idx').on(table.createdBy),
    uniqueIndex('forms_org_slug_unique').on(table.organizationId, table.slug),
  ]
);

// ----------------------------------------------------------------------------
// 2. Form Fields (Typed Questionnaire Schema & Conditional Visibility)
// ----------------------------------------------------------------------------

export const formFields = pgTable(
  'form_fields',
  {
    id: primaryKeyId(),
    formId: uuid('form_id')
      .references(() => forms.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 100 }).notNull(), // Field variable key, e.g. "budget_allocated"
    label: varchar('label', { length: 255 }).notNull(),
    placeholder: varchar('placeholder', { length: 255 }),
    helpText: text('help_text'),
    fieldType: varchar('field_type', { length: 50 }).notNull(),
    // 'text', 'textarea', 'number', 'currency', 'date', 'select', 'multiselect', 'radio', 
    // 'checkbox', 'file_upload', 'counterparty_lookup', 'department_lookup', 'signature'
    order: integer('order').default(0).notNull(),
    stepNumber: integer('step_number').default(1).notNull(), // Wizard layout step
    stepTitle: varchar('step_title', { length: 150 }),
    isRequired: boolean('is_required').default(false).notNull(),
    defaultValue: text('default_value'),
    options: jsonb('options').default([]), // For dropdown/radio selections: [{ label, value }]
    validationRules: jsonb('validation_rules').default({}), // min, max, regex, fileTypes, maxFileSize
    visibilityCondition: jsonb('visibility_condition').default({}), // e.g. { field: "spend_amount", operator: ">", value: 50000 }
    mapsToContractField: varchar('maps_to_contract_field', { length: 100 }), // e.g. "value", "title", "counterpartyId"
    mapsToTemplateVariable: varchar('maps_to_template_variable', { length: 100 }), // e.g. "governing_law"
    ...timestamps,
  },
  (table) => [
    index('form_fields_form_id_idx').on(table.formId),
    index('form_fields_order_idx').on(table.formId, table.order),
    uniqueIndex('form_fields_form_name_unique').on(table.formId, table.name),
  ]
);

// ----------------------------------------------------------------------------
// 3. Form Submissions (Recorded Departmental Requisitions)
// ----------------------------------------------------------------------------

export const formSubmissions = pgTable(
  'form_submissions',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    formId: uuid('form_id')
      .references(() => forms.id, { onDelete: 'cascade' })
      .notNull(),
    submissionNumber: varchar('submission_number', { length: 100 }).notNull(), // e.g. "REQ-2026-0042"
    departmentId: uuid('department_id')
      .references(() => departments.id, { onDelete: 'set null' }),
    submittedBy: uuid('submitted_by')
      .references(() => users.id, { onDelete: 'set null' }),
    submitterEmail: varchar('submitter_email', { length: 255 }).notNull(),
    submitterName: varchar('submitter_name', { length: 255 }).notNull(),
    submitterTitle: varchar('submitter_title', { length: 150 }), // e.g. "Head of Procurement"
    status: varchar('status', { length: 50 }).default('submitted').notNull(),
    // 'draft', 'submitted', 'under_review', 'approved', 'rejected', 'converted_to_contract', 'cancelled'
    answers: jsonb('answers').default({}).notNull(), // Matching formFields.name
    attachments: jsonb('attachments').default([]).notNull(), // Array of uploaded URLs/metadata
    reviewNotes: text('review_notes'),
    generatedAgreementId: uuid('generated_agreement_id')
      .references(() => agreements.id, { onDelete: 'set null' }),
    submittedAt: timestamp('submitted_at', { withTimezone: true }).defaultNow().notNull(),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    reviewedBy: uuid('reviewed_by').references(() => users.id, { onDelete: 'set null' }),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('form_submissions_org_id_idx').on(table.organizationId),
    index('form_submissions_form_id_idx').on(table.formId),
    index('form_submissions_dept_id_idx').on(table.departmentId),
    index('form_submissions_status_idx').on(table.status),
    index('form_submissions_submitter_idx').on(table.submittedBy),
    index('form_submissions_generated_agreement_id_idx').on(table.generatedAgreementId),
    index('form_submissions_reviewed_by_idx').on(table.reviewedBy),
    uniqueIndex('form_submissions_org_number_unique').on(table.organizationId, table.submissionNumber),
  ]
);

// ----------------------------------------------------------------------------
// 4. Form Submission Signatures (Tamper-evident Electronic Sign-Off)
// ----------------------------------------------------------------------------

export const formSubmissionSignatures = pgTable(
  'form_submission_signatures',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    submissionId: uuid('submission_id')
      .references(() => formSubmissions.id, { onDelete: 'cascade' })
      .notNull(),
    signerId: uuid('signer_id')
      .references(() => users.id, { onDelete: 'set null' }),
    signerName: varchar('signer_name', { length: 255 }).notNull(),
    signerEmail: varchar('signer_email', { length: 255 }).notNull(),
    signerRole: varchar('signer_role', { length: 100 }).default('department_head').notNull(),
    signatureData: text('signature_data').notNull(), // Base64 drawn PNG / SVG vector / cryptographic signature
    signatureType: varchar('signature_type', { length: 50 }).default('drawn').notNull(), // 'drawn', 'typed', 'uploaded', 'digital_certificate'
    ipAddress: varchar('ip_address', { length: 64 }),
    userAgent: text('user_agent'),
    consentTimestamp: timestamp('consent_timestamp', { withTimezone: true }).defaultNow().notNull(),
    declarationAgreed: boolean('declaration_agreed').default(true).notNull(),
    documentHash: varchar('document_hash', { length: 128 }).notNull(), // SHA-256 hash of form answers at sign time
    signedAt: timestamp('signed_at', { withTimezone: true }).defaultNow().notNull(),
    ...timestamps,
  },
  (table) => [
    index('form_sub_sigs_org_id_idx').on(table.organizationId),
    index('form_sub_sigs_sub_id_idx').on(table.submissionId),
    index('form_sub_sigs_signer_id_idx').on(table.signerId),
    index('form_sub_sigs_hash_idx').on(table.documentHash),
  ]
);

// ----------------------------------------------------------------------------
// 5. Form Department Assignments (Scoped Visibility & Access Control)
// ----------------------------------------------------------------------------

export const formDepartmentAssignments = pgTable(
  'form_department_assignments',
  {
    id: primaryKeyId(),
    formId: uuid('form_id')
      .references(() => forms.id, { onDelete: 'cascade' })
      .notNull(),
    departmentId: uuid('department_id')
      .references(() => departments.id, { onDelete: 'cascade' })
      .notNull(),
    canSubmit: boolean('can_submit').default(true).notNull(),
    canApprove: boolean('can_approve').default(false).notNull(),
    ...timestamps,
  },
  (table) => [
    index('form_dept_form_id_idx').on(table.formId),
    index('form_dept_dept_id_idx').on(table.departmentId),
    uniqueIndex('form_dept_unique_pair').on(table.formId, table.departmentId),
  ]
);

// ----------------------------------------------------------------------------
// Drizzle Relations Definitions
// ----------------------------------------------------------------------------

export const formsRelations = relations(forms, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [forms.organizationId],
    references: [organizations.id],
  }),
  targetContractType: one(contractTypes, {
    fields: [forms.targetContractTypeId],
    references: [contractTypes.id],
  }),
  targetTemplate: one(templates, {
    fields: [forms.targetTemplateId],
    references: [templates.id],
  }),
  workflow: one(workflows, {
    fields: [forms.workflowId],
    references: [workflows.id],
  }),
  creator: one(users, {
    fields: [forms.createdBy],
    references: [users.id],
  }),
  fields: many(formFields),
  submissions: many(formSubmissions),
  departmentAssignments: many(formDepartmentAssignments),
}));

export const formFieldsRelations = relations(formFields, ({ one }) => ({
  form: one(forms, {
    fields: [formFields.formId],
    references: [forms.id],
  }),
}));

export const formSubmissionsRelations = relations(formSubmissions, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [formSubmissions.organizationId],
    references: [organizations.id],
  }),
  form: one(forms, {
    fields: [formSubmissions.formId],
    references: [forms.id],
  }),
  department: one(departments, {
    fields: [formSubmissions.departmentId],
    references: [departments.id],
  }),
  submitter: one(users, {
    fields: [formSubmissions.submittedBy],
    references: [users.id],
  }),
  reviewer: one(users, {
    fields: [formSubmissions.reviewedBy],
    references: [users.id],
  }),
  generatedAgreement: one(agreements, {
    fields: [formSubmissions.generatedAgreementId],
    references: [agreements.id],
  }),
  signatures: many(formSubmissionSignatures),
}));

export const formSubmissionSignaturesRelations = relations(formSubmissionSignatures, ({ one }) => ({
  organization: one(organizations, {
    fields: [formSubmissionSignatures.organizationId],
    references: [organizations.id],
  }),
  submission: one(formSubmissions, {
    fields: [formSubmissionSignatures.submissionId],
    references: [formSubmissions.id],
  }),
  signer: one(users, {
    fields: [formSubmissionSignatures.signerId],
    references: [users.id],
  }),
}));

export const formDepartmentAssignmentsRelations = relations(formDepartmentAssignments, ({ one }) => ({
  form: one(forms, {
    fields: [formDepartmentAssignments.formId],
    references: [forms.id],
  }),
  department: one(departments, {
    fields: [formDepartmentAssignments.departmentId],
    references: [departments.id],
  }),
}));

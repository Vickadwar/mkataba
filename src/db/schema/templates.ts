/**
 * ============================================================================
 * DOMAIN: Templates, Clauses & Legal Playbooks
 * FILE: src/db/schema/templates.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * World-class CLM platforms eliminate risky "copy-paste legal drafting" by standardizing
 * contract assembly. This domain establishes an enterprise Clause Library (with gold-standard
 * legal clauses, fallback positions, and variants for aggressive vs. defensive stances)
 * alongside parameterized Contract Templates. Most crucially, Legal Playbooks codify corporate
 * negotiation guidelines into executable database rules that empower business teams to self-serve
 * without incurring unapproved legal risk.
 * 
 * WHAT THIS FILE DOES EXCLUSIVELY:
 * - Catalogs organization-approved contract boilerplates (`templates`).
 * - Versions template bodies and variable placeholders (`template_versions`).
 * - Formats dynamic self-serve inputs (`template_fields`).
 * - Houses standardized, reusable contract clauses (`clauses`).
 * - Organizes legal provisions into a taxonomy (`clause_categories`).
 * - Audits clause language modifications over time (`clause_versions`).
 * - Manages alternative wording for specific jurisdictions or deal types (`clause_variants`).
 * - Chains tiered negotiation fallbacks (`fallback_clauses`).
 * - Powers AI-driven compliance negotiation policies (`playbooks`, `playbook_rules`).
 */

import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  boolean,
  jsonb,
  index,
  uniqueIndex,
  foreignKey
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { primaryKeyId, timestamps, softDelete } from './helpers';
import { organizations, users } from './core';
import { contractTypes } from './agreements';

// ----------------------------------------------------------------------------
// 1. Clause Categories (Taxonomy Hierarchy: e.g. Liability, IP, Confidentiality)
// ----------------------------------------------------------------------------

export const clauseCategories = pgTable(
  'clause_categories',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 150 }).notNull(),
    parentId: uuid('parent_id'),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('clause_categories_org_id_idx').on(table.organizationId),
    index('clause_categories_parent_id_idx').on(table.parentId),
    foreignKey({
      columns: [table.parentId],
      foreignColumns: [table.id],
      name: 'clause_categories_parent_id_fk',
    }).onDelete('set null'),
  ]
);

// ----------------------------------------------------------------------------
// 2. Clauses (Standard Legal Provision Repository)
// ----------------------------------------------------------------------------

export const clauses = pgTable(
  'clauses',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    categoryId: uuid('category_id')
      .references(() => clauseCategories.id, { onDelete: 'restrict' })
      .notNull(),
    content: text('content').notNull(),
    status: varchar('status', { length: 50 }).default('standard').notNull(),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('clauses_org_id_idx').on(table.organizationId),
    index('clauses_category_id_idx').on(table.categoryId),
    index('clauses_status_idx').on(table.status),
  ]
);

// ----------------------------------------------------------------------------
// 3. Clause Versions (Temporal Redline & Legal Evolution)
// ----------------------------------------------------------------------------

export const clauseVersions = pgTable(
  'clause_versions',
  {
    id: primaryKeyId(),
    clauseId: uuid('clause_id')
      .references(() => clauses.id, { onDelete: 'cascade' })
      .notNull(),
    versionNumber: integer('version_number').notNull(),
    content: text('content').notNull(),
    changeSummary: text('change_summary'),
    createdBy: uuid('created_by').references(() => users.id, { onDelete: 'set null' }),
    ...timestamps,
  },
  (table) => [
    index('clause_versions_clause_id_idx').on(table.clauseId),
    index('clause_versions_created_by_idx').on(table.createdBy),
    uniqueIndex('clause_versions_clause_version_unique').on(table.clauseId, table.versionNumber),
  ]
);

// ----------------------------------------------------------------------------
// 4. Clause Variants (Aggressive, Moderate, Neutral Positions)
// ----------------------------------------------------------------------------

export const clauseVariants = pgTable(
  'clause_variants',
  {
    id: primaryKeyId(),
    clauseId: uuid('clause_id')
      .references(() => clauses.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 150 }).notNull(), // e.g. "Customer-Favorable", "Mutual", "Vendor-Favorable"
    content: text('content').notNull(),
    conditions: jsonb('conditions').default({}).notNull(), // Matching criteria (jurisdiction, threshold, counterparty tier)
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('clause_variants_clause_id_idx').on(table.clauseId),
  ]
);

// ----------------------------------------------------------------------------
// 5. Fallback Clauses (Tiered Negotiation Escalation Ladder)
// ----------------------------------------------------------------------------

export const fallbackClauses = pgTable(
  'fallback_clauses',
  {
    id: primaryKeyId(),
    clauseId: uuid('clause_id')
      .references(() => clauses.id, { onDelete: 'cascade' })
      .notNull(),
    fallbackClauseId: uuid('fallback_clause_id')
      .references(() => clauses.id, { onDelete: 'cascade' })
      .notNull(),
    priority: integer('priority').default(1).notNull(), // 1 = First fallback, 2 = Second fallback, etc.
    guidance: text('guidance'), // Legal counsel instruction on when to concede
    ...timestamps,
  },
  (table) => [
    index('fallback_clauses_clause_id_idx').on(table.clauseId),
    index('fallback_clauses_fallback_id_idx').on(table.fallbackClauseId),
    uniqueIndex('fallback_clauses_unique_pair').on(table.clauseId, table.fallbackClauseId),
  ]
);

// ----------------------------------------------------------------------------
// 6. Templates (Standard Agreement Blueprints)
// ----------------------------------------------------------------------------

export const templates = pgTable(
  'templates',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    description: text('description'),
    category: varchar('category', { length: 100 }).notNull(),
    status: varchar('status', { length: 50 }).default('active').notNull(),
    createdBy: uuid('created_by').references(() => users.id, { onDelete: 'set null' }),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('templates_org_id_idx').on(table.organizationId),
    index('templates_created_by_idx').on(table.createdBy),
    index('templates_status_idx').on(table.status),
    index('templates_category_idx').on(table.category),
  ]
);

// ----------------------------------------------------------------------------
// 7. Template Versions (Document Schema Revisions)
// ----------------------------------------------------------------------------

export const templateVersions = pgTable(
  'template_versions',
  {
    id: primaryKeyId(),
    templateId: uuid('template_id')
      .references(() => templates.id, { onDelete: 'cascade' })
      .notNull(),
    versionNumber: integer('version_number').notNull(),
    content: jsonb('content').notNull(), // Structured document JSON (Tiptap / ProseMirror document nodes)
    variables: jsonb('variables').default([]).notNull(), // Array of tokens to substitute
    createdBy: uuid('created_by').references(() => users.id, { onDelete: 'set null' }),
    ...timestamps,
  },
  (table) => [
    index('template_versions_template_id_idx').on(table.templateId),
    index('template_versions_created_by_idx').on(table.createdBy),
    uniqueIndex('template_versions_template_version_unique').on(table.templateId, table.versionNumber),
  ]
);

// ----------------------------------------------------------------------------
// 8. Template Fields (Self-Serve Questionnaire Prompts)
// ----------------------------------------------------------------------------

export const templateFields = pgTable(
  'template_fields',
  {
    id: primaryKeyId(),
    templateId: uuid('template_id')
      .references(() => templates.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 100 }).notNull(), // Variable token in document, e.g. "governing_law"
    label: varchar('label', { length: 255 }).notNull(),
    type: varchar('type', { length: 50 }).notNull(), // 'text', 'number', 'date', 'select', 'boolean'
    required: boolean('required').default(false).notNull(),
    defaultValue: text('default_value'),
    options: jsonb('options').default([]), // For dropdown selection fields
    ...timestamps,
  },
  (table) => [
    index('template_fields_template_id_idx').on(table.templateId),
    uniqueIndex('template_fields_template_name_unique').on(table.templateId, table.name),
  ]
);

// ----------------------------------------------------------------------------
// 9. Playbooks (Corporate Negotiation Playbooks)
// ----------------------------------------------------------------------------

export const playbooks = pgTable(
  'playbooks',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    description: text('description'),
    contractTypeId: uuid('contract_type_id')
      .references(() => contractTypes.id, { onDelete: 'cascade' })
      .notNull(),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('playbooks_org_id_idx').on(table.organizationId),
    index('playbooks_contract_type_id_idx').on(table.contractTypeId),
  ]
);

// ----------------------------------------------------------------------------
// 10. Playbook Rules (Negotiation Boundaries & Automated Actions)
// ----------------------------------------------------------------------------

export const playbookRules = pgTable(
  'playbook_rules',
  {
    id: primaryKeyId(),
    playbookId: uuid('playbook_id')
      .references(() => playbooks.id, { onDelete: 'cascade' })
      .notNull(),
    clauseId: uuid('clause_id')
      .references(() => clauses.id, { onDelete: 'cascade' })
      .notNull(),
    ruleType: varchar('rule_type', { length: 50 }).notNull(),
    condition: jsonb('condition').notNull(), // e.g. { "deal_value_gt": 100000, "deviation_gt": 0.25 }
    action: jsonb('action').notNull(), // e.g. { "require_approval": "general_counsel", "reject": false }
    ...timestamps,
  },
  (table) => [
    index('playbook_rules_playbook_id_idx').on(table.playbookId),
    index('playbook_rules_clause_id_idx').on(table.clauseId),
  ]
);

// ----------------------------------------------------------------------------
// Drizzle Relations Definitions
// ----------------------------------------------------------------------------

export const clauseCategoriesRelations = relations(clauseCategories, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [clauseCategories.organizationId],
    references: [organizations.id],
  }),
  parentCategory: one(clauseCategories, {
    fields: [clauseCategories.parentId],
    references: [clauseCategories.id],
    relationName: 'clause_category_hierarchy',
  }),
  childCategories: many(clauseCategories, {
    relationName: 'clause_category_hierarchy',
  }),
  clauses: many(clauses),
}));

export const clausesRelations = relations(clauses, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [clauses.organizationId],
    references: [organizations.id],
  }),
  category: one(clauseCategories, {
    fields: [clauses.categoryId],
    references: [clauseCategories.id],
  }),
  versions: many(clauseVersions),
  variants: many(clauseVariants),
  fallbacks: many(fallbackClauses, { relationName: 'primary_clause' }),
  fallbackFor: many(fallbackClauses, { relationName: 'fallback_clause' }),
  playbookRules: many(playbookRules),
}));

export const clauseVersionsRelations = relations(clauseVersions, ({ one }) => ({
  clause: one(clauses, {
    fields: [clauseVersions.clauseId],
    references: [clauses.id],
  }),
  createdByUser: one(users, {
    fields: [clauseVersions.createdBy],
    references: [users.id],
  }),
}));

export const clauseVariantsRelations = relations(clauseVariants, ({ one }) => ({
  clause: one(clauses, {
    fields: [clauseVariants.clauseId],
    references: [clauses.id],
  }),
}));

export const fallbackClausesRelations = relations(fallbackClauses, ({ one }) => ({
  clause: one(clauses, {
    fields: [fallbackClauses.clauseId],
    references: [clauses.id],
    relationName: 'primary_clause',
  }),
  fallbackClause: one(clauses, {
    fields: [fallbackClauses.fallbackClauseId],
    references: [clauses.id],
    relationName: 'fallback_clause',
  }),
}));

export const templatesRelations = relations(templates, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [templates.organizationId],
    references: [organizations.id],
  }),
  createdByUser: one(users, {
    fields: [templates.createdBy],
    references: [users.id],
  }),
  versions: many(templateVersions),
  fields: many(templateFields),
}));

export const templateVersionsRelations = relations(templateVersions, ({ one }) => ({
  template: one(templates, {
    fields: [templateVersions.templateId],
    references: [templates.id],
  }),
  createdByUser: one(users, {
    fields: [templateVersions.createdBy],
    references: [users.id],
  }),
}));

export const templateFieldsRelations = relations(templateFields, ({ one }) => ({
  template: one(templates, {
    fields: [templateFields.templateId],
    references: [templates.id],
  }),
}));

export const playbooksRelations = relations(playbooks, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [playbooks.organizationId],
    references: [organizations.id],
  }),
  contractType: one(contractTypes, {
    fields: [playbooks.contractTypeId],
    references: [contractTypes.id],
  }),
  rules: many(playbookRules),
}));

export const playbookRulesRelations = relations(playbookRules, ({ one }) => ({
  playbook: one(playbooks, {
    fields: [playbookRules.playbookId],
    references: [playbooks.id],
  }),
  clause: one(clauses, {
    fields: [playbookRules.clauseId],
    references: [clauses.id],
  }),
}));

// ----------------------------------------------------------------------------
// Type Inferences
// ----------------------------------------------------------------------------

export type ClauseCategory = typeof clauseCategories.$inferSelect;
export type NewClauseCategory = typeof clauseCategories.$inferInsert;

export type Clause = typeof clauses.$inferSelect;
export type NewClause = typeof clauses.$inferInsert;

export type ClauseVersion = typeof clauseVersions.$inferSelect;
export type NewClauseVersion = typeof clauseVersions.$inferInsert;

export type ClauseVariant = typeof clauseVariants.$inferSelect;
export type NewClauseVariant = typeof clauseVariants.$inferInsert;

export type FallbackClause = typeof fallbackClauses.$inferSelect;
export type NewFallbackClause = typeof fallbackClauses.$inferInsert;

export type Template = typeof templates.$inferSelect;
export type NewTemplate = typeof templates.$inferInsert;

export type TemplateVersion = typeof templateVersions.$inferSelect;
export type NewTemplateVersion = typeof templateVersions.$inferInsert;

export type TemplateField = typeof templateFields.$inferSelect;
export type NewTemplateField = typeof templateFields.$inferInsert;

export type Playbook = typeof playbooks.$inferSelect;
export type NewPlaybook = typeof playbooks.$inferInsert;

export type PlaybookRule = typeof playbookRules.$inferSelect;
export type NewPlaybookRule = typeof playbookRules.$inferInsert;

/**
 * ============================================================================
 * DOMAIN: Universal Custom Fields & Multi-Industry Blueprints
 * FILE: src/db/schema/custom-fields.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * An enterprise CLM must serve organizations in Healthcare, FinTech, Construction,
 * Technology/SaaS, Logistics, Energy, Public Sector, and Manufacturing without requiring
 * expensive database migrations or code redesigns for every vertical.
 * 
 * This domain provides:
 * 1. Type-safe dynamic attributes for any core entity (Agreements, Counterparties, Forms).
 * 2. Pre-configured Industry Blueprints that auto-provision standard contract types,
 *    compliance rules, and intake templates per industry.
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
import { organizations } from './core';

// ----------------------------------------------------------------------------
// 1. Custom Field Definitions (Tenant & Industry Schema Extension)
// ----------------------------------------------------------------------------

export const customFieldDefinitions = pgTable(
  'custom_field_definitions',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' }), // Nullable for global industry standard fields
    targetEntity: varchar('target_entity', { length: 50 }).notNull(), // 'agreement', 'counterparty', 'form', 'department', 'obligation'
    industry: varchar('industry', { length: 100 }), // Optional link to specific industry vertical
    name: varchar('name', { length: 100 }).notNull(), // Field slug, e.g. "hipaa_phi_handled"
    label: varchar('label', { length: 255 }).notNull(), // "Handles Protected Health Information (PHI)"
    fieldType: varchar('field_type', { length: 50 }).notNull(), // 'text', 'number', 'currency', 'boolean', 'date', 'select', 'multiselect', 'file'
    isRequired: boolean('is_required').default(false).notNull(),
    defaultValue: text('default_value'),
    options: jsonb('options').default([]), // For select dropdown options: [{ label, value }]
    validationRules: jsonb('validation_rules').default({}), // min, max, regex
    helpText: text('help_text'),
    order: integer('order').default(0).notNull(),
    isActive: boolean('is_active').default(true).notNull(),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('custom_fields_org_id_idx').on(table.organizationId),
    index('custom_fields_entity_idx').on(table.targetEntity),
    index('custom_fields_industry_idx').on(table.industry),
    uniqueIndex('custom_fields_org_target_name_unique').on(table.organizationId, table.targetEntity, table.name),
  ]
);

// ----------------------------------------------------------------------------
// 2. Custom Field Values (Polymorphic Entity Attribute Storage)
// ----------------------------------------------------------------------------

export const customFieldValues = pgTable(
  'custom_field_values',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    fieldDefinitionId: uuid('field_definition_id')
      .references(() => customFieldDefinitions.id, { onDelete: 'cascade' })
      .notNull(),
    entityType: varchar('entity_type', { length: 50 }).notNull(), // 'agreement', 'counterparty', 'form_submission', 'department'
    entityId: uuid('entity_id').notNull(),
    value: jsonb('value').notNull(), // Holds typed scalar, array, or object value
    ...timestamps,
  },
  (table) => [
    index('custom_values_org_id_idx').on(table.organizationId),
    index('custom_values_def_id_idx').on(table.fieldDefinitionId),
    index('custom_values_entity_idx').on(table.entityType, table.entityId),
    uniqueIndex('custom_values_entity_field_unique').on(table.entityType, table.entityId, table.fieldDefinitionId),
  ]
);

// ----------------------------------------------------------------------------
// 3. Industry Blueprints (Pre-configured Industry Templates)
// ----------------------------------------------------------------------------

export const industryBlueprints = pgTable(
  'industry_blueprints',
  {
    id: primaryKeyId(),
    name: varchar('name', { length: 150 }).notNull(), // e.g. "Healthcare & Life Sciences Standard Pack"
    slug: varchar('slug', { length: 100 }).notNull(), // "healthcare_life_sciences"
    industry: varchar('industry', { length: 100 }).notNull(),
    description: text('description'),
    defaultContractTypes: jsonb('default_contract_types').default([]).notNull(),
    defaultClauseCategories: jsonb('default_clause_categories').default([]).notNull(),
    defaultComplianceRules: jsonb('default_compliance_rules').default([]).notNull(),
    defaultFormTemplates: jsonb('default_form_templates').default([]).notNull(),
    isSystemDefault: boolean('is_system_default').default(true).notNull(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('industry_blueprints_slug_unique').on(table.slug),
    index('industry_blueprints_industry_idx').on(table.industry),
  ]
);

// ----------------------------------------------------------------------------
// Drizzle Relations Definitions
// ----------------------------------------------------------------------------

export const customFieldDefinitionsRelations = relations(customFieldDefinitions, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [customFieldDefinitions.organizationId],
    references: [organizations.id],
  }),
  values: many(customFieldValues),
}));

export const customFieldValuesRelations = relations(customFieldValues, ({ one }) => ({
  organization: one(organizations, {
    fields: [customFieldValues.organizationId],
    references: [organizations.id],
  }),
  fieldDefinition: one(customFieldDefinitions, {
    fields: [customFieldValues.fieldDefinitionId],
    references: [customFieldDefinitions.id],
  }),
}));

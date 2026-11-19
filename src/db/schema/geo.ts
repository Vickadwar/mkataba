/**
 * ============================================================================
 * DOMAIN: Geography, Administrative Divisions & Legal Jurisdictions
 * FILE: src/db/schema/geo.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * Enterprise agreements are tied to sovereign legal territories. Governing law
 * clauses, venue selection for dispute arbitration, and place-of-performance
 * addresses require structured geographic entities.
 * 
 * MULTI-TENANT ISOLATION & ZERO COLLUSION DESIGN:
 * How we prevent collision and leakage between tenants in different countries (e.g. Kenya vs. Uganda):
 * 1. PLATFORM DEFAULTS vs TENANT OVERRIDES:
 *    - `organizationId` is NULLABLE.
 *    - When `organizationId IS NULL`: The record is a global, official ISO-3166 standard read-only reference.
 *    - When `organizationId` IS SET: The record is private to that tenant (e.g. custom sales territories,
 *      special district boundaries, localized courts).
 * 2. COMPOSITE UNIQUENESS:
 *    - We never apply a single global unique constraint on codes or names.
 *    - Uniqueness is strictly composite: `(organizationId, countryId, code)`, so Tenant A in Uganda
 *      can name a territory "DIST-01" ("Central Kampala") without ANY collision or leakage with
 *      Tenant B in Kenya who names "DIST-01" ("Nairobi West").
 */

import {
  pgTable,
  uuid,
  varchar,
  text,
  boolean,
  integer,
  timestamp,
  index,
  uniqueIndex,
  foreignKey
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { primaryKeyId, timestamps, softDelete } from './helpers';
import { organizations } from './core';

// ----------------------------------------------------------------------------
// 1. Countries (ISO-3166-1 Canonical Standard)
// ----------------------------------------------------------------------------

export const countries = pgTable(
  'countries',
  {
    id: primaryKeyId(),
    code: varchar('code', { length: 2 }).notNull(), // ISO 3166-1 alpha-2: "KE", "UG", "US", "GB", "TZ", "RW"
    alpha3: varchar('alpha3', { length: 3 }).notNull(), // ISO 3166-1 alpha-3: "KEN", "UGA", "USA", "GBR", "TZA"
    numericCode: varchar('numeric_code', { length: 3 }), // ISO 3166-1 numeric: "404", "800", "840"
    name: varchar('name', { length: 150 }).notNull(), // Common name: "Kenya", "Uganda", "United States"
    officialName: varchar('official_name', { length: 255 }), // "Republic of Kenya", "Republic of Uganda"
    continent: varchar('continent', { length: 50 }).notNull(), // "Africa", "North America", "Europe"
    phoneCode: varchar('phone_code', { length: 20 }), // "+254", "+256", "+1"
    currencyCode: varchar('currency_code', { length: 10 }), // Default ISO 4217 currency: "KES", "UGX", "USD"
    isSanctioned: boolean('is_sanctioned').default(false).notNull(), // Sanction compliance flag
    isActive: boolean('is_active').default(true).notNull(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('countries_code_unique').on(table.code),
    uniqueIndex('countries_alpha3_unique').on(table.alpha3),
    index('countries_name_idx').on(table.name),
    index('countries_active_idx').on(table.isActive),
  ]
);

// ----------------------------------------------------------------------------
// 2. Administrative Divisions (Counties, Districts, States, Provinces)
// ----------------------------------------------------------------------------

export const administrativeDivisions = pgTable(
  'administrative_divisions',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' }), // Nullable for global ISO standard, populated for tenant custom territory
    countryId: uuid('country_id')
      .references(() => countries.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 150 }).notNull(), // e.g. "Nairobi" (Kenya), "Kampala" (Uganda), "Delaware" (USA)
    code: varchar('code', { length: 30 }), // ISO 3166-2: "KE-30" or tenant territory code "DIST-01"
    type: varchar('type', { length: 50 }).default('county').notNull(), // 'county', 'district', 'state', 'province', 'region', 'parish'
    level: integer('level').default(1).notNull(), // 1 = County/District/State, 2 = Sub-county/Municipality
    parentId: uuid('parent_id'), // Self-referential for hierarchical sub-divisions
    isActive: boolean('is_active').default(true).notNull(),
    ...timestamps,
  },
  (table) => [
    index('admin_divisions_org_id_idx').on(table.organizationId),
    index('admin_divisions_country_id_idx').on(table.countryId),
    index('admin_divisions_parent_id_idx').on(table.parentId),
    index('admin_divisions_code_idx').on(table.code),
    // Scoped composite uniqueness: Prevents collision between tenants while allowing duplicate local codes across tenants
    uniqueIndex('admin_div_org_country_code_unique').on(table.organizationId, table.countryId, table.code),
    foreignKey({
      columns: [table.parentId],
      foreignColumns: [table.id],
      name: 'admin_divisions_parent_id_fk',
    }).onDelete('set null'),
  ]
);

// ----------------------------------------------------------------------------
// 3. Legal Jurisdictions (Courts, Arbitration Centers & Governing Venues)
// ----------------------------------------------------------------------------

export const jurisdictions = pgTable(
  'jurisdictions',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' }), // Nullable for public courts, set for tenant custom arbitration clauses
    countryId: uuid('country_id')
      .references(() => countries.id, { onDelete: 'cascade' })
      .notNull(),
    administrativeDivisionId: uuid('administrative_division_id')
      .references(() => administrativeDivisions.id, { onDelete: 'set null' }),
    name: varchar('name', { length: 255 }).notNull(), // e.g. "High Court of Kenya at Nairobi", "Commercial Court of Uganda at Kampala"
    type: varchar('type', { length: 50 }).default('court').notNull(), // 'court', 'arbitration_center', 'tribunal', 'statutory_authority'
    defaultGoverningLawText: text('default_governing_law_text'), // Boilerplate text for contract generation
    isActive: boolean('is_active').default(true).notNull(),
    ...timestamps,
  },
  (table) => [
    index('jurisdictions_org_id_idx').on(table.organizationId),
    index('jurisdictions_country_id_idx').on(table.countryId),
    index('jurisdictions_admin_div_id_idx').on(table.administrativeDivisionId),
    index('jurisdictions_name_idx').on(table.name),
    uniqueIndex('jurisdictions_org_country_name_unique').on(table.organizationId, table.countryId, table.name),
  ]
);

// ----------------------------------------------------------------------------
// Drizzle Relations Definitions
// ----------------------------------------------------------------------------

export const countriesRelations = relations(countries, ({ many }) => ({
  administrativeDivisions: many(administrativeDivisions),
  jurisdictions: many(jurisdictions),
}));

export const administrativeDivisionsRelations = relations(administrativeDivisions, ({ one, many }) => ({
  country: one(countries, {
    fields: [administrativeDivisions.countryId],
    references: [countries.id],
  }),
  organization: one(organizations, {
    fields: [administrativeDivisions.organizationId],
    references: [organizations.id],
  }),
  parentDivision: one(administrativeDivisions, {
    fields: [administrativeDivisions.parentId],
    references: [administrativeDivisions.id],
    relationName: 'admin_division_hierarchy',
  }),
  childDivisions: many(administrativeDivisions, {
    relationName: 'admin_division_hierarchy',
  }),
  jurisdictions: many(jurisdictions),
}));

export const jurisdictionsRelations = relations(jurisdictions, ({ one }) => ({
  country: one(countries, {
    fields: [jurisdictions.countryId],
    references: [countries.id],
  }),
  organization: one(organizations, {
    fields: [jurisdictions.organizationId],
    references: [organizations.id],
  }),
  administrativeDivision: one(administrativeDivisions, {
    fields: [jurisdictions.administrativeDivisionId],
    references: [administrativeDivisions.id],
  }),
}));

// ----------------------------------------------------------------------------
// Type Inferences
// ----------------------------------------------------------------------------

export type Country = typeof countries.$inferSelect;
export type NewCountry = typeof countries.$inferInsert;

export type AdministrativeDivision = typeof administrativeDivisions.$inferSelect;
export type NewAdministrativeDivision = typeof administrativeDivisions.$inferInsert;

export type Jurisdiction = typeof jurisdictions.$inferSelect;
export type NewJurisdiction = typeof jurisdictions.$inferInsert;

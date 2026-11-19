/**
 * ============================================================================
 * DOMAIN: Parties & Counterparty Management
 * FILE: src/db/schema/parties.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * Contracts represent bilateral or multilateral legal relationships. Every contract
 * binds two or more parties—your internal enterprise and external counterparties
 * (vendors, clients, partners, contractors). Managing verified corporate entities,
 * authorized corporate signatories, business addresses, and relational roles
 * prevents fraudulent contracts, ensures legal service validity, and enables 360-degree
 * counterparty risk profiling across the agreement portfolio.
 * 
 * WHAT THIS FILE DOES EXCLUSIVELY:
 * - Stores corporate entities and counterparties (`companies`).
 * - Manages authorized officers, legal liaisons, and signers (`contacts`).
 * - Records legal, billing, and registered headquarters (`addresses`).
 * - Tracks relational classifications across counterparties (`party_roles`).
 */

import {
  pgTable,
  uuid,
  varchar,
  text,
  boolean,
  integer,
  numeric,
  timestamp,
  index,
  uniqueIndex,
  foreignKey
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { primaryKeyId, timestamps, softDelete, monetary } from './helpers';
import { organizations } from './core';
import { countries, administrativeDivisions } from './geo';

// ----------------------------------------------------------------------------
// 1. Addresses (Dedicated Multi-Entity Address Directory)
// ----------------------------------------------------------------------------

export const addresses = pgTable(
  'addresses',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' }), // Nullable for system-level/master addresses, populated for tenant entities
    entityType: varchar('entity_type', { length: 50 }).default('company').notNull(), // 'organization', 'company', 'contact', 'facility', 'warehouse'
    entityId: uuid('entity_id'), // Polymorphic reference to owning organization, company, or contact
    addressType: varchar('address_type', { length: 50 }).default('physical').notNull(), 
    // Types: 'registered_legal', 'headquarters', 'billing', 'shipping', 'physical', 'postal_box', 'legal_notice'
    label: varchar('label', { length: 150 }), // e.g. "HQ Nairobi - The Mirage Tower", "London Commercial Hub"
    recipientName: varchar('recipient_name', { length: 255 }), // "Attn: Legal Department / Company Secretary"
    line1: varchar('line1', { length: 255 }).notNull(), // Street address / Road / Plot number
    line2: varchar('line2', { length: 255 }), // Floor, Wing, Suite, Room
    building: varchar('building', { length: 150 }), // Building name / Plaza / Complex
    city: varchar('city', { length: 100 }).notNull(), // City or Town
    stateProvince: varchar('state_province', { length: 100 }), // County, State, or Province
    postalCode: varchar('postal_code', { length: 50 }), // Postal / ZIP Code
    postalBox: varchar('postal_box', { length: 100 }), // P.O. Box (e.g., "P.O. Box 45123 - 00100 GPO")
    country: varchar('country', { length: 100 }).notNull(), // Common name
    countryId: uuid('country_id').references(() => countries.id, { onDelete: 'set null' }),
    administrativeDivisionId: uuid('administrative_division_id').references(() => administrativeDivisions.id, { onDelete: 'set null' }),
    latitude: numeric('latitude', { precision: 10, scale: 7 }),
    longitude: numeric('longitude', { precision: 10, scale: 7 }),
    isPrimary: boolean('is_primary').default(false).notNull(),
    isLegalNoticeAddress: boolean('is_legal_notice_address').default(false).notNull(), // Formal address for contractual notices & breaches
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('addresses_org_id_idx').on(table.organizationId),
    index('addresses_entity_idx').on(table.entityType, table.entityId),
    index('addresses_type_idx').on(table.addressType),
    index('addresses_country_city_idx').on(table.country, table.city),
    index('addresses_country_id_idx').on(table.countryId),
    index('addresses_admin_div_id_idx').on(table.administrativeDivisionId),
    index('addresses_notice_idx').on(table.isLegalNoticeAddress),
  ]
);

// ----------------------------------------------------------------------------
// 2. Companies (Corporate Counterparties, Vendors & Partners)
// ----------------------------------------------------------------------------

export const companies = pgTable(
  'companies',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 255 }).notNull(), // Trade / Commercial name
    legalName: varchar('legal_name', { length: 255 }).notNull(), // Official registered entity name
    registrationNumber: varchar('registration_number', { length: 100 }), // Certificate of Incorporation #
    taxPin: varchar('tax_pin', { length: 100 }), // Tax PIN / TIN / VAT / EIN
    entityType: varchar('entity_type', { length: 50 }).default('private_limited').notNull(), // 'private_limited', 'public_limited', 'llc', 'corporation', 'partnership', 'sole_proprietorship', 'government', 'ngo'
    incorporationDate: timestamp('incorporation_date', { withTimezone: true }),
    incorporationCountryId: uuid('incorporation_country_id').references(() => countries.id, { onDelete: 'set null' }),
    registeredOfficeAddressId: uuid('registered_office_address_id').references(() => addresses.id, { onDelete: 'set null' }),
    billingAddressId: uuid('billing_address_id').references(() => addresses.id, { onDelete: 'set null' }),
    website: varchar('website', { length: 255 }),
    email: varchar('email', { length: 255 }), // Corporate inquiry / notices email
    phone: varchar('phone', { length: 50 }),
    industry: varchar('industry', { length: 100 }),
    annualRevenue: monetary('annual_revenue'),
    currencyCode: varchar('currency_code', { length: 10 }).default('USD'),
    employeeCount: integer('employee_count'),
    riskRating: varchar('risk_rating', { length: 50 }).default('low').notNull(), // 'low', 'medium', 'high', 'critical'
    isSanctioned: boolean('is_sanctioned').default(false).notNull(),
    parentCompanyId: uuid('parent_company_id'), // Self-referential FK: Group Parent / Holding Company
    isInternalEntity: boolean('is_internal_entity').default(false).notNull(), // true = Internal group operating company/subsidiary; false = External vendor/counterparty
    status: varchar('status', { length: 50 }).default('active').notNull(),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('companies_org_id_idx').on(table.organizationId),
    index('companies_inc_country_idx').on(table.incorporationCountryId),
    index('companies_reg_office_addr_idx').on(table.registeredOfficeAddressId),
    index('companies_billing_addr_idx').on(table.billingAddressId),
    index('companies_reg_num_idx').on(table.registrationNumber),
    index('companies_tax_pin_idx').on(table.taxPin),
    index('companies_parent_id_idx').on(table.parentCompanyId),
    index('companies_internal_entity_idx').on(table.isInternalEntity),
    index('companies_status_idx').on(table.status),
    index('companies_risk_rating_idx').on(table.riskRating),
    index('companies_name_idx').on(table.name),
    foreignKey({
      columns: [table.parentCompanyId],
      foreignColumns: [table.id],
      name: 'companies_parent_company_id_fk',
    }).onDelete('set null'),
  ]
);

// ----------------------------------------------------------------------------
// 3. Contacts (Authorized Representatives & Signatories)
// ----------------------------------------------------------------------------

export const contacts = pgTable(
  'contacts',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    companyId: uuid('company_id')
      .references(() => companies.id, { onDelete: 'cascade' })
      .notNull(),
    firstName: varchar('first_name', { length: 100 }).notNull(),
    lastName: varchar('last_name', { length: 100 }).notNull(),
    email: varchar('email', { length: 255 }).notNull(),
    phone: varchar('phone', { length: 50 }),
    title: varchar('title', { length: 150 }),
    role: varchar('role', { length: 100 }), // e.g. "General Counsel", "CEO", "Procurement Officer"
    gender: varchar('gender', { length: 30 }), // 'male', 'female', 'non_binary', 'prefer_not_to_say', or custom
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('contacts_org_id_idx').on(table.organizationId),
    index('contacts_company_id_idx').on(table.companyId),
    index('contacts_email_idx').on(table.email),
  ]
);

// ----------------------------------------------------------------------------
// 4. Party Roles (Counterparty Relationship Taxonomy)
// ----------------------------------------------------------------------------

export const partyRoles = pgTable(
  'party_roles',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    partyId: uuid('party_id')
      .references(() => companies.id, { onDelete: 'cascade' })
      .notNull(),
    partyType: varchar('party_type', { length: 50 }).default('company').notNull(),
    role: varchar('role', { length: 50 }).default('counterparty').notNull(),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('party_roles_org_id_idx').on(table.organizationId),
    index('party_roles_party_id_idx').on(table.partyId),
    index('party_roles_role_idx').on(table.role),
  ]
);

// ----------------------------------------------------------------------------
// Drizzle Relations Definitions
// ----------------------------------------------------------------------------

export const addressesRelations = relations(addresses, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [addresses.organizationId],
    references: [organizations.id],
  }),
  companies: many(companies),
}));

export const companiesRelations = relations(companies, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [companies.organizationId],
    references: [organizations.id],
  }),
  registeredOfficeAddress: one(addresses, {
    fields: [companies.registeredOfficeAddressId],
    references: [addresses.id],
    relationName: 'company_registered_office',
  }),
  billingAddress: one(addresses, {
    fields: [companies.billingAddressId],
    references: [addresses.id],
    relationName: 'company_billing_address',
  }),
  incorporationCountry: one(countries, {
    fields: [companies.incorporationCountryId],
    references: [countries.id],
  }),
  contacts: many(contacts),
  roles: many(partyRoles),
}));

export const contactsRelations = relations(contacts, ({ one }) => ({
  organization: one(organizations, {
    fields: [contacts.organizationId],
    references: [organizations.id],
  }),
  company: one(companies, {
    fields: [contacts.companyId],
    references: [companies.id],
  }),
}));

export const partyRolesRelations = relations(partyRoles, ({ one }) => ({
  organization: one(organizations, {
    fields: [partyRoles.organizationId],
    references: [organizations.id],
  }),
  company: one(companies, {
    fields: [partyRoles.partyId],
    references: [companies.id],
  }),
}));

// ----------------------------------------------------------------------------
// Type Inferences
// ----------------------------------------------------------------------------

export type Address = typeof addresses.$inferSelect;
export type NewAddress = typeof addresses.$inferInsert;

export type Company = typeof companies.$inferSelect;
export type NewCompany = typeof companies.$inferInsert;

export type Contact = typeof contacts.$inferSelect;
export type NewContact = typeof contacts.$inferInsert;

export type PartyRole = typeof partyRoles.$inferSelect;
export type NewPartyRole = typeof partyRoles.$inferInsert;

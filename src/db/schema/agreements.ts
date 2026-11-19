/**
 * ============================================================================
 * DOMAIN: Agreements & Contract Lifecycle Records
 * FILE: src/db/schema/agreements.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * Agreements form the operational nucleus of the entire CLM platform. An agreement
 * is not merely a static PDF; it is a living legal instrument with dynamic financial
 * obligations, parent-child hierarchies (e.g. Master Services Agreements vs. Statements
 * of Work), version evolution, multi-party signatories, cryptographic hashes, and
 * structured contractual terms (e.g. notice windows, renewal triggers, warranty periods).
 * 
 * WHAT THIS FILE DOES EXCLUSIVELY:
 * - Governs core contract headers (`agreements`) with values, dates, and ownership.
 * - Categorizes contract classifications (`contract_types`) and status badges (`contract_statuses`).
 * - Tracks document iteration history (`contract_versions`) and binary files (`contract_documents`).
 * - Preserves arbitrary enterprise key-value properties (`contract_metadata`).
 * - Maps hierarchical contracts like amendments, renewals, and addenda (`contract_relationships`).
 * - Connects internal and external participating entities (`contract_parties`).
 * - Defines structured time-based operational stipulations (`contract_terms`).
 */

import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  boolean,
  integer,
  jsonb,
  index,
  uniqueIndex,
  foreignKey
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { primaryKeyId, timestamps, softDelete, monetary } from './helpers';
import { organizations, users } from './core';
import { companies } from './parties';
import { countries } from './geo';

// ----------------------------------------------------------------------------
// 1. Contract Types (Taxonomy & Categorization)
// ----------------------------------------------------------------------------

export const contractTypes = pgTable(
  'contract_types',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 150 }).notNull(),
    description: text('description'),
    templateId: uuid('template_id'), // Optional default template reference
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('contract_types_org_id_idx').on(table.organizationId),
    uniqueIndex('contract_types_org_name_unique').on(table.organizationId, table.name),
  ]
);

// ----------------------------------------------------------------------------
// 2. Contract Statuses (Customizable Lifecycle States & Visual Badging)
// ----------------------------------------------------------------------------

export const contractStatuses = pgTable(
  'contract_statuses',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 100 }).notNull(),
    color: varchar('color', { length: 30 }).default('#813FD6').notNull(),
    isFinal: boolean('is_final').default(false).notNull(), // True when contract reaches end-state
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('contract_statuses_org_id_idx').on(table.organizationId),
    uniqueIndex('contract_statuses_org_name_unique').on(table.organizationId, table.name),
  ]
);

// ----------------------------------------------------------------------------
// 3. Agreements (The Master Contract Entity)
// ----------------------------------------------------------------------------

export const agreements = pgTable(
  'agreements',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    contractNumber: varchar('contract_number', { length: 100 }),
    title: varchar('title', { length: 255 }).notNull(),
    description: text('description'),
    contractTypeId: uuid('contract_type_id')
      .references(() => contractTypes.id, { onDelete: 'restrict' })
      .notNull(),
    status: varchar('status', { length: 50 }).default('draft').notNull(),
    statusId: uuid('status_id').references(() => contractStatuses.id, { onDelete: 'set null' }),
    counterpartyId: uuid('counterparty_id')
      .references(() => companies.id, { onDelete: 'restrict' })
      .notNull(),
    internalEntityId: uuid('internal_entity_id')
      .references(() => companies.id, { onDelete: 'set null' }), // Internal group operating company / subsidiary signing
    operatingCountryId: uuid('operating_country_id')
      .references(() => countries.id, { onDelete: 'set null' }), // Operating country / jurisdiction
    effectiveDate: timestamp('effective_date', { withTimezone: true }),
    expirationDate: timestamp('expiration_date', { withTimezone: true }),
    value: monetary('value'),
    currency: varchar('currency', { length: 10 }).default('USD').notNull(),
    autoRenew: boolean('auto_renew').default(false).notNull(),
    renewalNoticeDays: integer('renewal_notice_days').default(30),
    parentAgreementId: uuid('parent_agreement_id'),
    ingestionSourceId: uuid('ingestion_source_id'),
    sourceType: varchar('source_type', { length: 50 }).default('direct_upload'),
    isAmended: boolean('is_amended').default(false).notNull(),
    isUnderLegalHold: boolean('is_under_legal_hold').default(false).notNull(),
    currentConsolidatedDocumentId: uuid('current_consolidated_document_id'),
    createdBy: uuid('created_by')
      .references(() => users.id, { onDelete: 'set null' }),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('agreements_org_id_idx').on(table.organizationId),
    index('agreements_status_id_idx').on(table.statusId),
    index('agreements_created_by_idx').on(table.createdBy),
    index('agreements_org_status_created_idx').on(table.organizationId, table.status, table.createdAt),
    index('agreements_org_counterparty_idx').on(table.organizationId, table.counterpartyId),
    index('agreements_org_exp_date_idx').on(table.organizationId, table.expirationDate),
    index('agreements_org_type_idx').on(table.organizationId, table.contractTypeId),
    index('agreements_org_title_idx').on(table.organizationId, table.title),
    index('agreements_counterparty_id_idx').on(table.counterpartyId),
    index('agreements_internal_entity_idx').on(table.internalEntityId),
    index('agreements_operating_country_idx').on(table.operatingCountryId),
    index('agreements_status_idx').on(table.status),
    index('agreements_type_id_idx').on(table.contractTypeId),
    index('agreements_dates_idx').on(table.effectiveDate, table.expirationDate),
    index('agreements_parent_id_idx').on(table.parentAgreementId),
    index('agreements_ingestion_source_idx').on(table.ingestionSourceId),
    index('agreements_is_amended_idx').on(table.isAmended),
    index('agreements_legal_hold_idx').on(table.isUnderLegalHold),
    foreignKey({
      columns: [table.parentAgreementId],
      foreignColumns: [table.id],
      name: 'agreements_parent_id_fk',
    }).onDelete('set null'),
  ]
);

// ----------------------------------------------------------------------------
// 4. Contract Versions (Temporal Document Checkpoints)
// ----------------------------------------------------------------------------

export const contractVersions = pgTable(
  'contract_versions',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    agreementId: uuid('agreement_id')
      .references(() => agreements.id, { onDelete: 'cascade' })
      .notNull(),
    versionNumber: integer('version_number').notNull(),
    documentId: uuid('document_id'), // Reference to primary artifact in contract_documents
    changeSummary: text('change_summary'),
    createdBy: uuid('created_by').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('contract_versions_org_id_idx').on(table.organizationId),
    index('contract_versions_created_by_idx').on(table.createdBy),
    index('contract_versions_agreement_id_idx').on(table.agreementId),
    uniqueIndex('contract_versions_agreement_version_unique').on(table.agreementId, table.versionNumber),
  ]
);

// ----------------------------------------------------------------------------
// 5. Contract Documents (File Artifacts & SHA-256 Hashes)
// ----------------------------------------------------------------------------

export const contractDocuments = pgTable(
  'contract_documents',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    agreementId: uuid('agreement_id')
      .references(() => agreements.id, { onDelete: 'cascade' })
      .notNull(),
    versionId: uuid('version_id')
      .references(() => contractVersions.id, { onDelete: 'set null' }),
    fileName: varchar('file_name', { length: 255 }).notNull(),
    fileUrl: text('file_url').notNull(),
    mimeType: varchar('mime_type', { length: 100 }).notNull(),
    size: integer('size').notNull(),
    hash: varchar('hash', { length: 128 }), // SHA-256 tamper-evident fingerprint
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('contract_documents_org_id_idx').on(table.organizationId),
    index('contract_documents_agreement_id_idx').on(table.agreementId),
    index('contract_documents_version_id_idx').on(table.versionId),
    index('contract_documents_hash_idx').on(table.hash),
  ]
);

// ----------------------------------------------------------------------------
// 6. Contract Metadata (Dynamic Key-Value Schema Extensions)
// ----------------------------------------------------------------------------

export const contractMetadata = pgTable(
  'contract_metadata',
  {
    id: primaryKeyId(),
    agreementId: uuid('agreement_id')
      .references(() => agreements.id, { onDelete: 'cascade' })
      .notNull(),
    key: varchar('key', { length: 100 }).notNull(),
    value: jsonb('value').notNull(),
    ...timestamps,
  },
  (table) => [
    index('contract_metadata_agreement_id_idx').on(table.agreementId),
    uniqueIndex('contract_metadata_agreement_key_unique').on(table.agreementId, table.key),
  ]
);

// ----------------------------------------------------------------------------
// 7. Contract Relationships (MSA, SOWs, Amendments & Addenda Graph)
// ----------------------------------------------------------------------------

export const contractRelationships = pgTable(
  'contract_relationships',
  {
    id: primaryKeyId(),
    agreementId: uuid('agreement_id')
      .references(() => agreements.id, { onDelete: 'cascade' })
      .notNull(),
    relatedAgreementId: uuid('related_agreement_id')
      .references(() => agreements.id, { onDelete: 'cascade' })
      .notNull(),
    relationshipType: varchar('relationship_type', { length: 50 }).notNull(),
    notes: text('notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('contract_rel_agreement_id_idx').on(table.agreementId),
    index('contract_rel_related_id_idx').on(table.relatedAgreementId),
    uniqueIndex('contract_rel_unique_pair').on(table.agreementId, table.relatedAgreementId, table.relationshipType),
  ]
);

// ----------------------------------------------------------------------------
// 8. Contract Parties (Multi-party Signatory Binding)
// ----------------------------------------------------------------------------

export const contractParties = pgTable(
  'contract_parties',
  {
    id: primaryKeyId(),
    agreementId: uuid('agreement_id')
      .references(() => agreements.id, { onDelete: 'cascade' })
      .notNull(),
    partyId: uuid('party_id')
      .references(() => companies.id, { onDelete: 'cascade' })
      .notNull(),
    role: varchar('role', { length: 100 }).default('counterparty').notNull(), // e.g. "Primary Contractor", "Guarantor"
    ...timestamps,
  },
  (table) => [
    index('contract_parties_agreement_id_idx').on(table.agreementId),
    index('contract_parties_party_id_idx').on(table.partyId),
    uniqueIndex('contract_parties_agreement_party_unique').on(table.agreementId, table.partyId),
  ]
);

// ----------------------------------------------------------------------------
// 9. Contract Terms (Granular Durations & Legal Periods)
// ----------------------------------------------------------------------------

export const contractTerms = pgTable(
  'contract_terms',
  {
    id: primaryKeyId(),
    agreementId: uuid('agreement_id')
      .references(() => agreements.id, { onDelete: 'cascade' })
      .notNull(),
    termType: varchar('term_type', { length: 50 }).notNull(),
    value: integer('value').notNull(), // e.g., 30, 90, 365
    unit: varchar('unit', { length: 50 }).default('days').notNull(), // 'days', 'months', 'years'
    startDate: timestamp('start_date', { withTimezone: true }),
    endDate: timestamp('end_date', { withTimezone: true }),
    notes: text('notes'),
    ...timestamps,
  },
  (table) => [
    index('contract_terms_agreement_id_idx').on(table.agreementId),
    index('contract_terms_type_idx').on(table.termType),
  ]
);

// ----------------------------------------------------------------------------
// Drizzle Relations Definitions
// ----------------------------------------------------------------------------

export const contractTypesRelations = relations(contractTypes, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [contractTypes.organizationId],
    references: [organizations.id],
  }),
  agreements: many(agreements),
}));

export const contractStatusesRelations = relations(contractStatuses, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [contractStatuses.organizationId],
    references: [organizations.id],
  }),
  agreements: many(agreements),
}));

export const agreementsRelations = relations(agreements, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [agreements.organizationId],
    references: [organizations.id],
  }),
  contractType: one(contractTypes, {
    fields: [agreements.contractTypeId],
    references: [contractTypes.id],
  }),
  statusConfig: one(contractStatuses, {
    fields: [agreements.statusId],
    references: [contractStatuses.id],
  }),
  counterparty: one(companies, {
    fields: [agreements.counterpartyId],
    references: [companies.id],
  }),
  parentAgreement: one(agreements, {
    fields: [agreements.parentAgreementId],
    references: [agreements.id],
    relationName: 'agreement_hierarchy',
  }),
  childAgreements: many(agreements, {
    relationName: 'agreement_hierarchy',
  }),
  createdByUser: one(users, {
    fields: [agreements.createdBy],
    references: [users.id],
  }),
  versions: many(contractVersions),
  documents: many(contractDocuments),
  metadata: many(contractMetadata),
  relationships: many(contractRelationships, { relationName: 'source_agreement' }),
  relatedBy: many(contractRelationships, { relationName: 'target_agreement' }),
  parties: many(contractParties),
  terms: many(contractTerms),
}));

export const contractVersionsRelations = relations(contractVersions, ({ one, many }) => ({
  agreement: one(agreements, {
    fields: [contractVersions.agreementId],
    references: [agreements.id],
  }),
  createdByUser: one(users, {
    fields: [contractVersions.createdBy],
    references: [users.id],
  }),
  documents: many(contractDocuments),
}));

export const contractDocumentsRelations = relations(contractDocuments, ({ one }) => ({
  agreement: one(agreements, {
    fields: [contractDocuments.agreementId],
    references: [agreements.id],
  }),
  version: one(contractVersions, {
    fields: [contractDocuments.versionId],
    references: [contractVersions.id],
  }),
}));

export const contractMetadataRelations = relations(contractMetadata, ({ one }) => ({
  agreement: one(agreements, {
    fields: [contractMetadata.agreementId],
    references: [agreements.id],
  }),
}));

export const contractRelationshipsRelations = relations(contractRelationships, ({ one }) => ({
  agreement: one(agreements, {
    fields: [contractRelationships.agreementId],
    references: [agreements.id],
    relationName: 'source_agreement',
  }),
  relatedAgreement: one(agreements, {
    fields: [contractRelationships.relatedAgreementId],
    references: [agreements.id],
    relationName: 'target_agreement',
  }),
}));

export const contractPartiesRelations = relations(contractParties, ({ one }) => ({
  agreement: one(agreements, {
    fields: [contractParties.agreementId],
    references: [agreements.id],
  }),
  party: one(companies, {
    fields: [contractParties.partyId],
    references: [companies.id],
  }),
}));

export const contractTermsRelations = relations(contractTerms, ({ one }) => ({
  agreement: one(agreements, {
    fields: [contractTerms.agreementId],
    references: [agreements.id],
  }),
}));

// ----------------------------------------------------------------------------
// Type Inferences
// ----------------------------------------------------------------------------

export type ContractType = typeof contractTypes.$inferSelect;
export type NewContractType = typeof contractTypes.$inferInsert;

export type ContractStatus = typeof contractStatuses.$inferSelect;
export type NewContractStatus = typeof contractStatuses.$inferInsert;

export type Agreement = typeof agreements.$inferSelect;
export type NewAgreement = typeof agreements.$inferInsert;

export type ContractVersion = typeof contractVersions.$inferSelect;
export type NewContractVersion = typeof contractVersions.$inferInsert;

export type ContractDocument = typeof contractDocuments.$inferSelect;
export type NewContractDocument = typeof contractDocuments.$inferInsert;

export type ContractMetadata = typeof contractMetadata.$inferSelect;
export type NewContractMetadata = typeof contractMetadata.$inferInsert;

export type ContractRelationship = typeof contractRelationships.$inferSelect;
export type NewContractRelationship = typeof contractRelationships.$inferInsert;

export type ContractParty = typeof contractParties.$inferSelect;
export type NewContractParty = typeof contractParties.$inferInsert;

export type ContractTerm = typeof contractTerms.$inferSelect;
export type NewContractTerm = typeof contractTerms.$inferInsert;

// ----------------------------------------------------------------------------
// 10. Contract Intakes (Inbound Email & Forwarded File Ingestion Pipeline)
// ----------------------------------------------------------------------------

export const contractIntakes = pgTable(
  'contract_intakes',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    intakeNumber: varchar('intake_number', { length: 50 }).notNull(), // e.g., "INTK-2026-0001"
    inboundEmail: varchar('inbound_email', { length: 255 }).notNull(), // Organization forwarding inbox alias
    senderEmail: varchar('sender_email', { length: 255 }).notNull(),
    senderName: varchar('sender_name', { length: 255 }),
    subject: varchar('subject', { length: 500 }).notNull(),
    rawEmailBody: text('raw_email_body'),
    attachments: jsonb('attachments').default([]).notNull(), // [{ fileName, mimeType, sizeBytes, storageKey, sha256 }]
    status: varchar('status', { length: 50 }).default('pending').notNull(), // 'pending', 'processing_ocr', 'ai_extracted', 'converted_to_draft', 'rejected'
    extractedMetadata: jsonb('extracted_metadata').default({}).notNull(),
    convertedAgreementId: uuid('converted_agreement_id')
      .references(() => agreements.id, { onDelete: 'set null' }),
    processedAt: timestamp('processed_at', { withTimezone: true }),
    errorMessage: text('error_message'),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('contract_intakes_org_id_idx').on(table.organizationId),
    index('contract_intakes_converted_agr_idx').on(table.convertedAgreementId),
    index('contract_intakes_status_idx').on(table.status),
    index('contract_intakes_sender_idx').on(table.senderEmail),
    uniqueIndex('contract_intakes_org_number_unique').on(table.organizationId, table.intakeNumber),
  ]
);

export const contractIntakesRelations = relations(contractIntakes, ({ one }) => ({
  organization: one(organizations, {
    fields: [contractIntakes.organizationId],
    references: [organizations.id],
  }),
  convertedAgreement: one(agreements, {
    fields: [contractIntakes.convertedAgreementId],
    references: [agreements.id],
  }),
}));

export type ContractIntake = typeof contractIntakes.$inferSelect;
export type NewContractIntake = typeof contractIntakes.$inferInsert;


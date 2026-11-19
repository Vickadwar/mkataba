/**
 * ============================================================================
 * DOMAIN: Enterprise Governance, Delegation of Authority & Audit Certificates
 * FILE: src/db/schema/governance.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * Global enterprise operations require strict compliance with financial controls
 * (SOX, internal Delegation of Authority rules, and international digital signature acts).
 * 
 * This domain manages:
 * 1. Out-of-Office Approver Delegations (proxy signers when managers are on leave).
 * 2. Delegation of Authority (DoA) Financial Spending Matrices.
 * 3. Legally Defensible E-Signature Certificates of Completion (ESIGN / eIDAS).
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
import { primaryKeyId, timestamps, softDelete, monetary } from './helpers';
import { organizations, users, departments } from './core';
import { agreements } from './agreements';

// ----------------------------------------------------------------------------
// 1. Approval Delegations (Out-of-Office & Acting Proxy Authority)
// ----------------------------------------------------------------------------

export const approvalDelegations = pgTable(
  'approval_delegations',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    delegatorId: uuid('delegator_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(), // The user stepping away (e.g. VP on annual leave)
    delegateId: uuid('delegate_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(), // The acting proxy with delegated authority
    startDate: timestamp('start_date', { withTimezone: true }).notNull(),
    endDate: timestamp('end_date', { withTimezone: true }).notNull(),
    maxApprovalLimit: monetary('max_approval_limit'), // Optional spend cap for proxy
    reason: text('reason'),
    isActive: boolean('is_active').default(true).notNull(),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('approval_delegations_org_id_idx').on(table.organizationId),
    index('approval_delegations_delegator_idx').on(table.delegatorId),
    index('approval_delegations_delegate_idx').on(table.delegateId),
    index('approval_delegations_dates_idx').on(table.startDate, table.endDate),
  ]
);

// ----------------------------------------------------------------------------
// 2. Delegation of Authority Matrix (DoA Financial Thresholds)
// ----------------------------------------------------------------------------

export const delegationOfAuthorityMatrix = pgTable(
  'delegation_of_authority_matrix',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    departmentId: uuid('department_id')
      .references(() => departments.id, { onDelete: 'cascade' }), // Nullable for company-wide limits
    roleName: varchar('role_name', { length: 100 }).notNull(), // e.g. "Department Head", "VP", "CFO", "CEO"
    currencyCode: varchar('currency_code', { length: 10 }).default('USD').notNull(),
    minAmount: monetary('min_amount').default('0.0000').notNull(),
    maxAmount: monetary('max_amount'), // Null indicates unlimited signing capacity (e.g. Board/CEO)
    requiresDualApproval: boolean('requires_dual_approval').default(false).notNull(), // Four-eyes principle
    notes: text('notes'),
    ...timestamps,
  },
  (table) => [
    index('doa_matrix_org_id_idx').on(table.organizationId),
    index('doa_matrix_dept_id_idx').on(table.departmentId),
    index('doa_matrix_role_idx').on(table.roleName),
  ]
);

// ----------------------------------------------------------------------------
// 3. Signature Audit Certificates (Legally Sealed Evidentiary Package)
// ----------------------------------------------------------------------------

export const signatureAuditCertificates = pgTable(
  'signature_audit_certificates',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    agreementId: uuid('agreement_id')
      .references(() => agreements.id, { onDelete: 'cascade' })
      .notNull(),
    certificateNumber: varchar('certificate_number', { length: 100 }).notNull(), // e.g. "CERT-2026-MK-88412"
    certificatePdfUrl: text('certificate_pdf_url').notNull(),
    merkleRootHash: varchar('merkle_root_hash', { length: 128 }).notNull(), // Tamper-evident Merkle tree root hash
    totalSigners: integer('total_signers').notNull(),
    complianceStandards: jsonb('compliance_standards').default(['ESIGN', 'UETA', 'eIDAS']).notNull(),
    completedAt: timestamp('completed_at', { withTimezone: true }).defaultNow().notNull(),
    ...timestamps,
  },
  (table) => [
    index('sig_audit_certs_org_id_idx').on(table.organizationId),
    index('sig_audit_certs_agreement_id_idx').on(table.agreementId),
    uniqueIndex('sig_audit_certs_cert_num_unique').on(table.certificateNumber),
    uniqueIndex('sig_audit_certs_hash_unique').on(table.merkleRootHash),
  ]
);

// ----------------------------------------------------------------------------
// Drizzle Relations Definitions
// ----------------------------------------------------------------------------

export const approvalDelegationsRelations = relations(approvalDelegations, ({ one }) => ({
  organization: one(organizations, {
    fields: [approvalDelegations.organizationId],
    references: [organizations.id],
  }),
  delegator: one(users, {
    fields: [approvalDelegations.delegatorId],
    references: [users.id],
    relationName: 'delegator',
  }),
  delegate: one(users, {
    fields: [approvalDelegations.delegateId],
    references: [users.id],
    relationName: 'delegate',
  }),
}));

export const delegationOfAuthorityMatrixRelations = relations(delegationOfAuthorityMatrix, ({ one }) => ({
  organization: one(organizations, {
    fields: [delegationOfAuthorityMatrix.organizationId],
    references: [organizations.id],
  }),
  department: one(departments, {
    fields: [delegationOfAuthorityMatrix.departmentId],
    references: [departments.id],
  }),
}));

export const signatureAuditCertificatesRelations = relations(signatureAuditCertificates, ({ one }) => ({
  organization: one(organizations, {
    fields: [signatureAuditCertificates.organizationId],
    references: [organizations.id],
  }),
  agreement: one(agreements, {
    fields: [signatureAuditCertificates.agreementId],
    references: [agreements.id],
  }),
}));

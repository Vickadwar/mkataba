/**
 * ============================================================================
 * DOMAIN: 10-Stage Contract Lifecycle Enterprise Extensions
 * FILE: src/db/schema/lifecycle.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * An enterprise Contract Lifecycle Management (CLM) platform must handle all 10 stages:
 * 1. Contract Initiation (multi-channel ingestion, batch migrations)
 * 2. Negotiation (presence locks, MS Word sync, counterparty magic links, diffing)
 * 3. Creation (conditional clause assembly, multi-doc packages, clause dependencies)
 * 4. Review & Approval (quorum consensus, escalation SLAs, zero-deviation bypasses)
 * 5. Contract Execution (pixel field coordinates, multi-factor verification, witnesses)
 * 6. Monitoring (SLA incidents, penalty rebate offsets, deliverable sign-offs)
 * 7. Amendments (first-class amendment entities, consolidated time-travel text)
 * 8. Renewal or Termination (CPI inflation indexation, offboarding checklists)
 * 9. Compliance (sanctions/PEP screening, statutory Kenyan checklists, COIs)
 * 10. Performance & Storage (value leakage, vendor scorecards, legal holds, retention)
 */

import {
  pgTable,
  uuid,
  varchar,
  text,
  boolean,
  integer,
  numeric,
  jsonb,
  timestamp,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { primaryKeyId, timestamps, softDelete, monetary } from './helpers';
import { organizations, users } from './core';
import { companies } from './parties';
import { agreements, contractDocuments, contractTypes } from './agreements';
import { templates, clauses, clauseVariants } from './templates';
import { drafts } from './authoring';
import { workflowSteps, signatures, esignEnvelopes, signers } from './workflows';
import { slas, deliverables, invoices, renewals } from './obligations';

// ============================================================================
// STAGE 1: CONTRACT INITIATION (INGESTION & INTAKE)
// ============================================================================

export const contractIngestionSources = pgTable(
  'contract_ingestion_sources',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    sourceType: varchar('source_type', { length: 50 }).notNull(), // 'direct_upload', 'email_inbound', 'cloud_sync', 'erp_crm_push', 'form_requisition', 'scanned_batch', 'api_endpoint'
    name: varchar('name', { length: 255 }).notNull(),
    externalReference: varchar('external_reference', { length: 255 }), // e.g. Salesforce Opp ID, email Message-ID, S3 bucket key
    senderEmail: varchar('sender_email', { length: 255 }),
    senderIp: varchar('sender_ip', { length: 64 }),
    rawPayload: jsonb('raw_payload').default({}),
    status: varchar('status', { length: 50 }).default('active').notNull(),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('ingestion_sources_org_id_idx').on(table.organizationId),
    index('ingestion_sources_type_idx').on(table.sourceType),
    index('ingestion_sources_sender_email_idx').on(table.senderEmail),
  ]
);

export const ingestionBatchJobs = pgTable(
  'ingestion_batch_jobs',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    batchName: varchar('batch_name', { length: 255 }).notNull(),
    totalFiles: integer('total_files').default(0).notNull(),
    processedFiles: integer('processed_files').default(0).notNull(),
    failedFiles: integer('failed_files').default(0).notNull(),
    status: varchar('status', { length: 50 }).default('queued').notNull(), // 'queued', 'processing', 'completed', 'partial_failure', 'failed'
    errorSummary: jsonb('error_summary').default([]),
    createdBy: uuid('created_by').references(() => users.id, { onDelete: 'set null' }),
    ...timestamps,
  },
  (table) => [
    index('ingestion_batches_org_id_idx').on(table.organizationId),
    index('ingestion_batches_status_idx').on(table.status),
    index('ingestion_batches_created_by_idx').on(table.createdBy),
  ]
);

// ============================================================================
// STAGE 2: NEGOTIATION (COLLABORATION, TOOLS & INTEGRATIONS)
// ============================================================================

export const draftCollaborativeSessions = pgTable(
  'draft_collaborative_sessions',
  {
    id: primaryKeyId(),
    draftId: uuid('draft_id')
      .references(() => drafts.id, { onDelete: 'cascade' })
      .notNull(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    activeSectionId: uuid('active_section_id'),
    cursorPosition: jsonb('cursor_position'),
    isLocked: boolean('is_locked').default(false).notNull(),
    lastHeartbeatAt: timestamp('last_heartbeat_at', { withTimezone: true }).defaultNow().notNull(),
    ...timestamps,
  },
  (table) => [
    index('draft_collab_draft_id_idx').on(table.draftId),
    index('draft_collab_user_id_idx').on(table.userId),
    index('draft_collab_heartbeat_idx').on(table.lastHeartbeatAt),
  ]
);

export const wordAddinSyncSessions = pgTable(
  'word_addin_sync_sessions',
  {
    id: primaryKeyId(),
    draftId: uuid('draft_id')
      .references(() => drafts.id, { onDelete: 'cascade' })
      .notNull(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    checkoutToken: varchar('checkout_token', { length: 128 }).notNull(),
    wordVersionNumber: integer('word_version_number').default(1).notNull(),
    status: varchar('status', { length: 50 }).default('checked_out').notNull(), // 'checked_out', 'syncing', 'merged', 'conflict_detected', 'abandoned'
    baseDocxHash: varchar('base_docx_hash', { length: 128 }).notNull(),
    latestDocxUrl: text('latest_docx_url'),
    changeLog: jsonb('change_log').default([]),
    lastSyncedAt: timestamp('last_synced_at', { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('word_sync_token_unique').on(table.checkoutToken),
    index('word_sync_draft_id_idx').on(table.draftId),
    index('word_sync_user_id_idx').on(table.userId),
  ]
);

export const counterpartyGuestAccessTokens = pgTable(
  'counterparty_guest_access_tokens',
  {
    id: primaryKeyId(),
    agreementId: uuid('agreement_id')
      .references(() => agreements.id, { onDelete: 'cascade' })
      .notNull(),
    draftId: uuid('draft_id')
      .references(() => drafts.id, { onDelete: 'cascade' }),
    token: varchar('token', { length: 255 }).notNull(),
    counterpartyEmail: varchar('counterparty_email', { length: 255 }).notNull(),
    counterpartyName: varchar('counterparty_name', { length: 255 }).notNull(),
    role: varchar('role', { length: 50 }).default('negotiator').notNull(), // 'negotiator', 'viewer', 'approver'
    passcodeHash: varchar('passcode_hash', { length: 128 }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    allowedIpRange: varchar('allowed_ip_range', { length: 100 }),
    lastAccessedAt: timestamp('last_accessed_at', { withTimezone: true }),
    accessCount: integer('access_count').default(0).notNull(),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    uniqueIndex('counterparty_token_unique').on(table.token),
    index('counterparty_token_agreement_idx').on(table.agreementId),
    index('counterparty_token_draft_id_idx').on(table.draftId),
    index('counterparty_token_email_idx').on(table.counterpartyEmail),
  ]
);

export const contractDiffRuns = pgTable(
  'contract_diff_runs',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    agreementId: uuid('agreement_id')
      .references(() => agreements.id, { onDelete: 'cascade' }),
    baseDocumentId: uuid('base_document_id')
      .references(() => contractDocuments.id, { onDelete: 'cascade' })
      .notNull(),
    targetDocumentId: uuid('target_document_id')
      .references(() => contractDocuments.id, { onDelete: 'cascade' })
      .notNull(),
    diffSummary: jsonb('diff_summary').default({ additions: 0, deletions: 0, modifications: 0 }).notNull(),
    diffTree: jsonb('diff_tree').default({}).notNull(),
    status: varchar('status', { length: 50 }).default('ready').notNull(),
    comparedBy: uuid('compared_by').references(() => users.id, { onDelete: 'set null' }),
    ...timestamps,
  },
  (table) => [
    index('diff_runs_org_id_idx').on(table.organizationId),
    index('diff_runs_agreement_id_idx').on(table.agreementId),
    index('diff_runs_target_doc_idx').on(table.targetDocumentId),
    index('diff_runs_compared_by_idx').on(table.comparedBy),
    index('diff_runs_docs_idx').on(table.baseDocumentId, table.targetDocumentId),
  ]
);

// ============================================================================
// STAGE 3: CREATION (ENTERPRISE AUTHORING & CONDITIONAL ASSEMBLY)
// ============================================================================

export const templateConditionalRules = pgTable(
  'template_conditional_rules',
  {
    id: primaryKeyId(),
    templateId: uuid('template_id')
      .references(() => templates.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    condition: jsonb('condition').notNull(), // e.g. { field: "contract_value", operator: ">", value: 10000000, currency: "KES" }
    targetClauseId: uuid('target_clause_id')
      .references(() => clauses.id, { onDelete: 'cascade' })
      .notNull(),
    action: varchar('action', { length: 50 }).default('insert').notNull(), // 'insert', 'remove', 'replace_with_variant'
    variantId: uuid('variant_id')
      .references(() => clauseVariants.id, { onDelete: 'set null' }),
    order: integer('order').default(1).notNull(),
    isActive: boolean('is_active').default(true).notNull(),
    ...timestamps,
  },
  (table) => [
    index('tpl_cond_rules_template_id_idx').on(table.templateId),
    index('tpl_cond_rules_clause_id_idx').on(table.targetClauseId),
    index('tpl_cond_rules_variant_id_idx').on(table.variantId),
  ]
);

export const contractPackages = pgTable(
  'contract_packages',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 255 }).notNull(), // e.g. "Enterprise Customer Bundle (MSA + SOW + DPA + SLA)"
    description: text('description'),
    primaryAgreementId: uuid('primary_agreement_id')
      .references(() => agreements.id, { onDelete: 'set null' }),
    packageStatus: varchar('package_status', { length: 50 }).default('draft').notNull(),
    documentsMetadata: jsonb('documents_metadata').default([]).notNull(),
    createdBy: uuid('created_by').references(() => users.id, { onDelete: 'set null' }),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('contract_packages_org_id_idx').on(table.organizationId),
    index('contract_packages_primary_idx').on(table.primaryAgreementId),
    index('contract_packages_created_by_idx').on(table.createdBy),
  ]
);

export const clauseDependencies = pgTable(
  'clause_dependencies',
  {
    id: primaryKeyId(),
    clauseId: uuid('clause_id')
      .references(() => clauses.id, { onDelete: 'cascade' })
      .notNull(),
    dependentClauseId: uuid('dependent_clause_id')
      .references(() => clauses.id, { onDelete: 'cascade' })
      .notNull(),
    dependencyType: varchar('dependency_type', { length: 50 }).notNull(), // 'requires', 'conflicts_with', 'supersedes'
    explanation: text('explanation'),
    ...timestamps,
  },
  (table) => [
    index('clause_deps_clause_id_idx').on(table.clauseId),
    index('clause_deps_dep_clause_id_idx').on(table.dependentClauseId),
    uniqueIndex('clause_deps_unique_pair').on(table.clauseId, table.dependentClauseId, table.dependencyType),
  ]
);

// ============================================================================
// STAGE 4: REVIEW & APPROVAL (GOVERNANCE & QUORUM WORKFLOWS)
// ============================================================================

export const approvalQuorums = pgTable(
  'approval_quorums',
  {
    id: primaryKeyId(),
    stepId: uuid('step_id')
      .references(() => workflowSteps.id, { onDelete: 'cascade' })
      .notNull(),
    requiredApprovalsCount: integer('required_approvals_count').default(1).notNull(), // e.g. 2 of 3
    totalEligibleApprovers: integer('total_eligible_approvers').notNull(),
    ruleType: varchar('rule_type', { length: 50 }).default('majority').notNull(), // 'unanimous', 'majority', 'any_single', 'weighted'
    ...timestamps,
  },
  (table) => [
    index('approval_quorums_step_id_idx').on(table.stepId),
  ]
);

export const approvalEscalationRules = pgTable(
  'approval_escalation_rules',
  {
    id: primaryKeyId(),
    stepId: uuid('step_id')
      .references(() => workflowSteps.id, { onDelete: 'cascade' })
      .notNull(),
    timeoutHours: integer('timeout_hours').default(48).notNull(),
    escalateToUserId: uuid('escalate_to_user_id')
      .references(() => users.id, { onDelete: 'set null' }),
    actionOnTimeout: varchar('action_on_timeout', { length: 50 }).default('escalate').notNull(), // 'escalate', 'auto_approve_low_risk', 'reassign_manager'
    ...timestamps,
  },
  (table) => [
    index('approval_escalations_step_id_idx').on(table.stepId),
    index('approval_escalations_user_idx').on(table.escalateToUserId),
  ]
);

export const approvalBypassRules = pgTable(
  'approval_bypass_rules',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    maxValue: monetary('max_value'),
    requireStandardTemplateOnly: boolean('require_standard_template_only').default(true).notNull(),
    allowedRedlineCount: integer('allowed_redline_count').default(0).notNull(),
    isActive: boolean('is_active').default(true).notNull(),
    ...timestamps,
  },
  (table) => [
    index('approval_bypass_org_id_idx').on(table.organizationId),
  ]
);

// ============================================================================
// STAGE 5: CONTRACT EXECUTION (SIGNATURES, WITNESSES & VERIFICATION)
// ============================================================================

export const esignFields = pgTable(
  'esign_fields',
  {
    id: primaryKeyId(),
    envelopeId: uuid('envelope_id')
      .references(() => esignEnvelopes.id, { onDelete: 'cascade' })
      .notNull(),
    signerId: uuid('signer_id')
      .references(() => signers.id, { onDelete: 'cascade' })
      .notNull(),
    fieldType: varchar('field_type', { length: 50 }).default('signature').notNull(), // 'signature', 'initials', 'date_signed', 'text_field', 'checkbox', 'stamp', 'company_seal'
    pageNumber: integer('page_number').notNull(),
    xPosition: numeric('x_position', { precision: 8, scale: 4 }).notNull(), // Percentage 0-100 or pt
    yPosition: numeric('y_position', { precision: 8, scale: 4 }).notNull(),
    width: numeric('width', { precision: 8, scale: 4 }).default('120.0000').notNull(),
    height: numeric('height', { precision: 8, scale: 4 }).default('40.0000').notNull(),
    isRequired: boolean('is_required').default(true).notNull(),
    fieldValue: text('field_value'),
    ...timestamps,
  },
  (table) => [
    index('esign_fields_envelope_id_idx').on(table.envelopeId),
    index('esign_fields_signer_id_idx').on(table.signerId),
  ]
);

export const signerVerificationFactors = pgTable(
  'signer_verification_factors',
  {
    id: primaryKeyId(),
    signerId: uuid('signer_id')
      .references(() => signers.id, { onDelete: 'cascade' })
      .notNull(),
    method: varchar('method', { length: 50 }).notNull(), // 'sms_otp', 'email_otp', 'national_id_check', 'kra_pin_validation', 'biometric_hash'
    identifier: varchar('identifier', { length: 255 }).notNull(),
    verificationStatus: varchar('verification_status', { length: 50 }).default('pending').notNull(),
    verifiedAt: timestamp('verified_at', { withTimezone: true }),
    verificationMetadata: jsonb('verification_metadata').default({}),
    ...timestamps,
  },
  (table) => [
    index('signer_verifications_signer_id_idx').on(table.signerId),
    index('signer_verifications_status_idx').on(table.verificationStatus),
  ]
);

export const signatureWitnesses = pgTable(
  'signature_witnesses',
  {
    id: primaryKeyId(),
    signatureId: uuid('signature_id')
      .references(() => signatures.id, { onDelete: 'cascade' })
      .notNull(),
    witnessName: varchar('witness_name', { length: 255 }).notNull(),
    witnessEmail: varchar('witness_email', { length: 255 }).notNull(),
    witnessPhone: varchar('witness_phone', { length: 50 }),
    witnessIdNumber: varchar('witness_id_number', { length: 100 }), // National ID / Passport #
    witnessOccupation: varchar('witness_occupation', { length: 150 }), // e.g. "Advocate of the High Court of Kenya"
    witnessSignatureData: text('witness_signature_data'),
    signedAt: timestamp('signed_at', { withTimezone: true }),
    ipAddress: varchar('ip_address', { length: 64 }),
    ...timestamps,
  },
  (table) => [
    index('sig_witnesses_sig_id_idx').on(table.signatureId),
  ]
);

// ============================================================================
// STAGE 6: POST-EXECUTION MONITORING (SLAS & ACCEPTANCES)
// ============================================================================

export const slaIncidents = pgTable(
  'sla_incidents',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    slaId: uuid('sla_id')
      .references(() => slas.id, { onDelete: 'cascade' })
      .notNull(),
    incidentTitle: varchar('incident_title', { length: 255 }).notNull(),
    severity: varchar('severity', { length: 50 }).default('major').notNull(), // 'minor', 'major', 'critical', 'outage'
    startTime: timestamp('start_time', { withTimezone: true }).notNull(),
    endTime: timestamp('end_time', { withTimezone: true }),
    downtimeMinutes: integer('downtime_minutes').default(0).notNull(),
    calculatedServiceCredit: monetary('calculated_service_credit'),
    currency: varchar('currency', { length: 10 }).default('KES').notNull(),
    status: varchar('status', { length: 50 }).default('logged').notNull(), // 'logged', 'credit_calculated', 'applied_to_invoice', 'disputed', 'waived'
    appliedInvoiceId: uuid('applied_invoice_id')
      .references(() => invoices.id, { onDelete: 'set null' }),
    ...timestamps,
  },
  (table) => [
    index('sla_incidents_org_id_idx').on(table.organizationId),
    index('sla_incidents_sla_id_idx').on(table.slaId),
    index('sla_incidents_status_idx').on(table.status),
    index('sla_incidents_invoice_id_idx').on(table.appliedInvoiceId),
  ]
);

export const deliverableAcceptances = pgTable(
  'deliverable_acceptances',
  {
    id: primaryKeyId(),
    deliverableId: uuid('deliverable_id')
      .references(() => deliverables.id, { onDelete: 'cascade' })
      .notNull(),
    acceptedBy: uuid('accepted_by').references(() => users.id, { onDelete: 'set null' }),
    isApproved: boolean('is_approved').default(false).notNull(),
    certificateUrl: text('certificate_url'), // PDF Acceptance Certificate
    notes: text('notes'),
    acceptedAt: timestamp('accepted_at', { withTimezone: true }),
    releasesPayment: boolean('releases_payment').default(true).notNull(),
    ...timestamps,
  },
  (table) => [
    index('deliv_accept_deliv_id_idx').on(table.deliverableId),
    index('deliv_accept_accepted_by_idx').on(table.acceptedBy),
  ]
);

// ============================================================================
// STAGE 7: AMENDMENTS (LIFECYCLE LINEAGE & CLAUSE ACTIONS)
// ============================================================================

export const contractAmendments = pgTable(
  'contract_amendments',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    agreementId: uuid('agreement_id')
      .references(() => agreements.id, { onDelete: 'cascade' })
      .notNull(),
    amendmentNumber: integer('amendment_number').notNull(), // 1, 2, 3
    title: varchar('title', { length: 255 }).notNull(),
    amendmentType: varchar('amendment_type', { length: 50 }).default('price_adjustment').notNull(),
    effectiveDate: timestamp('effective_date', { withTimezone: true }).notNull(),
    summaryOfChanges: text('summary_of_changes').notNull(),
    consolidatedAgreementDocumentId: uuid('consolidated_agreement_document_id')
      .references(() => contractDocuments.id, { onDelete: 'set null' }),
    status: varchar('status', { length: 50 }).default('draft').notNull(),
    createdBy: uuid('created_by').references(() => users.id, { onDelete: 'set null' }),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('amendments_org_id_idx').on(table.organizationId),
    index('amendments_agreement_id_idx').on(table.agreementId),
    index('amendments_doc_id_idx').on(table.consolidatedAgreementDocumentId),
    index('amendments_created_by_idx').on(table.createdBy),
    uniqueIndex('amendments_agreement_num_unique').on(table.agreementId, table.amendmentNumber),
  ]
);

export const amendmentClauseActions = pgTable(
  'amendment_clause_actions',
  {
    id: primaryKeyId(),
    amendmentId: uuid('amendment_id')
      .references(() => contractAmendments.id, { onDelete: 'cascade' })
      .notNull(),
    action: varchar('action', { length: 50 }).notNull(), // 'amend', 'add', 'delete', 'replace'
    targetClauseId: uuid('target_clause_id')
      .references(() => clauses.id, { onDelete: 'set null' }),
    replacementClauseContent: text('replacement_clause_content'),
    reason: text('reason'),
    order: integer('order').default(1).notNull(),
    ...timestamps,
  },
  (table) => [
    index('amendment_actions_amend_id_idx').on(table.amendmentId),
    index('amendment_actions_clause_id_idx').on(table.targetClauseId),
  ]
);

// ============================================================================
// STAGE 8: RENEWAL OR TERMINATION (INNOVATIVE LIFESPAN CONTROLS)
// ============================================================================

export const priceIndexations = pgTable(
  'price_indexations',
  {
    id: primaryKeyId(),
    agreementId: uuid('agreement_id')
      .references(() => agreements.id, { onDelete: 'cascade' })
      .notNull(),
    benchmarkIndex: varchar('benchmark_index', { length: 100 }).default('Kenya CPI').notNull(),
    percentageAdjustment: numeric('percentage_adjustment', { precision: 6, scale: 3 }).notNull(), // e.g. 5.250%
    floorPercentage: numeric('floor_percentage', { precision: 6, scale: 3 }).default('0.000').notNull(),
    capPercentage: numeric('cap_percentage', { precision: 6, scale: 3 }).default('10.000').notNull(),
    previousValue: monetary('previous_value').notNull(),
    adjustedValue: monetary('adjusted_value').notNull(),
    effectiveDate: timestamp('effective_date', { withTimezone: true }).notNull(),
    ...timestamps,
  },
  (table) => [
    index('price_index_agreement_id_idx').on(table.agreementId),
  ]
);

export const renewalDecisionRecords = pgTable(
  'renewal_decision_records',
  {
    id: primaryKeyId(),
    renewalId: uuid('renewal_id')
      .references(() => renewals.id, { onDelete: 'cascade' })
      .notNull(),
    decisionIntent: varchar('decision_intent', { length: 50 }).default('pending_review').notNull(), // 'renew_as_is', 'renew_with_renegotiation', 'terminate_at_expiry', 'opt_out_auto_renewal'
    decisionDeadline: timestamp('decision_deadline', { withTimezone: true }).notNull(),
    optOutCutoffDate: timestamp('opt_out_cutoff_date', { withTimezone: true }).notNull(),
    decidedBy: uuid('decided_by').references(() => users.id, { onDelete: 'set null' }),
    rationale: text('rationale'),
    decidedAt: timestamp('decided_at', { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    index('renewal_decisions_renewal_id_idx').on(table.renewalId),
    index('renewal_decisions_intent_idx').on(table.decisionIntent),
    index('renewal_decisions_decided_by_idx').on(table.decidedBy),
  ]
);

export const terminationProtocols = pgTable(
  'termination_protocols',
  {
    id: primaryKeyId(),
    agreementId: uuid('agreement_id')
      .references(() => agreements.id, { onDelete: 'cascade' })
      .notNull(),
    terminationType: varchar('termination_type', { length: 50 }).notNull(), // 'for_cause', 'for_convenience', 'mutual_agreement', 'expiry'
    effectiveTerminationDate: timestamp('effective_termination_date', { withTimezone: true }).notNull(),
    noticePeriodObservedDays: integer('notice_period_observed_days').notNull(),
    dataDestructionCertified: boolean('data_destruction_certified').default(false).notNull(),
    dataDestructionCertificateUrl: text('data_destruction_certificate_url'),
    equipmentReturned: boolean('equipment_returned').default(false).notNull(),
    postTerminationSurvivalAudited: boolean('post_termination_survival_audited').default(false).notNull(), // NDA survival verified
    finalSettlementDeedSigned: boolean('final_settlement_deed_signed').default(false).notNull(),
    conductedBy: uuid('conducted_by').references(() => users.id, { onDelete: 'set null' }),
    ...timestamps,
  },
  (table) => [
    index('term_protocols_agreement_id_idx').on(table.agreementId),
    index('term_protocols_conducted_by_idx').on(table.conductedBy),
  ]
);

// ============================================================================
// STAGE 9: COMPLIANCE & RISK ASSURANCE
// ============================================================================

export const complianceScreenings = pgTable(
  'compliance_screenings',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    counterpartyId: uuid('counterparty_id')
      .references(() => companies.id, { onDelete: 'cascade' })
      .notNull(),
    screeningType: varchar('screening_type', { length: 50 }).notNull(), // 'sanctions_un_ofac', 'pep_check', 'adverse_media', 'local_regulator_kenya_frc'
    status: varchar('status', { length: 50 }).default('pending').notNull(), // 'pending', 'cleared', 'flagged_match', 'false_positive', 'escalated'
    matchedEntities: jsonb('matched_entities').default([]),
    clearedBy: uuid('cleared_by').references(() => users.id, { onDelete: 'set null' }),
    clearedAt: timestamp('cleared_at', { withTimezone: true }),
    nextReviewDate: timestamp('next_review_date', { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    index('compliance_screen_org_id_idx').on(table.organizationId),
    index('compliance_screen_counterparty_idx').on(table.counterpartyId),
    index('compliance_screen_status_idx').on(table.status),
    index('compliance_screen_cleared_by_idx').on(table.clearedBy),
  ]
);

export const complianceStatutoryChecklists = pgTable(
  'compliance_statutory_checklists',
  {
    id: primaryKeyId(),
    agreementId: uuid('agreement_id')
      .references(() => agreements.id, { onDelete: 'cascade' })
      .notNull(),
    framework: varchar('framework', { length: 100 }).notNull(), // 'Kenya Data Protection Act 2019', 'Employment Act 2007', 'Bribery Act 2016', 'GDPR'
    checklistData: jsonb('checklist_data').default([]).notNull(), // Array of { requirement, verified: boolean, clauseReference: string, comments: string }
    complianceScore: integer('compliance_score').default(100).notNull(),
    auditedBy: uuid('audited_by').references(() => users.id, { onDelete: 'set null' }),
    auditedAt: timestamp('audited_at', { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    index('statutory_checklists_agreement_idx').on(table.agreementId),
    index('statutory_checklists_framework_idx').on(table.framework),
    index('statutory_checklists_audited_by_idx').on(table.auditedBy),
  ]
);

export const contractCertificatesOfInsurance = pgTable(
  'contract_certificates_of_insurance',
  {
    id: primaryKeyId(),
    agreementId: uuid('agreement_id')
      .references(() => agreements.id, { onDelete: 'cascade' })
      .notNull(),
    insurerName: varchar('insurer_name', { length: 255 }).notNull(),
    policyNumber: varchar('policy_number', { length: 150 }).notNull(),
    coverageType: varchar('coverage_type', { length: 100 }).notNull(), // 'Commercial General Liability', 'Professional Indemnity', 'Cyber Risk'
    coverageAmount: monetary('coverage_amount').notNull(),
    currency: varchar('currency', { length: 10 }).default('KES').notNull(),
    expirationDate: timestamp('expiration_date', { withTimezone: true }).notNull(),
    documentUrl: text('document_url'),
    isVerified: boolean('is_verified').default(false).notNull(),
    ...timestamps,
  },
  (table) => [
    index('coi_agreement_id_idx').on(table.agreementId),
    index('coi_expiration_date_idx').on(table.expirationDate),
  ]
);

// ============================================================================
// STAGE 10: PERFORMANCE EVALUATION & STORAGE
// ============================================================================

export const vendorPerformanceScorecards = pgTable(
  'vendor_performance_scorecards',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    counterpartyId: uuid('counterparty_id')
      .references(() => companies.id, { onDelete: 'cascade' })
      .notNull(),
    agreementId: uuid('agreement_id')
      .references(() => agreements.id, { onDelete: 'set null' }),
    evaluationPeriod: varchar('evaluation_period', { length: 50 }).notNull(), // 'Q1 2026', 'Annual 2026'
    qualityScore: numeric('quality_score', { precision: 5, scale: 2 }).notNull(), // 0.00 - 100.00
    timelinessScore: numeric('timeliness_score', { precision: 5, scale: 2 }).notNull(),
    slaAdherenceScore: numeric('sla_adherence_score', { precision: 5, scale: 2 }).notNull(),
    commercialResponsivenessScore: numeric('commercial_responsiveness_score', { precision: 5, scale: 2 }).notNull(),
    overallRating: numeric('overall_rating', { precision: 5, scale: 2 }).notNull(),
    evaluatorId: uuid('evaluator_id').references(() => users.id, { onDelete: 'set null' }),
    notes: text('notes'),
    ...timestamps,
  },
  (table) => [
    index('vendor_scorecards_org_id_idx').on(table.organizationId),
    index('vendor_scorecards_counterparty_idx').on(table.counterpartyId),
    index('vendor_scorecards_agreement_id_idx').on(table.agreementId),
    index('vendor_scorecards_evaluator_id_idx').on(table.evaluatorId),
  ]
);

export const contractFinancialLeakage = pgTable(
  'contract_financial_leakage',
  {
    id: primaryKeyId(),
    agreementId: uuid('agreement_id')
      .references(() => agreements.id, { onDelete: 'cascade' })
      .notNull(),
    committedSpend: monetary('committed_spend').notNull(),
    actualSpend: monetary('actual_spend').default('0.0000').notNull(),
    unclaimedSlaCredits: monetary('unclaimed_sla_credits').default('0.0000').notNull(),
    overbilledDiscrepancies: monetary('overbilled_discrepancies').default('0.0000').notNull(),
    totalLeakageAmount: monetary('total_leakage_amount').default('0.0000').notNull(),
    currency: varchar('currency', { length: 10 }).default('KES').notNull(),
    identifiedAt: timestamp('identified_at', { withTimezone: true }).defaultNow().notNull(),
    mitigationStatus: varchar('mitigation_status', { length: 50 }).default('identified').notNull(),
    ...timestamps,
  },
  (table) => [
    index('financial_leakage_agreement_id_idx').on(table.agreementId),
  ]
);

export const legalHolds = pgTable(
  'legal_holds',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    matterName: varchar('matter_name', { length: 255 }).notNull(), // e.g. "KRA Transfer Pricing Audit 2026"
    caseReference: varchar('case_reference', { length: 100 }),
    holdStatus: varchar('hold_status', { length: 50 }).default('active').notNull(), // 'active', 'released', 'pending_review'
    custodianScope: jsonb('custodian_scope').default([]).notNull(), // Users / departments subject to hold
    effectiveDate: timestamp('effective_date', { withTimezone: true }).defaultNow().notNull(),
    releasedAt: timestamp('released_at', { withTimezone: true }),
    instructions: text('instructions').notNull(),
    issuedBy: uuid('issued_by').references(() => users.id, { onDelete: 'set null' }),
    ...timestamps,
  },
  (table) => [
    index('legal_holds_org_id_idx').on(table.organizationId),
    index('legal_holds_status_idx').on(table.holdStatus),
    index('legal_holds_issued_by_idx').on(table.issuedBy),
  ]
);

export const retentionPolicies = pgTable(
  'retention_policies',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    contractTypeId: uuid('contract_type_id')
      .references(() => contractTypes.id, { onDelete: 'cascade' }),
    policyName: varchar('policy_name', { length: 255 }).notNull(),
    retentionYears: integer('retention_years').default(7).notNull(), // Kenyan Companies Act / Tax Procedures Act 7-year rule
    triggerEvent: varchar('trigger_event', { length: 50 }).default('post_termination').notNull(),
    actionOnExpiry: varchar('action_on_expiry', { length: 50 }).default('archive_cold_storage').notNull(), // 'archive_cold_storage', 'certified_purge'
    ...timestamps,
  },
  (table) => [
    index('retention_policies_org_id_idx').on(table.organizationId),
    index('retention_policies_type_id_idx').on(table.contractTypeId),
  ]
);

// ============================================================================
// DRIZZLE RELATIONS DEFINITIONS
// ============================================================================

export const contractIngestionSourcesRelations = relations(contractIngestionSources, ({ one }) => ({
  organization: one(organizations, {
    fields: [contractIngestionSources.organizationId],
    references: [organizations.id],
  }),
}));

export const ingestionBatchJobsRelations = relations(ingestionBatchJobs, ({ one }) => ({
  organization: one(organizations, {
    fields: [ingestionBatchJobs.organizationId],
    references: [organizations.id],
  }),
  creator: one(users, {
    fields: [ingestionBatchJobs.createdBy],
    references: [users.id],
  }),
}));

export const draftCollaborativeSessionsRelations = relations(draftCollaborativeSessions, ({ one }) => ({
  draft: one(drafts, {
    fields: [draftCollaborativeSessions.draftId],
    references: [drafts.id],
  }),
  user: one(users, {
    fields: [draftCollaborativeSessions.userId],
    references: [users.id],
  }),
}));

export const wordAddinSyncSessionsRelations = relations(wordAddinSyncSessions, ({ one }) => ({
  draft: one(drafts, {
    fields: [wordAddinSyncSessions.draftId],
    references: [drafts.id],
  }),
  user: one(users, {
    fields: [wordAddinSyncSessions.userId],
    references: [users.id],
  }),
}));

export const counterpartyGuestAccessTokensRelations = relations(counterpartyGuestAccessTokens, ({ one }) => ({
  agreement: one(agreements, {
    fields: [counterpartyGuestAccessTokens.agreementId],
    references: [agreements.id],
  }),
  draft: one(drafts, {
    fields: [counterpartyGuestAccessTokens.draftId],
    references: [drafts.id],
  }),
}));

export const contractDiffRunsRelations = relations(contractDiffRuns, ({ one }) => ({
  organization: one(organizations, {
    fields: [contractDiffRuns.organizationId],
    references: [organizations.id],
  }),
  agreement: one(agreements, {
    fields: [contractDiffRuns.agreementId],
    references: [agreements.id],
  }),
  baseDocument: one(contractDocuments, {
    fields: [contractDiffRuns.baseDocumentId],
    references: [contractDocuments.id],
  }),
  targetDocument: one(contractDocuments, {
    fields: [contractDiffRuns.targetDocumentId],
    references: [contractDocuments.id],
  }),
}));

export const templateConditionalRulesRelations = relations(templateConditionalRules, ({ one }) => ({
  template: one(templates, {
    fields: [templateConditionalRules.templateId],
    references: [templates.id],
  }),
  targetClause: one(clauses, {
    fields: [templateConditionalRules.targetClauseId],
    references: [clauses.id],
  }),
}));

export const contractPackagesRelations = relations(contractPackages, ({ one }) => ({
  organization: one(organizations, {
    fields: [contractPackages.organizationId],
    references: [organizations.id],
  }),
  primaryAgreement: one(agreements, {
    fields: [contractPackages.primaryAgreementId],
    references: [agreements.id],
  }),
}));

export const esignFieldsRelations = relations(esignFields, ({ one }) => ({
  envelope: one(esignEnvelopes, {
    fields: [esignFields.envelopeId],
    references: [esignEnvelopes.id],
  }),
  signer: one(signers, {
    fields: [esignFields.signerId],
    references: [signers.id],
  }),
}));

export const signerVerificationFactorsRelations = relations(signerVerificationFactors, ({ one }) => ({
  signer: one(signers, {
    fields: [signerVerificationFactors.signerId],
    references: [signers.id],
  }),
}));

export const signatureWitnessesRelations = relations(signatureWitnesses, ({ one }) => ({
  signature: one(signatures, {
    fields: [signatureWitnesses.signatureId],
    references: [signatures.id],
  }),
}));

export const slaIncidentsRelations = relations(slaIncidents, ({ one }) => ({
  organization: one(organizations, {
    fields: [slaIncidents.organizationId],
    references: [organizations.id],
  }),
  sla: one(slas, {
    fields: [slaIncidents.slaId],
    references: [slas.id],
  }),
  appliedInvoice: one(invoices, {
    fields: [slaIncidents.appliedInvoiceId],
    references: [invoices.id],
  }),
}));

export const deliverableAcceptancesRelations = relations(deliverableAcceptances, ({ one }) => ({
  deliverable: one(deliverables, {
    fields: [deliverableAcceptances.deliverableId],
    references: [deliverables.id],
  }),
  approver: one(users, {
    fields: [deliverableAcceptances.acceptedBy],
    references: [users.id],
  }),
}));

export const contractAmendmentsRelations = relations(contractAmendments, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [contractAmendments.organizationId],
    references: [organizations.id],
  }),
  agreement: one(agreements, {
    fields: [contractAmendments.agreementId],
    references: [agreements.id],
  }),
  clauseActions: many(amendmentClauseActions),
}));

export const amendmentClauseActionsRelations = relations(amendmentClauseActions, ({ one }) => ({
  amendment: one(contractAmendments, {
    fields: [amendmentClauseActions.amendmentId],
    references: [contractAmendments.id],
  }),
  targetClause: one(clauses, {
    fields: [amendmentClauseActions.targetClauseId],
    references: [clauses.id],
  }),
}));

export const priceIndexationsRelations = relations(priceIndexations, ({ one }) => ({
  agreement: one(agreements, {
    fields: [priceIndexations.agreementId],
    references: [agreements.id],
  }),
}));

export const renewalDecisionRecordsRelations = relations(renewalDecisionRecords, ({ one }) => ({
  renewal: one(renewals, {
    fields: [renewalDecisionRecords.renewalId],
    references: [renewals.id],
  }),
  decidedByUser: one(users, {
    fields: [renewalDecisionRecords.decidedBy],
    references: [users.id],
  }),
}));

export const terminationProtocolsRelations = relations(terminationProtocols, ({ one }) => ({
  agreement: one(agreements, {
    fields: [terminationProtocols.agreementId],
    references: [agreements.id],
  }),
  officer: one(users, {
    fields: [terminationProtocols.conductedBy],
    references: [users.id],
  }),
}));

export const complianceScreeningsRelations = relations(complianceScreenings, ({ one }) => ({
  organization: one(organizations, {
    fields: [complianceScreenings.organizationId],
    references: [organizations.id],
  }),
  counterparty: one(companies, {
    fields: [complianceScreenings.counterpartyId],
    references: [companies.id],
  }),
}));

export const complianceStatutoryChecklistsRelations = relations(complianceStatutoryChecklists, ({ one }) => ({
  agreement: one(agreements, {
    fields: [complianceStatutoryChecklists.agreementId],
    references: [agreements.id],
  }),
}));

export const contractCertificatesOfInsuranceRelations = relations(contractCertificatesOfInsurance, ({ one }) => ({
  agreement: one(agreements, {
    fields: [contractCertificatesOfInsurance.agreementId],
    references: [agreements.id],
  }),
}));

export const vendorPerformanceScorecardsRelations = relations(vendorPerformanceScorecards, ({ one }) => ({
  organization: one(organizations, {
    fields: [vendorPerformanceScorecards.organizationId],
    references: [organizations.id],
  }),
  counterparty: one(companies, {
    fields: [vendorPerformanceScorecards.counterpartyId],
    references: [companies.id],
  }),
}));

export const contractFinancialLeakageRelations = relations(contractFinancialLeakage, ({ one }) => ({
  agreement: one(agreements, {
    fields: [contractFinancialLeakage.agreementId],
    references: [agreements.id],
  }),
}));

export const legalHoldsRelations = relations(legalHolds, ({ one }) => ({
  organization: one(organizations, {
    fields: [legalHolds.organizationId],
    references: [organizations.id],
  }),
  issuer: one(users, {
    fields: [legalHolds.issuedBy],
    references: [users.id],
  }),
}));

export const retentionPoliciesRelations = relations(retentionPolicies, ({ one }) => ({
  organization: one(organizations, {
    fields: [retentionPolicies.organizationId],
    references: [organizations.id],
  }),
  contractType: one(contractTypes, {
    fields: [retentionPolicies.contractTypeId],
    references: [contractTypes.id],
  }),
}));

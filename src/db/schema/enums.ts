/**
 * ============================================================================
 * DOMAIN: Extensible Constants & Type Aliases
 * FILE: src/db/schema/enums.ts
 * ============================================================================
 * 
 * WHY WE USE CONSTANTS INSTEAD OF HARDCODED POSTGRES pgEnum:
 * In multi-tenant enterprise software, rigid Postgres `pgEnum` types create major
 * architectural roadblocks:
 * 1. Tenants cannot define custom roles (e.g. "Outside Counsel", "VP Procurement EMEA").
 * 2. Altering native Postgres enums requires exclusive DDL table locks that degrade uptime.
 * 3. Tenant A might require custom contract statuses or clause categories that Tenant B does not use.
 * 
 * SOLUTION:
 * We define standard system constants as TypeScript `as const` arrays and provide
 * open union types `(typeof CONSTANT)[number] | (string & {})`.
 * In the database, fields are stored as `varchar(50)` with indexed lookups, giving
 * tenants the freedom to add their own custom values dynamically via settings/RBAC
 * while maintaining 100% type safety and autocompletion for built-in defaults.
 */

// ----------------------------------------------------------------------------
// 1. Core & Identity Constants
// ----------------------------------------------------------------------------

export const DEFAULT_USER_ROLES = [
  'super_admin',
  'admin',
  'legal_counsel',
  'contract_manager',
  'procurement',
  'sales',
  'finance',
  'reviewer',
  'viewer',
  'guest'
] as const;
export type UserRole = (typeof DEFAULT_USER_ROLES)[number] | (string & {});

export const DEFAULT_USER_STATUSES = [
  'active',
  'inactive',
  'invited',
  'suspended'
] as const;
export type UserStatus = (typeof DEFAULT_USER_STATUSES)[number] | (string & {});

export const DEFAULT_GENDERS = [
  'male',
  'female',
  'non_binary',
  'prefer_not_to_say'
] as const;
export type Gender = (typeof DEFAULT_GENDERS)[number] | (string & {});


export const DEFAULT_NOTIFICATION_TYPES = [
  'info',
  'warning',
  'action_required',
  'approval_requested',
  'contract_signed',
  'obligation_due',
  'mention',
  'comment',
  'chat_message',
  'system_alert'
] as const;
export type NotificationType = (typeof DEFAULT_NOTIFICATION_TYPES)[number] | (string & {});

export const NOTIFICATION_CHANNELS = [
  'in_app',
  'email',
  'sms',
  'whatsapp',
  'slack',
  'teams',
  'webhook'
] as const;
export type NotificationChannel = (typeof NOTIFICATION_CHANNELS)[number] | (string & {});

// ----------------------------------------------------------------------------
// 2. Party & Counterparty Constants
// ----------------------------------------------------------------------------

export const DEFAULT_COMPANY_STATUSES = [
  'active',
  'inactive',
  'prospect',
  'vendor',
  'customer',
  'partner',
  'blacklisted'
] as const;
export type CompanyStatus = (typeof DEFAULT_COMPANY_STATUSES)[number] | (string & {});

export const DEFAULT_PARTY_ROLE_TYPES = [
  'customer',
  'vendor',
  'partner',
  'contractor',
  'distributor',
  'reseller',
  'subsidiary',
  'counterparty',
  'other'
] as const;
export type PartyRoleType = (typeof DEFAULT_PARTY_ROLE_TYPES)[number] | (string & {});

// ----------------------------------------------------------------------------
// 3. Agreement Lifecycle Constants
// ----------------------------------------------------------------------------

export const DEFAULT_AGREEMENT_STATUSES = [
  'draft',
  'in_authoring',
  'internal_review',
  'in_negotiation',
  'pending_approval',
  'approved',
  'out_for_signature',
  'partially_signed',
  'fully_signed',
  'active',
  'amended',
  'expired',
  'terminated',
  'cancelled'
] as const;
export type AgreementStatus = (typeof DEFAULT_AGREEMENT_STATUSES)[number] | (string & {});

export const DEFAULT_CONTRACT_RELATIONSHIP_TYPES = [
  'amendment',
  'renewal',
  'addendum',
  'schedule',
  'statement_of_work',
  'exhibit',
  'master_agreement',
  'subcontract'
] as const;
export type ContractRelationshipType = (typeof DEFAULT_CONTRACT_RELATIONSHIP_TYPES)[number] | (string & {});

export const DEFAULT_TERM_TYPES = [
  'initial_term',
  'renewal_term',
  'notice_period',
  'grace_period',
  'cure_period',
  'warranty_period',
  'lock_in_period'
] as const;
export type TermType = (typeof DEFAULT_TERM_TYPES)[number] | (string & {});

// ----------------------------------------------------------------------------
// 4. Templates, Clauses & Playbook Constants
// ----------------------------------------------------------------------------

export const DEFAULT_TEMPLATE_STATUSES = [
  'draft',
  'in_review',
  'active',
  'archived',
  'deprecated'
] as const;
export type TemplateStatus = (typeof DEFAULT_TEMPLATE_STATUSES)[number] | (string & {});

export const DEFAULT_CLAUSE_CATEGORIES = [
  'confidentiality',
  'indemnification',
  'limitation_of_liability',
  'termination',
  'intellectual_property',
  'data_privacy',
  'payment_terms',
  'warranties',
  'governing_law',
  'force_majeure',
  'dispute_resolution',
  'non_compete',
  'other'
] as const;
export type ClauseCategoryType = (typeof DEFAULT_CLAUSE_CATEGORIES)[number] | (string & {});

export const DEFAULT_CLAUSE_STATUSES = [
  'draft',
  'approved',
  'standard',
  'non_standard',
  'deprecated',
  'rejected'
] as const;
export type ClauseStatus = (typeof DEFAULT_CLAUSE_STATUSES)[number] | (string & {});

export const DEFAULT_PLAYBOOK_RULE_TYPES = [
  'mandatory_clause',
  'forbidden_clause',
  'fallback_required',
  'approval_escalation',
  'scoring_penalty'
] as const;
export type PlaybookRuleType = (typeof DEFAULT_PLAYBOOK_RULE_TYPES)[number] | (string & {});

// ----------------------------------------------------------------------------
// 5. Authoring & Negotiation Constants
// ----------------------------------------------------------------------------

export const DEFAULT_DRAFT_STATUSES = [
  'in_progress',
  'locked',
  'ready_for_review',
  'completed',
  'abandoned'
] as const;
export type DraftStatus = (typeof DEFAULT_DRAFT_STATUSES)[number] | (string & {});

export const DEFAULT_REDLINE_STATUSES = [
  'suggested',
  'accepted',
  'rejected',
  'modified'
] as const;
export type RedlineStatus = (typeof DEFAULT_REDLINE_STATUSES)[number] | (string & {});

export const DEFAULT_CHANGE_REQUEST_STATUSES = [
  'pending',
  'under_review',
  'accepted',
  'rejected',
  'withdrawn'
] as const;
export type ChangeRequestStatus = (typeof DEFAULT_CHANGE_REQUEST_STATUSES)[number] | (string & {});

export const DEFAULT_NEGOTIATION_SESSION_STATUSES = [
  'scheduled',
  'active',
  'paused',
  'concluded',
  'aborted'
] as const;
export type NegotiationSessionStatus = (typeof DEFAULT_NEGOTIATION_SESSION_STATUSES)[number] | (string & {});

export const DEFAULT_NEGOTIATION_POSITION_STATUSES = [
  'proposed',
  'accepted',
  'counter_proposed',
  'rejected',
  'conceded'
] as const;
export type NegotiationPositionStatus = (typeof DEFAULT_NEGOTIATION_POSITION_STATUSES)[number] | (string & {});

// ----------------------------------------------------------------------------
// 6. Workflow, Approval & E-Signature Constants
// ----------------------------------------------------------------------------

export const DEFAULT_WORKFLOW_TRIGGER_TYPES = [
  'on_create',
  'on_status_change',
  'on_value_threshold',
  'on_high_risk',
  'manual'
] as const;
export type WorkflowTriggerType = (typeof DEFAULT_WORKFLOW_TRIGGER_TYPES)[number] | (string & {});

export const DEFAULT_WORKFLOW_STEP_TYPES = [
  'approval',
  'notification',
  'task',
  'ai_review',
  'webhook',
  'signature_request'
] as const;
export type WorkflowStepType = (typeof DEFAULT_WORKFLOW_STEP_TYPES)[number] | (string & {});

export const DEFAULT_WORKFLOW_INSTANCE_STATUSES = [
  'running',
  'completed',
  'rejected',
  'cancelled',
  'failed'
] as const;
export type WorkflowInstanceStatus = (typeof DEFAULT_WORKFLOW_INSTANCE_STATUSES)[number] | (string & {});

export const DEFAULT_APPROVAL_STATUSES = [
  'pending',
  'approved',
  'rejected',
  'skipped',
  'escalated'
] as const;
export type ApprovalStatus = (typeof DEFAULT_APPROVAL_STATUSES)[number] | (string & {});

export const DEFAULT_TASK_STATUSES = [
  'todo',
  'in_progress',
  'blocked',
  'completed',
  'cancelled'
] as const;
export type TaskStatus = (typeof DEFAULT_TASK_STATUSES)[number] | (string & {});

export const DEFAULT_PRIORITIES = [
  'low',
  'medium',
  'high',
  'urgent',
  'critical'
] as const;
export type Priority = (typeof DEFAULT_PRIORITIES)[number] | (string & {});

export const DEFAULT_SIGNATURE_STATUSES = [
  'pending',
  'sent',
  'viewed',
  'signed',
  'declined',
  'expired'
] as const;
export type SignatureStatus = (typeof DEFAULT_SIGNATURE_STATUSES)[number] | (string & {});

export const DEFAULT_ENVELOPE_STATUSES = [
  'created',
  'sent',
  'delivered',
  'signed',
  'completed',
  'declined',
  'voided'
] as const;
export type EnvelopeStatus = (typeof DEFAULT_ENVELOPE_STATUSES)[number] | (string & {});

export const DEFAULT_SIGNER_ROLES = [
  'internal_signer',
  'counterparty_signer',
  'witness',
  'approver',
  'viewer'
] as const;
export type SignerRole = (typeof DEFAULT_SIGNER_ROLES)[number] | (string & {});

// ----------------------------------------------------------------------------
// 7. Obligations & Performance Constants
// ----------------------------------------------------------------------------

export const DEFAULT_OBLIGATION_STATUSES = [
  'pending',
  'in_progress',
  'fulfilled',
  'breached',
  'waived',
  'overdue'
] as const;
export type ObligationStatus = (typeof DEFAULT_OBLIGATION_STATUSES)[number] | (string & {});

export const DEFAULT_MILESTONE_STATUSES = [
  'pending',
  'in_progress',
  'achieved',
  'missed',
  'delayed'
] as const;
export type MilestoneStatus = (typeof DEFAULT_MILESTONE_STATUSES)[number] | (string & {});

export const DEFAULT_DELIVERABLE_STATUSES = [
  'draft',
  'submitted',
  'in_review',
  'accepted',
  'rejected',
  'revising'
] as const;
export type DeliverableStatus = (typeof DEFAULT_DELIVERABLE_STATUSES)[number] | (string & {});

export const DEFAULT_PAYMENT_STATUSES = [
  'scheduled',
  'pending',
  'processing',
  'paid',
  'overdue',
  'failed',
  'refunded'
] as const;
export type PaymentStatus = (typeof DEFAULT_PAYMENT_STATUSES)[number] | (string & {});

export const DEFAULT_INVOICE_STATUSES = [
  'draft',
  'issued',
  'sent',
  'paid',
  'partially_paid',
  'void',
  'disputed'
] as const;
export type InvoiceStatus = (typeof DEFAULT_INVOICE_STATUSES)[number] | (string & {});

export const DEFAULT_RENEWAL_STATUSES = [
  'upcoming',
  'in_negotiation',
  'renewed',
  'opted_out',
  'expired'
] as const;
export type RenewalStatus = (typeof DEFAULT_RENEWAL_STATUSES)[number] | (string & {});

// ----------------------------------------------------------------------------
// 8. Risk & Compliance Constants
// ----------------------------------------------------------------------------

export const DEFAULT_RISK_CATEGORIES = [
  'legal',
  'financial',
  'operational',
  'compliance',
  'security',
  'reputational'
] as const;
export type RiskCategory = (typeof DEFAULT_RISK_CATEGORIES)[number] | (string & {});

export const DEFAULT_SEVERITIES = [
  'negligible',
  'low',
  'medium',
  'high',
  'critical'
] as const;
export type Severity = (typeof DEFAULT_SEVERITIES)[number] | (string & {});

export const DEFAULT_LIKELIHOODS = [
  'unlikely',
  'possible',
  'likely',
  'almost_certain'
] as const;
export type Likelihood = (typeof DEFAULT_LIKELIHOODS)[number] | (string & {});

export const DEFAULT_RISK_STATUSES = [
  'identified',
  'assessed',
  'mitigated',
  'accepted',
  'avoided',
  'closed'
] as const;
export type RiskStatus = (typeof DEFAULT_RISK_STATUSES)[number] | (string & {});

export const DEFAULT_COMPLIANCE_STATUSES = [
  'compliant',
  'non_compliant',
  'under_review',
  'warning',
  'violation'
] as const;
export type ComplianceStatus = (typeof DEFAULT_COMPLIANCE_STATUSES)[number] | (string & {});

export const DEFAULT_POLICY_STATUSES = [
  'draft',
  'active',
  'archived',
  'superseded'
] as const;
export type PolicyStatus = (typeof DEFAULT_POLICY_STATUSES)[number] | (string & {});

// ----------------------------------------------------------------------------
// 9. Analytics & Reporting Constants
// ----------------------------------------------------------------------------

export const DEFAULT_REPORT_TYPES = [
  'contract_cycle_time',
  'value_pipeline',
  'risk_distribution',
  'renewal_forecast',
  'compliance_audit',
  'custom'
] as const;
export type ReportType = (typeof DEFAULT_REPORT_TYPES)[number] | (string & {});

// ----------------------------------------------------------------------------
// 10. AI System Constants
// ----------------------------------------------------------------------------

export const DEFAULT_AI_MODEL_TYPES = [
  'chat',
  'completion',
  'embedding',
  'multimodal',
  'classification',
  'extraction',
  'agent'
] as const;
export type AIModelType = (typeof DEFAULT_AI_MODEL_TYPES)[number] | (string & {});

export const DEFAULT_AI_RUN_STATUSES = [
  'queued',
  'processing',
  'completed',
  'failed',
  'cancelled'
] as const;
export type AIRunStatus = (typeof DEFAULT_AI_RUN_STATUSES)[number] | (string & {});

export const DEFAULT_AI_EXTRACTION_STATUSES = [
  'in_progress',
  'completed',
  'verified',
  'failed'
] as const;
export type AIExtractionStatus = (typeof DEFAULT_AI_EXTRACTION_STATUSES)[number] | (string & {});

export const DEFAULT_AI_SUGGESTION_TYPES = [
  'clause_rewrite',
  'risk_mitigation',
  'fallback_clause',
  'grammar_clarity',
  'counter_language'
] as const;
export type AISuggestionType = (typeof DEFAULT_AI_SUGGESTION_TYPES)[number] | (string & {});

export const DEFAULT_AI_SUGGESTION_STATUSES = [
  'pending',
  'applied',
  'dismissed',
  'edited'
] as const;
export type AISuggestionStatus = (typeof DEFAULT_AI_SUGGESTION_STATUSES)[number] | (string & {});

export const DEFAULT_AI_CHAT_ROLES = [
  'system',
  'user',
  'assistant',
  'tool'
] as const;
export type AIChatRole = (typeof DEFAULT_AI_CHAT_ROLES)[number] | (string & {});

export const DEFAULT_AI_FEEDBACK_RATINGS = [
  'thumbs_up',
  'thumbs_down',
  'one_star',
  'two_star',
  'three_star',
  'four_star',
  'five_star'
] as const;
export type AIFeedbackRating = (typeof DEFAULT_AI_FEEDBACK_RATINGS)[number] | (string & {});

export const DEFAULT_AI_TOOL_CALL_STATUSES = [
  'invoked',
  'running',
  'success',
  'failure'
] as const;
export type AIToolCallStatus = (typeof DEFAULT_AI_TOOL_CALL_STATUSES)[number] | (string & {});

// ----------------------------------------------------------------------------
// 11. Integrations Constants
// ----------------------------------------------------------------------------

export const DEFAULT_INTEGRATION_TYPES = [
  'crm_salesforce',
  'crm_hubspot',
  'erp_sap',
  'erp_netsuite',
  'storage_s3',
  'esign_docusign',
  'esign_adobe',
  'ai_gemini',
  'ai_openai',
  'custom_webhook'
] as const;
export type IntegrationType = (typeof DEFAULT_INTEGRATION_TYPES)[number] | (string & {});

export const DEFAULT_INTEGRATION_STATUSES = [
  'active',
  'inactive',
  'error',
  'configuring'
] as const;
export type IntegrationStatus = (typeof DEFAULT_INTEGRATION_STATUSES)[number] | (string & {});

export const DEFAULT_SYNC_DIRECTIONS = [
  'inbound',
  'outbound',
  'bidirectional'
] as const;
export type SyncDirection = (typeof DEFAULT_SYNC_DIRECTIONS)[number] | (string & {});

export const DEFAULT_SYNC_JOB_STATUSES = [
  'pending',
  'running',
  'completed',
  'partial_error',
  'failed'
] as const;
export type SyncJobStatus = (typeof DEFAULT_SYNC_JOB_STATUSES)[number] | (string & {});

// ----------------------------------------------------------------------------
// 12. Forms & Departmental Requisitions Constants
// ----------------------------------------------------------------------------

export const DEFAULT_FORM_CATEGORIES = [
  'procurement',
  'hr_employment',
  'sales_deal_desk',
  'vendor_onboarding',
  'nda_request',
  'capex_requisition',
  'it_software_licensing',
  'legal_review',
  'custom'
] as const;
export type FormCategory = (typeof DEFAULT_FORM_CATEGORIES)[number] | (string & {});

export const DEFAULT_FORM_FIELD_TYPES = [
  'text',
  'textarea',
  'number',
  'currency',
  'date',
  'select',
  'multiselect',
  'radio',
  'checkbox',
  'file_upload',
  'counterparty_lookup',
  'department_lookup',
  'signature'
] as const;
export type FormFieldType = (typeof DEFAULT_FORM_FIELD_TYPES)[number] | (string & {});

export const DEFAULT_FORM_SUBMISSION_STATUSES = [
  'draft',
  'submitted',
  'under_review',
  'approved',
  'rejected',
  'converted_to_contract',
  'cancelled'
] as const;
export type FormSubmissionStatus = (typeof DEFAULT_FORM_SUBMISSION_STATUSES)[number] | (string & {});

export const DEFAULT_FORM_SIGNATURE_TYPES = [
  'drawn',
  'typed',
  'uploaded',
  'digital_certificate'
] as const;
export type FormSignatureType = (typeof DEFAULT_FORM_SIGNATURE_TYPES)[number] | (string & {});

// ----------------------------------------------------------------------------
// 13. Industry Verticals & Dynamic Custom Fields
// ----------------------------------------------------------------------------

export const DEFAULT_INDUSTRIES = [
  'healthcare_life_sciences',
  'financial_services_fintech',
  'construction_infrastructure',
  'technology_saas',
  'supply_chain_logistics',
  'energy_utilities',
  'government_public_sector',
  'retail_ecommerce',
  'manufacturing',
  'other'
] as const;
export type IndustryVertical = (typeof DEFAULT_INDUSTRIES)[number] | (string & {});

export const DEFAULT_CUSTOM_FIELD_TARGETS = [
  'agreement',
  'counterparty',
  'form',
  'department',
  'obligation'
] as const;
export type CustomFieldTarget = (typeof DEFAULT_CUSTOM_FIELD_TARGETS)[number] | (string & {});

// ----------------------------------------------------------------------------
// 14. Contract Lifecycle Stages & Governance Constants
// ----------------------------------------------------------------------------

export const DEFAULT_INGESTION_SOURCE_TYPES = [
  'direct_upload',
  'email_inbound',
  'cloud_sync',
  'erp_crm_push',
  'form_requisition',
  'scanned_batch',
  'api_endpoint'
] as const;
export type IngestionSourceType = (typeof DEFAULT_INGESTION_SOURCE_TYPES)[number] | (string & {});

export const DEFAULT_INGESTION_BATCH_STATUSES = [
  'queued',
  'processing',
  'completed',
  'partial_failure',
  'failed'
] as const;
export type IngestionBatchStatus = (typeof DEFAULT_INGESTION_BATCH_STATUSES)[number] | (string & {});

export const DEFAULT_WORD_SYNC_STATUSES = [
  'checked_out',
  'syncing',
  'merged',
  'conflict_detected',
  'abandoned'
] as const;
export type WordSyncStatus = (typeof DEFAULT_WORD_SYNC_STATUSES)[number] | (string & {});

export const DEFAULT_DIFF_STATUSES = [
  'queued',
  'processing',
  'ready',
  'failed'
] as const;
export type DiffStatus = (typeof DEFAULT_DIFF_STATUSES)[number] | (string & {});

export const DEFAULT_AMENDMENT_TYPES = [
  'price_adjustment',
  'term_extension',
  'scope_change',
  'clause_restatement',
  'party_novation',
  'administrative',
  'omnibus_amendment'
] as const;
export type AmendmentType = (typeof DEFAULT_AMENDMENT_TYPES)[number] | (string & {});

export const DEFAULT_AMENDMENT_CLAUSE_ACTIONS = [
  'amend',
  'add',
  'delete',
  'replace'
] as const;
export type AmendmentClauseAction = (typeof DEFAULT_AMENDMENT_CLAUSE_ACTIONS)[number] | (string & {});

export const DEFAULT_ESIGN_FIELD_TYPES = [
  'signature',
  'initials',
  'date_signed',
  'text_field',
  'checkbox',
  'stamp',
  'company_seal'
] as const;
export type EsignFieldType = (typeof DEFAULT_ESIGN_FIELD_TYPES)[number] | (string & {});

export const DEFAULT_SIGNER_VERIFICATION_METHODS = [
  'sms_otp',
  'email_otp',
  'national_id_check',
  'kra_pin_validation',
  'biometric_hash',
  'none'
] as const;
export type SignerVerificationMethod = (typeof DEFAULT_SIGNER_VERIFICATION_METHODS)[number] | (string & {});

export const DEFAULT_RENEWAL_DECISION_INTENTS = [
  'renew_as_is',
  'renew_with_renegotiation',
  'terminate_at_expiry',
  'opt_out_auto_renewal',
  'pending_review'
] as const;
export type RenewalDecisionIntent = (typeof DEFAULT_RENEWAL_DECISION_INTENTS)[number] | (string & {});

export const DEFAULT_SLA_INCIDENT_SEVERITIES = [
  'minor',
  'major',
  'critical',
  'outage'
] as const;
export type SLAIncidentSeverity = (typeof DEFAULT_SLA_INCIDENT_SEVERITIES)[number] | (string & {});

export const DEFAULT_SLA_INCIDENT_STATUSES = [
  'logged',
  'investigating',
  'credit_calculated',
  'applied_to_invoice',
  'disputed',
  'waived'
] as const;
export type SLAIncidentStatus = (typeof DEFAULT_SLA_INCIDENT_STATUSES)[number] | (string & {});

export const DEFAULT_COMPLIANCE_SCREENING_TYPES = [
  'sanctions_un_ofac',
  'pep_check',
  'adverse_media',
  'local_regulator_kenya_frc',
  'corporate_registry_brs'
] as const;
export type ComplianceScreeningType = (typeof DEFAULT_COMPLIANCE_SCREENING_TYPES)[number] | (string & {});

export const DEFAULT_COMPLIANCE_SCREENING_STATUSES = [
  'pending',
  'cleared',
  'flagged_match',
  'false_positive',
  'escalated'
] as const;
export type ComplianceScreeningStatus = (typeof DEFAULT_COMPLIANCE_SCREENING_STATUSES)[number] | (string & {});

export const DEFAULT_LEGAL_HOLD_STATUSES = [
  'active',
  'released',
  'pending_review'
] as const;
export type LegalHoldStatus = (typeof DEFAULT_LEGAL_HOLD_STATUSES)[number] | (string & {});

export const DEFAULT_RETENTION_ACTIONS = [
  'archive_cold_storage',
  'certified_purge',
  'permanent_legal_hold',
  'notify_compliance_officer'
] as const;
export type RetentionAction = (typeof DEFAULT_RETENTION_ACTIONS)[number] | (string & {});

// ----------------------------------------------------------------------------
// 12. Enterprise IAM, SAP/Frappe User Governance & SSO Enums
// ----------------------------------------------------------------------------

export const DEFAULT_ENTERPRISE_MODULES = [
  'agreements',
  'authoring',
  'negotiation',
  'workflows',
  'execution',
  'obligations',
  'compliance_risk',
  'ai_intelligence',
  'analytics',
  'settings_admin',
  'forms_intake',
  'integrations'
] as const;
export type EnterpriseModule = (typeof DEFAULT_ENTERPRISE_MODULES)[number] | (string & {});

export const DEFAULT_TWO_FACTOR_POLICIES = [
  'optional',
  'mandatory_all',
  'mandatory_admins',
  'mandatory_external'
] as const;
export type TwoFactorPolicy = (typeof DEFAULT_TWO_FACTOR_POLICIES)[number] | (string & {});

export const DEFAULT_AUTH_PROVIDERS = [
  'credential',
  'google',
  'microsoft_azure_ad',
  'okta',
  'saml_custom',
  'oidc_custom',
  'passkey'
] as const;
export type AuthProvider = (typeof DEFAULT_AUTH_PROVIDERS)[number] | (string & {});

export const DEFAULT_PERMISSION_RESTRICTION_DOCTYPES = [
  'company',
  'department',
  'jurisdiction',
  'contract_type',
  'currency',
  'country'
] as const;
export type PermissionRestrictionDocType = (typeof DEFAULT_PERMISSION_RESTRICTION_DOCTYPES)[number] | (string & {});



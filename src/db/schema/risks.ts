/**
 * ============================================================================
 * DOMAIN: Risk Assessment & Regulatory Compliance
 * FILE: src/db/schema/risks.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * Enterprise agreements carry severe legal, regulatory, and financial exposures.
 * Uncapped indemnities, ambiguous intellectual property assignments, missing GDPR/HIPAA
 * data processing safeguards, and non-compliant payment terms expose companies to massive
 * liabilities. This domain establishes a continuous risk assessment framework: quantifying
 * exposure likelihood and severity, running automated compliance rules against international
 * regulations, tracking non-compliance violations, enforcing internal policy sign-offs,
 * and conducting audits.
 * 
 * WHAT THIS FILE DOES EXCLUSIVELY:
 * - Catalogs enterprise risk vectors (`risks`) across legal, financial, and security domains.
 * - Manages risk taxonomies (`risk_types`).
 * - Audits risk evaluations on specific agreements (`risk_assessments`).
 * - Stores multi-factor risk scores across entities (`risk_scores`).
 * - Codifies regulatory mandates (GDPR, SOC2, FCPA, HIPAA) (`compliance_rules`).
 * - Executes automated compliance evaluation runs (`compliance_checks`).
 * - Flags and monitors unresolved compliance defects (`compliance_violations`).
 * - Governs internal corporate standards (`policies`).
 * - Tracks employee legal policy sign-offs (`policy_acknowledgements`).
 * - Documents remediation timelines for internal audit findings (`audit_findings`).
 */

import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  numeric,
  jsonb,
  timestamp,
  index,
  uniqueIndex
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { primaryKeyId, timestamps, softDelete } from './helpers';
import { organizations, users, auditLogs } from './core';
import { agreements } from './agreements';

// ----------------------------------------------------------------------------
// 1. Risk Types (Taxonomy of Corporate Risks)
// ----------------------------------------------------------------------------

export const riskTypes = pgTable(
  'risk_types',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 150 }).notNull(),
    description: text('description'),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('risk_types_org_id_idx').on(table.organizationId),
  ]
);

// ----------------------------------------------------------------------------
// 2. Risks (Identified Legal & Commercial Risk Definitions)
// ----------------------------------------------------------------------------

export const risks = pgTable(
  'risks',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    description: text('description'),
    category: varchar('category', { length: 50 }).default('legal').notNull(),
    severity: varchar('severity', { length: 50 }).default('medium').notNull(),
    likelihood: varchar('likelihood', { length: 50 }).default('possible').notNull(),
    status: varchar('status', { length: 50 }).default('identified').notNull(),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('risks_org_id_idx').on(table.organizationId),
    index('risks_category_idx').on(table.category),
    index('risks_severity_idx').on(table.severity),
    index('risks_status_idx').on(table.status),
  ]
);

// ----------------------------------------------------------------------------
// 3. Risk Assessments (Evaluations on Contractual Instruments)
// ----------------------------------------------------------------------------

export const riskAssessments = pgTable(
  'risk_assessments',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    agreementId: uuid('agreement_id')
      .references(() => agreements.id, { onDelete: 'cascade' })
      .notNull(),
    riskId: uuid('risk_id')
      .references(() => risks.id, { onDelete: 'cascade' })
      .notNull(),
    score: integer('score').notNull(), // Evaluated risk score 0 - 100
    assessedBy: uuid('assessed_by')
      .references(() => users.id, { onDelete: 'set null' }),
    assessedAt: timestamp('assessed_at', { withTimezone: true }).defaultNow().notNull(),
    notes: text('notes'),
    mitigationPlan: text('mitigation_plan'),
    ...timestamps,
  },
  (table) => [
    index('risk_assessments_org_id_idx').on(table.organizationId),
    index('risk_assessments_assessed_by_idx').on(table.assessedBy),
    index('risk_assessments_agreement_id_idx').on(table.agreementId),
    index('risk_assessments_risk_id_idx').on(table.riskId),
    index('risk_assessments_score_idx').on(table.score),
  ]
);

// ----------------------------------------------------------------------------
// 4. Risk Scores (Polymorphic Composite Risk Rating)
// ----------------------------------------------------------------------------

export const riskScores = pgTable(
  'risk_scores',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    entityType: varchar('entity_type', { length: 100 }).notNull(), // 'agreement', 'clause', 'company'
    entityId: uuid('entity_id').notNull(),
    score: integer('score').notNull(), // Aggregate risk score 0 - 100
    factors: jsonb('factors').default({}).notNull(), // Breakdown by category (liability: 80, payment: 20)
    calculatedAt: timestamp('calculated_at', { withTimezone: true }).defaultNow().notNull(),
    ...timestamps,
  },
  (table) => [
    index('risk_scores_org_id_idx').on(table.organizationId),
    index('risk_scores_entity_idx').on(table.entityType, table.entityId),
    index('risk_scores_score_idx').on(table.score),
  ]
);

// ----------------------------------------------------------------------------
// 5. Compliance Rules (Regulatory & Policy Guardrails)
// ----------------------------------------------------------------------------

export const complianceRules = pgTable(
  'compliance_rules',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    description: text('description'),
    regulation: varchar('regulation', { length: 100 }).notNull(), // e.g. "GDPR Article 28", "HIPAA BAA", "SOC2 Type II"
    condition: jsonb('condition').notNull(), // Expression evaluated against contract text/metadata
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('compliance_rules_org_id_idx').on(table.organizationId),
    index('compliance_rules_regulation_idx').on(table.regulation),
  ]
);

// ----------------------------------------------------------------------------
// 6. Compliance Checks (Verification Execution Logs)
// ----------------------------------------------------------------------------

export const complianceChecks = pgTable(
  'compliance_checks',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    ruleId: uuid('rule_id')
      .references(() => complianceRules.id, { onDelete: 'cascade' })
      .notNull(),
    entityType: varchar('entity_type', { length: 100 }).notNull(),
    entityId: uuid('entity_id').notNull(),
    status: varchar('status', { length: 50 }).default('under_review').notNull(),
    checkedAt: timestamp('checked_at', { withTimezone: true }).defaultNow().notNull(),
    details: jsonb('details').default({}).notNull(),
    ...timestamps,
  },
  (table) => [
    index('compliance_checks_org_id_idx').on(table.organizationId),
    index('compliance_checks_rule_id_idx').on(table.ruleId),
    index('compliance_checks_entity_idx').on(table.entityType, table.entityId),
    index('compliance_checks_status_idx').on(table.status),
  ]
);

// ----------------------------------------------------------------------------
// 7. Compliance Violations (Exceptions, Breaches & Remediation Items)
// ----------------------------------------------------------------------------

export const complianceViolations = pgTable(
  'compliance_violations',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    checkId: uuid('check_id')
      .references(() => complianceChecks.id, { onDelete: 'cascade' })
      .notNull(),
    description: text('description').notNull(),
    severity: varchar('severity', { length: 50 }).default('high').notNull(),
    status: varchar('status', { length: 50 }).default('open').notNull(), // 'open', 'remediating', 'resolved', 'waived'
    resolvedAt: timestamp('resolved_at', { withTimezone: true }),
    resolvedBy: uuid('resolved_by').references(() => users.id, { onDelete: 'set null' }),
    ...timestamps,
  },
  (table) => [
    index('compliance_violations_org_id_idx').on(table.organizationId),
    index('compliance_violations_resolved_by_idx').on(table.resolvedBy),
    index('compliance_violations_check_id_idx').on(table.checkId),
    index('compliance_violations_severity_idx').on(table.severity),
    index('compliance_violations_status_idx').on(table.status),
  ]
);

// ----------------------------------------------------------------------------
// 8. Policies (Internal Corporate Guidelines)
// ----------------------------------------------------------------------------

export const policies = pgTable(
  'policies',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    description: text('description'),
    content: text('content').notNull(),
    version: varchar('version', { length: 50 }).default('1.0').notNull(),
    status: varchar('status', { length: 50 }).default('active').notNull(),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('policies_org_id_idx').on(table.organizationId),
    index('policies_status_idx').on(table.status),
  ]
);

// ----------------------------------------------------------------------------
// 9. Policy Acknowledgements (Sign-Off Attestations)
// ----------------------------------------------------------------------------

export const policyAcknowledgements = pgTable(
  'policy_acknowledgements',
  {
    id: primaryKeyId(),
    policyId: uuid('policy_id')
      .references(() => policies.id, { onDelete: 'cascade' })
      .notNull(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    acknowledgedAt: timestamp('acknowledged_at', { withTimezone: true }).defaultNow().notNull(),
    ipAddress: varchar('ip_address', { length: 64 }),
  },
  (table) => [
    index('policy_ack_policy_id_idx').on(table.policyId),
    index('policy_ack_user_id_idx').on(table.userId),
    uniqueIndex('policy_ack_unique_pair').on(table.policyId, table.userId),
  ]
);

// ----------------------------------------------------------------------------
// 10. Audit Findings (Deficiencies & Corrective Action Plans)
// ----------------------------------------------------------------------------

export const auditFindings = pgTable(
  'audit_findings',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    // Soft reference to the partitioned `audit_logs` table (no DB-level FK):
    // - partitioned tables cannot expose a unique constraint on `id` alone
    // - findings are compliance records and must survive audit-log partition archival
    // Store the partition key too so lookups prune to a single partition.
    auditId: uuid('audit_id').notNull(),
    auditCreatedAt: timestamp('audit_created_at', { withTimezone: true }).notNull(),
    finding: text('finding').notNull(),
    severity: varchar('severity', { length: 50 }).default('medium').notNull(),
    status: varchar('status', { length: 50 }).default('identified').notNull(), // 'identified', 'in_remediation', 'closed'
    remediation: text('remediation'),
    dueDate: timestamp('due_date', { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    index('audit_findings_org_id_idx').on(table.organizationId),
    index('audit_findings_org_status_idx').on(table.organizationId, table.status, table.dueDate),
    index('audit_findings_audit_ref_idx').on(table.auditId, table.auditCreatedAt),
    index('audit_findings_severity_idx').on(table.severity),
  ]
);

// ----------------------------------------------------------------------------
// Drizzle Relations Definitions
// ----------------------------------------------------------------------------

export const riskTypesRelations = relations(riskTypes, ({ one }) => ({
  organization: one(organizations, {
    fields: [riskTypes.organizationId],
    references: [organizations.id],
  }),
}));

export const risksRelations = relations(risks, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [risks.organizationId],
    references: [organizations.id],
  }),
  assessments: many(riskAssessments),
}));

export const riskAssessmentsRelations = relations(riskAssessments, ({ one }) => ({
  agreement: one(agreements, {
    fields: [riskAssessments.agreementId],
    references: [agreements.id],
  }),
  risk: one(risks, {
    fields: [riskAssessments.riskId],
    references: [risks.id],
  }),
  assessor: one(users, {
    fields: [riskAssessments.assessedBy],
    references: [users.id],
  }),
}));

export const complianceRulesRelations = relations(complianceRules, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [complianceRules.organizationId],
    references: [organizations.id],
  }),
  checks: many(complianceChecks),
}));

export const complianceChecksRelations = relations(complianceChecks, ({ one, many }) => ({
  rule: one(complianceRules, {
    fields: [complianceChecks.ruleId],
    references: [complianceRules.id],
  }),
  violations: many(complianceViolations),
}));

export const complianceViolationsRelations = relations(complianceViolations, ({ one }) => ({
  check: one(complianceChecks, {
    fields: [complianceViolations.checkId],
    references: [complianceChecks.id],
  }),
  resolver: one(users, {
    fields: [complianceViolations.resolvedBy],
    references: [users.id],
  }),
}));

export const policiesRelations = relations(policies, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [policies.organizationId],
    references: [organizations.id],
  }),
  acknowledgements: many(policyAcknowledgements),
}));

export const policyAcknowledgementsRelations = relations(policyAcknowledgements, ({ one }) => ({
  policy: one(policies, {
    fields: [policyAcknowledgements.policyId],
    references: [policies.id],
  }),
  user: one(users, {
    fields: [policyAcknowledgements.userId],
    references: [users.id],
  }),
}));

export const auditFindingsRelations = relations(auditFindings, ({ one }) => ({
  auditLog: one(auditLogs, {
    fields: [auditFindings.auditId],
    references: [auditLogs.id],
  }),
}));

// ----------------------------------------------------------------------------
// Type Inferences
// ----------------------------------------------------------------------------

export type RiskType = typeof riskTypes.$inferSelect;
export type NewRiskType = typeof riskTypes.$inferInsert;

export type Risk = typeof risks.$inferSelect;
export type NewRisk = typeof risks.$inferInsert;

export type RiskAssessment = typeof riskAssessments.$inferSelect;
export type NewRiskAssessment = typeof riskAssessments.$inferInsert;

export type RiskScore = typeof riskScores.$inferSelect;
export type NewRiskScore = typeof riskScores.$inferInsert;

export type ComplianceRule = typeof complianceRules.$inferSelect;
export type NewComplianceRule = typeof complianceRules.$inferInsert;

export type ComplianceCheck = typeof complianceChecks.$inferSelect;
export type NewComplianceCheck = typeof complianceChecks.$inferInsert;

export type ComplianceViolation = typeof complianceViolations.$inferSelect;
export type NewComplianceViolation = typeof complianceViolations.$inferInsert;

export type Policy = typeof policies.$inferSelect;
export type NewPolicy = typeof policies.$inferInsert;

export type PolicyAcknowledgement = typeof policyAcknowledgements.$inferSelect;
export type NewPolicyAcknowledgement = typeof policyAcknowledgements.$inferInsert;

export type AuditFinding = typeof auditFindings.$inferSelect;
export type NewAuditFinding = typeof auditFindings.$inferInsert;

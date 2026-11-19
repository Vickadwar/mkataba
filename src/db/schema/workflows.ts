/**
 * ============================================================================
 * DOMAIN: Workflows, Approvals & E-Signatures
 * FILE: src/db/schema/workflows.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * An agreement cannot legally bind an enterprise without rigorous approval governance
 * and tamper-evident signing. Deals stall when approval chains are rigid or manual.
 * This domain powers an event-driven workflow engine with dynamic branching logic
 * (e.g. conditional routing based on contract value, liability caps, or custom risks),
 * task delegation, role-based approval gates, and multi-provider electronic signatures
 * (DocuSign, Adobe Sign, or internal cryptographic e-signatures with audit seals).
 * 
 * WHAT THIS FILE DOES EXCLUSIVELY:
 * - Defines reusable automation routing blueprints (`workflows`).
 * - Sequences discrete stages like legal reviews, CFO signoffs, tasks (`workflow_steps`).
 * - Tracks runtime workflow execution for active agreements (`workflow_instances`).
 * - Records individual approver decisions, comments, and timestamps (`approvals`).
 * - Houses condition matrices that trigger conditional escalations (`approval_rules`).
 * - Evaluates granular boolean criteria against contract metadata (`approval_conditions`).
 * - Manages operational action items and deadlines (`tasks`).
 * - Distributes team task assignments (`task_assignments`).
 * - Captures immutable digital signature transactions (`signatures`).
 * - Coordinates external e-signature packaging (`esign_envelopes`).
 * - Tracks multi-party signing progress and verification badges (`signers`).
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
  uniqueIndex
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { primaryKeyId, timestamps, softDelete } from './helpers';
import { organizations, users } from './core';
import { agreements } from './agreements';

// ----------------------------------------------------------------------------
// 1. Workflows (Workflow Blueprint Definition)
// ----------------------------------------------------------------------------

export const workflows = pgTable(
  'workflows',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    description: text('description'),
    triggerType: varchar('trigger_type', { length: 50 }).default('on_create').notNull(),
    isActive: boolean('is_active').default(true).notNull(),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('workflows_org_id_idx').on(table.organizationId),
    index('workflows_trigger_idx').on(table.triggerType),
    index('workflows_active_idx').on(table.isActive),
  ]
);

// ----------------------------------------------------------------------------
// 2. Workflow Steps (Ordered Pipeline Stages)
// ----------------------------------------------------------------------------

export const workflowSteps = pgTable(
  'workflow_steps',
  {
    id: primaryKeyId(),
    workflowId: uuid('workflow_id')
      .references(() => workflows.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 150 }).notNull(),
    order: integer('order').notNull(),
    stepType: varchar('step_type', { length: 50 }).default('approval').notNull(),
    config: jsonb('config').default({}).notNull(), // Role requirements, timeout SLAs, parallel execution flags
    ...timestamps,
  },
  (table) => [
    index('workflow_steps_workflow_id_idx').on(table.workflowId),
    index('workflow_steps_order_idx').on(table.workflowId, table.order),
  ]
);

// ----------------------------------------------------------------------------
// 3. Workflow Instances (Runtime Workflow Execution)
// ----------------------------------------------------------------------------

export const workflowInstances = pgTable(
  'workflow_instances',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    workflowId: uuid('workflow_id')
      .references(() => workflows.id, { onDelete: 'cascade' })
      .notNull(),
    entityType: varchar('entity_type', { length: 100 }).default('agreement').notNull(),
    entityId: uuid('entity_id').notNull(),
    status: varchar('status', { length: 50 }).default('running').notNull(),
    startedAt: timestamp('started_at', { withTimezone: true }).defaultNow().notNull(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    index('workflow_instances_org_id_idx').on(table.organizationId),
    index('workflow_instances_workflow_id_idx').on(table.workflowId),
    index('workflow_instances_entity_idx').on(table.entityType, table.entityId),
    index('workflow_instances_status_idx').on(table.status),
  ]
);

// ----------------------------------------------------------------------------
// 4. Approvals (Individual Review Sign-Off Records)
// ----------------------------------------------------------------------------

export const approvals = pgTable(
  'approvals',
  {
    id: primaryKeyId(),
    workflowInstanceId: uuid('workflow_instance_id')
      .references(() => workflowInstances.id, { onDelete: 'cascade' })
      .notNull(),
    stepId: uuid('step_id')
      .references(() => workflowSteps.id, { onDelete: 'cascade' })
      .notNull(),
    approverId: uuid('approver_id')
      .references(() => users.id, { onDelete: 'set null' }),
    status: varchar('status', { length: 50 }).default('pending').notNull(),
    comments: text('comments'),
    decidedAt: timestamp('decided_at', { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    index('approvals_instance_id_idx').on(table.workflowInstanceId),
    index('approvals_step_id_idx').on(table.stepId),
    index('approvals_approver_id_idx').on(table.approverId),
    index('approvals_status_idx').on(table.status),
  ]
);

// ----------------------------------------------------------------------------
// 5. Approval Rules (Conditional Routing Matrices)
// ----------------------------------------------------------------------------

export const approvalRules = pgTable(
  'approval_rules',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    condition: jsonb('condition').notNull(), // Evaluated rule expression
    workflowId: uuid('workflow_id')
      .references(() => workflows.id, { onDelete: 'cascade' })
      .notNull(),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('approval_rules_org_id_idx').on(table.organizationId),
    index('approval_rules_workflow_id_idx').on(table.workflowId),
  ]
);

// ----------------------------------------------------------------------------
// 6. Approval Conditions (Rule Criteria Atoms)
// ----------------------------------------------------------------------------

export const approvalConditions = pgTable(
  'approval_conditions',
  {
    id: primaryKeyId(),
    ruleId: uuid('rule_id')
      .references(() => approvalRules.id, { onDelete: 'cascade' })
      .notNull(),
    field: varchar('field', { length: 100 }).notNull(), // e.g. "value", "governing_law", "risk_score"
    operator: varchar('operator', { length: 30 }).notNull(), // e.g. ">=", "equals", "contains", "in"
    value: text('value').notNull(),
    ...timestamps,
  },
  (table) => [
    index('approval_conditions_rule_id_idx').on(table.ruleId),
  ]
);

// ----------------------------------------------------------------------------
// 7. Tasks (Operational Review Action Items)
// ----------------------------------------------------------------------------

export const tasks = pgTable(
  'tasks',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    assigneeId: uuid('assignee_id')
      .references(() => users.id, { onDelete: 'set null' }),
    entityType: varchar('entity_type', { length: 100 }).default('agreement').notNull(),
    entityId: uuid('entity_id').notNull(),
    title: varchar('title', { length: 255 }).notNull(),
    description: text('description'),
    dueDate: timestamp('due_date', { withTimezone: true }),
    status: varchar('status', { length: 50 }).default('todo').notNull(),
    priority: varchar('priority', { length: 50 }).default('medium').notNull(),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('tasks_org_id_idx').on(table.organizationId),
    index('tasks_assignee_id_idx').on(table.assigneeId),
    index('tasks_entity_idx').on(table.entityType, table.entityId),
    index('tasks_status_idx').on(table.status),
    index('tasks_due_date_idx').on(table.dueDate),
  ]
);

// ----------------------------------------------------------------------------
// 8. Task Assignments (Multi-User Task Participation)
// ----------------------------------------------------------------------------

export const taskAssignments = pgTable(
  'task_assignments',
  {
    id: primaryKeyId(),
    taskId: uuid('task_id')
      .references(() => tasks.id, { onDelete: 'cascade' })
      .notNull(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    role: varchar('role', { length: 50 }).default('assignee').notNull(), // 'assignee', 'reviewer', 'follower'
    ...timestamps,
  },
  (table) => [
    index('task_assignments_task_id_idx').on(table.taskId),
    index('task_assignments_user_id_idx').on(table.userId),
    uniqueIndex('task_assignments_unique_pair').on(table.taskId, table.userId),
  ]
);

// ----------------------------------------------------------------------------
// 9. Signatures (Individual Signer Audit Record)
// ----------------------------------------------------------------------------

export const signatures = pgTable(
  'signatures',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    agreementId: uuid('agreement_id')
      .references(() => agreements.id, { onDelete: 'cascade' })
      .notNull(),
    signerId: uuid('signer_id')
      .references(() => users.id, { onDelete: 'set null' }),
    status: varchar('status', { length: 50 }).default('pending').notNull(),
    signedAt: timestamp('signed_at', { withTimezone: true }),
    ipAddress: varchar('ip_address', { length: 64 }),
    signatureData: text('signature_data'), // Base64 data URL or cryptographic seal
    certificateHash: varchar('certificate_hash', { length: 128 }), // SHA-256 certificate fingerprint
    ...timestamps,
  },
  (table) => [
    index('signatures_org_id_idx').on(table.organizationId),
    index('signatures_agreement_id_idx').on(table.agreementId),
    index('signatures_signer_id_idx').on(table.signerId),
    index('signatures_status_idx').on(table.status),
  ]
);

// ----------------------------------------------------------------------------
// 10. E-Sign Envelopes (Third-Party or Internal Envelope Container)
// ----------------------------------------------------------------------------

export const esignEnvelopes = pgTable(
  'esign_envelopes',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    agreementId: uuid('agreement_id')
      .references(() => agreements.id, { onDelete: 'cascade' })
      .notNull(),
    provider: varchar('provider', { length: 50 }).default('internal').notNull(), // 'internal', 'docusign', 'adobe_sign'
    envelopeId: varchar('envelope_id', { length: 255 }).notNull(), // External or internal transaction UUID
    status: varchar('status', { length: 50 }).default('created').notNull(),
    ...timestamps,
  },
  (table) => [
    index('esign_envelopes_org_id_idx').on(table.organizationId),
    index('esign_envelopes_agreement_id_idx').on(table.agreementId),
    index('esign_envelopes_external_id_idx').on(table.envelopeId),
    index('esign_envelopes_status_idx').on(table.status),
  ]
);

// ----------------------------------------------------------------------------
// 11. Signers (Envelope Signatory Pipeline)
// ----------------------------------------------------------------------------

export const signers = pgTable(
  'signers',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    envelopeId: uuid('envelope_id')
      .references(() => esignEnvelopes.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    email: varchar('email', { length: 255 }).notNull(),
    role: varchar('role', { length: 50 }).default('counterparty_signer').notNull(),
    status: varchar('status', { length: 50 }).default('pending').notNull(),
    signedAt: timestamp('signed_at', { withTimezone: true }),
    order: integer('order').default(1).notNull(), // Signing sequence index
    ...timestamps,
  },
  (table) => [
    index('signers_org_id_idx').on(table.organizationId),
    index('signers_envelope_id_idx').on(table.envelopeId),
    index('signers_email_idx').on(table.email),
    index('signers_status_idx').on(table.status),
  ]
);

// ----------------------------------------------------------------------------
// Drizzle Relations Definitions
// ----------------------------------------------------------------------------

export const workflowsRelations = relations(workflows, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [workflows.organizationId],
    references: [organizations.id],
  }),
  steps: many(workflowSteps),
  instances: many(workflowInstances),
  approvalRules: many(approvalRules),
}));

export const workflowStepsRelations = relations(workflowSteps, ({ one, many }) => ({
  workflow: one(workflows, {
    fields: [workflowSteps.workflowId],
    references: [workflows.id],
  }),
  approvals: many(approvals),
}));

export const workflowInstancesRelations = relations(workflowInstances, ({ one, many }) => ({
  workflow: one(workflows, {
    fields: [workflowInstances.workflowId],
    references: [workflows.id],
  }),
  approvals: many(approvals),
}));

export const approvalsRelations = relations(approvals, ({ one }) => ({
  instance: one(workflowInstances, {
    fields: [approvals.workflowInstanceId],
    references: [workflowInstances.id],
  }),
  step: one(workflowSteps, {
    fields: [approvals.stepId],
    references: [workflowSteps.id],
  }),
  approver: one(users, {
    fields: [approvals.approverId],
    references: [users.id],
  }),
}));

export const approvalRulesRelations = relations(approvalRules, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [approvalRules.organizationId],
    references: [organizations.id],
  }),
  workflow: one(workflows, {
    fields: [approvalRules.workflowId],
    references: [workflows.id],
  }),
  conditions: many(approvalConditions),
}));

export const approvalConditionsRelations = relations(approvalConditions, ({ one }) => ({
  rule: one(approvalRules, {
    fields: [approvalConditions.ruleId],
    references: [approvalRules.id],
  }),
}));

export const tasksRelations = relations(tasks, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [tasks.organizationId],
    references: [organizations.id],
  }),
  assignee: one(users, {
    fields: [tasks.assigneeId],
    references: [users.id],
  }),
  assignments: many(taskAssignments),
}));

export const taskAssignmentsRelations = relations(taskAssignments, ({ one }) => ({
  task: one(tasks, {
    fields: [taskAssignments.taskId],
    references: [tasks.id],
  }),
  user: one(users, {
    fields: [taskAssignments.userId],
    references: [users.id],
  }),
}));

export const signaturesRelations = relations(signatures, ({ one }) => ({
  agreement: one(agreements, {
    fields: [signatures.agreementId],
    references: [agreements.id],
  }),
  signerUser: one(users, {
    fields: [signatures.signerId],
    references: [users.id],
  }),
}));

export const esignEnvelopesRelations = relations(esignEnvelopes, ({ one, many }) => ({
  agreement: one(agreements, {
    fields: [esignEnvelopes.agreementId],
    references: [agreements.id],
  }),
  signers: many(signers),
}));

export const signersRelations = relations(signers, ({ one }) => ({
  envelope: one(esignEnvelopes, {
    fields: [signers.envelopeId],
    references: [esignEnvelopes.id],
  }),
}));

// ----------------------------------------------------------------------------
// Type Inferences
// ----------------------------------------------------------------------------

export type Workflow = typeof workflows.$inferSelect;
export type NewWorkflow = typeof workflows.$inferInsert;

export type WorkflowStep = typeof workflowSteps.$inferSelect;
export type NewWorkflowStep = typeof workflowSteps.$inferInsert;

export type WorkflowInstance = typeof workflowInstances.$inferSelect;
export type NewWorkflowInstance = typeof workflowInstances.$inferInsert;

export type Approval = typeof approvals.$inferSelect;
export type NewApproval = typeof approvals.$inferInsert;

export type ApprovalRule = typeof approvalRules.$inferSelect;
export type NewApprovalRule = typeof approvalRules.$inferInsert;

export type ApprovalCondition = typeof approvalConditions.$inferSelect;
export type NewApprovalCondition = typeof approvalConditions.$inferInsert;

export type Task = typeof tasks.$inferSelect;
export type NewTask = typeof tasks.$inferInsert;

export type TaskAssignment = typeof taskAssignments.$inferSelect;
export type NewTaskAssignment = typeof taskAssignments.$inferInsert;

export type Signature = typeof signatures.$inferSelect;
export type NewSignature = typeof signatures.$inferInsert;

export type EsignEnvelope = typeof esignEnvelopes.$inferSelect;
export type NewEsignEnvelope = typeof esignEnvelopes.$inferInsert;

export type Signer = typeof signers.$inferSelect;
export type NewSigner = typeof signers.$inferInsert;

/**
 * ============================================================================
 * DOMAIN: Obligations, Financials & Performance Tracking
 * FILE: src/db/schema/obligations.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * An executed contract is not the finish line; it is the beginning of commercial execution.
 * More than 40% of contract value is lost post-signature ("contract value leakage") due to
 * untracked renewal deadlines, missed payment schedules, unfulfilled service level agreements
 * (SLAs), and overlooked contractual obligations. This domain tracks post-execution
 * milestones, commercial deliverables, payment schedules, accounts receivable/payable
 * invoices, automatic renewal alarms, formal legal notices, and real-time vendor performance.
 * 
 * WHAT THIS FILE DOES EXCLUSIVELY:
 * - Catalogs contractual commitments (`obligations`) with accountable owners.
 * - Categorizes types of commitments (`obligation_types`).
 * - Monitors uptime, latency, and quality commitments (`slas`).
 * - Tracks project and phase delivery goals (`milestones`).
 * - Manages tangible work product submissions and legal acceptance (`deliverables`).
 * - Schedules and verifies accounts receivable/payable flows (`payments`).
 * - Links accounting invoices directly to governing contract provisions (`invoices`).
 * - Automates contract rollover and opt-out notifications (`renewals`).
 * - Dispatches formal breach, default, and compliance communications (`notices`).
 * - Emits scheduled alerts across internal team members (`reminders`).
 * - Measures vendor performance KPIs (`performance_metrics`).
 */

import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  numeric,
  timestamp,
  index,
  uniqueIndex
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { primaryKeyId, timestamps, softDelete, monetary } from './helpers';
import { organizations, users } from './core';
import { agreements } from './agreements';

// ----------------------------------------------------------------------------
// 1. Obligation Types (Categorization Taxonomy)
// ----------------------------------------------------------------------------

export const obligationTypes = pgTable(
  'obligation_types',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 150 }).notNull(), // e.g., "Reporting", "Audit", "Insurance Certificate", "Security Review"
    description: text('description'),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('obligation_types_org_id_idx').on(table.organizationId),
  ]
);

// ----------------------------------------------------------------------------
// 2. Obligations (Contractual Commitments)
// ----------------------------------------------------------------------------

export const obligations = pgTable(
  'obligations',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    agreementId: uuid('agreement_id')
      .references(() => agreements.id, { onDelete: 'cascade' })
      .notNull(),
    typeId: uuid('type_id')
      .references(() => obligationTypes.id, { onDelete: 'restrict' })
      .notNull(),
    description: text('description').notNull(),
    dueDate: timestamp('due_date', { withTimezone: true }).notNull(),
    status: varchar('status', { length: 50 }).default('pending').notNull(),
    ownerId: uuid('owner_id')
      .references(() => users.id, { onDelete: 'set null' }),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('obligations_org_id_idx').on(table.organizationId),
    index('obligations_agreement_id_idx').on(table.agreementId),
    index('obligations_type_id_idx').on(table.typeId),
    index('obligations_due_date_idx').on(table.dueDate),
    index('obligations_status_idx').on(table.status),
    index('obligations_owner_id_idx').on(table.ownerId),
  ]
);

// ----------------------------------------------------------------------------
// 3. SLAs (Service Level Agreements & Quality Commitments)
// ----------------------------------------------------------------------------

export const slas = pgTable(
  'slas',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    agreementId: uuid('agreement_id')
      .references(() => agreements.id, { onDelete: 'cascade' })
      .notNull(),
    metric: varchar('metric', { length: 150 }).notNull(), // e.g., "System Availability", "Response Time"
    target: numeric('target', { precision: 10, scale: 2 }).notNull(), // e.g., 99.95
    unit: varchar('unit', { length: 50 }).notNull(), // '%', 'ms', 'hours'
    startDate: timestamp('start_date', { withTimezone: true }),
    endDate: timestamp('end_date', { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    index('slas_org_id_idx').on(table.organizationId),
    index('slas_agreement_id_idx').on(table.agreementId),
  ]
);

// ----------------------------------------------------------------------------
// 4. Milestones (Delivery Phase Deadlines)
// ----------------------------------------------------------------------------

export const milestones = pgTable(
  'milestones',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    agreementId: uuid('agreement_id')
      .references(() => agreements.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    dueDate: timestamp('due_date', { withTimezone: true }).notNull(),
    status: varchar('status', { length: 50 }).default('pending').notNull(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    index('milestones_org_id_idx').on(table.organizationId),
    index('milestones_agreement_id_idx').on(table.agreementId),
    index('milestones_due_date_idx').on(table.dueDate),
    index('milestones_status_idx').on(table.status),
  ]
);

// ----------------------------------------------------------------------------
// 5. Deliverables (Work Product Handover & Formal Acceptance)
// ----------------------------------------------------------------------------

export const deliverables = pgTable(
  'deliverables',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    agreementId: uuid('agreement_id')
      .references(() => agreements.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    description: text('description'),
    dueDate: timestamp('due_date', { withTimezone: true }).notNull(),
    status: varchar('status', { length: 50 }).default('draft').notNull(),
    acceptedAt: timestamp('accepted_at', { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    index('deliverables_org_id_idx').on(table.organizationId),
    index('deliverables_agreement_id_idx').on(table.agreementId),
    index('deliverables_due_date_idx').on(table.dueDate),
    index('deliverables_status_idx').on(table.status),
  ]
);

// ----------------------------------------------------------------------------
// 6. Invoices (Accounts Payable & Receivable Integration)
// ----------------------------------------------------------------------------

export const invoices = pgTable(
  'invoices',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    agreementId: uuid('agreement_id')
      .references(() => agreements.id, { onDelete: 'cascade' })
      .notNull(),
    invoiceNumber: varchar('invoice_number', { length: 100 }).notNull(),
    amount: monetary('amount').notNull(),
    currency: varchar('currency', { length: 10 }).default('USD').notNull(),
    status: varchar('status', { length: 50 }).default('draft').notNull(),
    issuedAt: timestamp('issued_at', { withTimezone: true }).notNull(),
    dueDate: timestamp('due_date', { withTimezone: true }).notNull(),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('invoices_org_id_idx').on(table.organizationId),
    index('invoices_agreement_id_idx').on(table.agreementId),
    uniqueIndex('invoices_org_invoice_num_unique').on(table.organizationId, table.invoiceNumber),
    index('invoices_status_idx').on(table.status),
    index('invoices_due_date_idx').on(table.dueDate),
  ]
);

// ----------------------------------------------------------------------------
// 7. Payments (Payment Milestone Ledger)
// ----------------------------------------------------------------------------

export const payments = pgTable(
  'payments',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    agreementId: uuid('agreement_id')
      .references(() => agreements.id, { onDelete: 'cascade' })
      .notNull(),
    amount: monetary('amount').notNull(),
    currency: varchar('currency', { length: 10 }).default('USD').notNull(),
    dueDate: timestamp('due_date', { withTimezone: true }).notNull(),
    status: varchar('status', { length: 50 }).default('scheduled').notNull(),
    paidAt: timestamp('paid_at', { withTimezone: true }),
    invoiceId: uuid('invoice_id')
      .references(() => invoices.id, { onDelete: 'set null' }),
    ...timestamps,
  },
  (table) => [
    index('payments_org_id_idx').on(table.organizationId),
    index('payments_agreement_id_idx').on(table.agreementId),
    index('payments_invoice_id_idx').on(table.invoiceId),
    index('payments_status_idx').on(table.status),
    index('payments_due_date_idx').on(table.dueDate),
  ]
);

// ----------------------------------------------------------------------------
// 8. Renewals (Lifecycle Rollover & Expiry Orchestration)
// ----------------------------------------------------------------------------

export const renewals = pgTable(
  'renewals',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    agreementId: uuid('agreement_id')
      .references(() => agreements.id, { onDelete: 'cascade' })
      .notNull(),
    renewalDate: timestamp('renewal_date', { withTimezone: true }).notNull(),
    termLength: integer('term_length').notNull(), // Term duration in months
    status: varchar('status', { length: 50 }).default('upcoming').notNull(),
    notifiedAt: timestamp('notified_at', { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    index('renewals_org_id_idx').on(table.organizationId),
    index('renewals_agreement_id_idx').on(table.agreementId),
    index('renewals_renewal_date_idx').on(table.renewalDate),
    index('renewals_status_idx').on(table.status),
  ]
);

// ----------------------------------------------------------------------------
// 9. Notices (Formal Legal Dispatches & Breach Warnings)
// ----------------------------------------------------------------------------

export const notices = pgTable(
  'notices',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    agreementId: uuid('agreement_id')
      .references(() => agreements.id, { onDelete: 'cascade' })
      .notNull(),
    type: varchar('type', { length: 100 }).notNull(), // e.g., 'breach_notice', 'termination_notice', 'price_escalation', 'cure_notice'
    content: text('content').notNull(),
    sentAt: timestamp('sent_at', { withTimezone: true }).defaultNow().notNull(),
    recipient: varchar('recipient', { length: 255 }).notNull(),
    deliveryReceiptUrl: text('delivery_receipt_url'),
    ...timestamps,
  },
  (table) => [
    index('notices_org_id_idx').on(table.organizationId),
    index('notices_agreement_id_idx').on(table.agreementId),
    index('notices_type_idx').on(table.type),
  ]
);

// ----------------------------------------------------------------------------
// 10. Reminders (Automated Scheduled Alerts)
// ----------------------------------------------------------------------------

export const reminders = pgTable(
  'reminders',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    entityType: varchar('entity_type', { length: 100 }).notNull(), // 'agreement', 'obligation', 'payment', 'renewal'
    entityId: uuid('entity_id').notNull(),
    remindAt: timestamp('remind_at', { withTimezone: true }).notNull(),
    message: text('message').notNull(),
    sentAt: timestamp('sent_at', { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    index('reminders_org_id_idx').on(table.organizationId),
    index('reminders_entity_idx').on(table.entityType, table.entityId),
    index('reminders_remind_at_idx').on(table.remindAt),
  ]
);

// ----------------------------------------------------------------------------
// 11. Performance Metrics (Vendor Scorecards & Telemetry)
// ----------------------------------------------------------------------------

export const performanceMetrics = pgTable(
  'performance_metrics',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    agreementId: uuid('agreement_id')
      .references(() => agreements.id, { onDelete: 'cascade' })
      .notNull(),
    metric: varchar('metric', { length: 150 }).notNull(),
    value: numeric('value', { precision: 12, scale: 4 }).notNull(),
    measuredAt: timestamp('measured_at', { withTimezone: true }).defaultNow().notNull(),
    notes: text('notes'),
    ...timestamps,
  },
  (table) => [
    index('perf_metrics_org_id_idx').on(table.organizationId),
    index('perf_metrics_agreement_id_idx').on(table.agreementId),
    index('perf_metrics_measured_at_idx').on(table.measuredAt),
  ]
);

// ----------------------------------------------------------------------------
// Drizzle Relations Definitions
// ----------------------------------------------------------------------------

export const obligationTypesRelations = relations(obligationTypes, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [obligationTypes.organizationId],
    references: [organizations.id],
  }),
  obligations: many(obligations),
}));

export const obligationsRelations = relations(obligations, ({ one }) => ({
  agreement: one(agreements, {
    fields: [obligations.agreementId],
    references: [agreements.id],
  }),
  type: one(obligationTypes, {
    fields: [obligations.typeId],
    references: [obligationTypes.id],
  }),
  owner: one(users, {
    fields: [obligations.ownerId],
    references: [users.id],
  }),
}));

export const slasRelations = relations(slas, ({ one }) => ({
  agreement: one(agreements, {
    fields: [slas.agreementId],
    references: [agreements.id],
  }),
}));

export const milestonesRelations = relations(milestones, ({ one }) => ({
  agreement: one(agreements, {
    fields: [milestones.agreementId],
    references: [agreements.id],
  }),
}));

export const deliverablesRelations = relations(deliverables, ({ one }) => ({
  agreement: one(agreements, {
    fields: [deliverables.agreementId],
    references: [agreements.id],
  }),
}));

export const invoicesRelations = relations(invoices, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [invoices.organizationId],
    references: [organizations.id],
  }),
  agreement: one(agreements, {
    fields: [invoices.agreementId],
    references: [agreements.id],
  }),
  payments: many(payments),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  agreement: one(agreements, {
    fields: [payments.agreementId],
    references: [agreements.id],
  }),
  invoice: one(invoices, {
    fields: [payments.invoiceId],
    references: [invoices.id],
  }),
}));

export const renewalsRelations = relations(renewals, ({ one }) => ({
  agreement: one(agreements, {
    fields: [renewals.agreementId],
    references: [agreements.id],
  }),
}));

export const noticesRelations = relations(notices, ({ one }) => ({
  agreement: one(agreements, {
    fields: [notices.agreementId],
    references: [agreements.id],
  }),
}));

export const remindersRelations = relations(reminders, ({ one }) => ({
  organization: one(organizations, {
    fields: [reminders.organizationId],
    references: [organizations.id],
  }),
}));

export const performanceMetricsRelations = relations(performanceMetrics, ({ one }) => ({
  agreement: one(agreements, {
    fields: [performanceMetrics.agreementId],
    references: [agreements.id],
  }),
}));

// ----------------------------------------------------------------------------
// Type Inferences
// ----------------------------------------------------------------------------

export type ObligationType = typeof obligationTypes.$inferSelect;
export type NewObligationType = typeof obligationTypes.$inferInsert;

export type Obligation = typeof obligations.$inferSelect;
export type NewObligation = typeof obligations.$inferInsert;

export type SLA = typeof slas.$inferSelect;
export type NewSLA = typeof slas.$inferInsert;

export type Milestone = typeof milestones.$inferSelect;
export type NewMilestone = typeof milestones.$inferInsert;

export type Deliverable = typeof deliverables.$inferSelect;
export type NewDeliverable = typeof deliverables.$inferInsert;

export type Invoice = typeof invoices.$inferSelect;
export type NewInvoice = typeof invoices.$inferInsert;

export type Payment = typeof payments.$inferSelect;
export type NewPayment = typeof payments.$inferInsert;

export type Renewal = typeof renewals.$inferSelect;
export type NewRenewal = typeof renewals.$inferInsert;

export type Notice = typeof notices.$inferSelect;
export type NewNotice = typeof notices.$inferInsert;

export type Reminder = typeof reminders.$inferSelect;
export type NewReminder = typeof reminders.$inferInsert;

export type PerformanceMetric = typeof performanceMetrics.$inferSelect;
export type NewPerformanceMetric = typeof performanceMetrics.$inferInsert;

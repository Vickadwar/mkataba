/**
 * ============================================================================
 * DOMAIN: Analytics, Reporting & Operational Intelligence
 * FILE: src/db/schema/analytics.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * Enterprise legal operations (LegalOps) cannot optimize what they cannot measure.
 * Identifying negotiation bottlenecks, tracking contract turnaround cycle times,
 * measuring clause deviation from standard playbooks, forecasting renewal revenues,
 * and presenting executive analytics on customized dashboards are essential to
 * reducing contract lifecycle velocity from months to days. This domain captures
 * operational KPIs, metric time series, stage cycle times, and automated reports.
 * 
 * WHAT THIS FILE DOES EXCLUSIVELY:
 * - Defines strategic corporate objectives (`kpis`).
 * - Configures report definitions and query specifications (`reports`).
 * - Stores customizable user dashboard grid layouts (`dashboards`).
 * - Schedules recurring email distribution of analytics (`report_schedules`).
 * - Stores quantitative operational time-series data points (`metrics`).
 * - Measures contract cycle velocity per stage (`cycle_times`).
 * - Measures legal language deviation from gold standards (`deviation_analyses`).
 * - Persists complex user search and filter queries (`saved_searches`).
 */

import {
  pgTable,
  uuid,
  varchar,
  text,
  numeric,
  jsonb,
  timestamp,
  index,
  uniqueIndex
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { primaryKeyId, timestamps, softDelete } from './helpers';
import { organizations, users } from './core';
import { agreements } from './agreements';
import { clauses } from './templates';

// ----------------------------------------------------------------------------
// 1. KPIs (Key Performance Indicators)
// ----------------------------------------------------------------------------

export const kpis = pgTable(
  'kpis',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    description: text('description'),
    formula: text('formula'), // e.g. "AVG(cycle_times.duration_hours)"
    target: numeric('target', { precision: 12, scale: 2 }).notNull(),
    unit: varchar('unit', { length: 50 }).default('hours').notNull(),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('kpis_org_id_idx').on(table.organizationId),
  ]
);

// ----------------------------------------------------------------------------
// 2. Reports (Configurable Analytics Engines)
// ----------------------------------------------------------------------------

export const reports = pgTable(
  'reports',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    type: varchar('type', { length: 50 }).default('custom').notNull(),
    config: jsonb('config').default({}).notNull(), // Aggregations, filters, groupings
    createdBy: uuid('created_by')
      .references(() => users.id, { onDelete: 'set null' }),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('reports_org_id_idx').on(table.organizationId),
    index('reports_created_by_idx').on(table.createdBy),
    index('reports_type_idx').on(table.type),
  ]
);

// ----------------------------------------------------------------------------
// 3. Dashboards (Visual Workspace Canvases)
// ----------------------------------------------------------------------------

export const dashboards = pgTable(
  'dashboards',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    layout: jsonb('layout').default([]).notNull(), // Array of widgets, sizes, and positioning
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('dashboards_org_id_idx').on(table.organizationId),
  ]
);

// ----------------------------------------------------------------------------
// 4. Report Schedules (Automated Cron Exports)
// ----------------------------------------------------------------------------

export const reportSchedules = pgTable(
  'report_schedules',
  {
    id: primaryKeyId(),
    reportId: uuid('report_id')
      .references(() => reports.id, { onDelete: 'cascade' })
      .notNull(),
    cron: varchar('cron', { length: 100 }).notNull(), // e.g. "0 9 * * 1" (Every Monday at 9am)
    recipients: jsonb('recipients').default([]).notNull(), // Email array
    lastRunAt: timestamp('last_run_at', { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    index('report_schedules_report_id_idx').on(table.reportId),
  ]
);

// ----------------------------------------------------------------------------
// 5. Metrics (Time-Series Metric Log)
// ----------------------------------------------------------------------------

export const metrics = pgTable(
  'metrics',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 150 }).notNull(), // e.g. "active_contracts_count", "portfolio_arr"
    value: numeric('value', { precision: 16, scale: 4 }).notNull(),
    dimension: varchar('dimension', { length: 100 }), // e.g. "region:EMEA", "type:MSA"
    recordedAt: timestamp('recorded_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('metrics_org_id_idx').on(table.organizationId),
    index('metrics_name_idx').on(table.name),
    index('metrics_recorded_at_idx').on(table.recordedAt),
  ]
);

// ----------------------------------------------------------------------------
// 6. Cycle Times (Velocity Telemetry Per Negotiation Stage)
// ----------------------------------------------------------------------------

export const cycleTimes = pgTable(
  'cycle_times',
  {
    id: primaryKeyId(),
    agreementId: uuid('agreement_id')
      .references(() => agreements.id, { onDelete: 'cascade' })
      .notNull(),
    stage: varchar('stage', { length: 100 }).notNull(), // e.g., 'authoring', 'internal_approval', 'counterparty_review', 'signing'
    durationHours: numeric('duration_hours', { precision: 10, scale: 2 }).notNull(),
    recordedAt: timestamp('recorded_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('cycle_times_agreement_id_idx').on(table.agreementId),
    index('cycle_times_stage_idx').on(table.stage),
  ]
);

// ----------------------------------------------------------------------------
// 7. Deviation Analyses (Clause Drift Scoring)
// ----------------------------------------------------------------------------

export const deviationAnalyses = pgTable(
  'deviation_analyses',
  {
    id: primaryKeyId(),
    agreementId: uuid('agreement_id')
      .references(() => agreements.id, { onDelete: 'cascade' })
      .notNull(),
    clauseId: uuid('clause_id')
      .references(() => clauses.id, { onDelete: 'cascade' })
      .notNull(),
    standardClauseId: uuid('standard_clause_id')
      .references(() => clauses.id, { onDelete: 'cascade' })
      .notNull(),
    deviationScore: numeric('deviation_score', { precision: 5, scale: 4 }).notNull(), // 0.0000 (Exact match) to 1.0000 (Complete rewrite)
    details: jsonb('details').default({}).notNull(), // Insertion/deletion ratios, risk delta
    ...timestamps,
  },
  (table) => [
    index('deviation_analyses_agreement_id_idx').on(table.agreementId),
    index('deviation_analyses_clause_id_idx').on(table.clauseId),
    index('deviation_analyses_standard_id_idx').on(table.standardClauseId),
  ]
);

// ----------------------------------------------------------------------------
// 8. Saved Searches (User Query Bookmarks)
// ----------------------------------------------------------------------------

export const savedSearches = pgTable(
  'saved_searches',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    query: jsonb('query').notNull(), // Filter parameters (counterparty, dates, value, status, clauses)
    ...timestamps,
  },
  (table) => [
    index('saved_searches_org_id_idx').on(table.organizationId),
    index('saved_searches_user_id_idx').on(table.userId),
  ]
);

// ----------------------------------------------------------------------------
// Drizzle Relations Definitions
// ----------------------------------------------------------------------------

export const kpisRelations = relations(kpis, ({ one }) => ({
  organization: one(organizations, {
    fields: [kpis.organizationId],
    references: [organizations.id],
  }),
}));

export const reportsRelations = relations(reports, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [reports.organizationId],
    references: [organizations.id],
  }),
  createdByUser: one(users, {
    fields: [reports.createdBy],
    references: [users.id],
  }),
  schedules: many(reportSchedules),
}));

export const dashboardsRelations = relations(dashboards, ({ one }) => ({
  organization: one(organizations, {
    fields: [dashboards.organizationId],
    references: [organizations.id],
  }),
}));

export const reportSchedulesRelations = relations(reportSchedules, ({ one }) => ({
  report: one(reports, {
    fields: [reportSchedules.reportId],
    references: [reports.id],
  }),
}));

export const metricsRelations = relations(metrics, ({ one }) => ({
  organization: one(organizations, {
    fields: [metrics.organizationId],
    references: [organizations.id],
  }),
}));

export const cycleTimesRelations = relations(cycleTimes, ({ one }) => ({
  agreement: one(agreements, {
    fields: [cycleTimes.agreementId],
    references: [agreements.id],
  }),
}));

export const deviationAnalysesRelations = relations(deviationAnalyses, ({ one }) => ({
  agreement: one(agreements, {
    fields: [deviationAnalyses.agreementId],
    references: [agreements.id],
  }),
  clause: one(clauses, {
    fields: [deviationAnalyses.clauseId],
    references: [clauses.id],
    relationName: 'analyzed_clause',
  }),
  standardClause: one(clauses, {
    fields: [deviationAnalyses.standardClauseId],
    references: [clauses.id],
    relationName: 'standard_playbook_clause',
  }),
}));

export const savedSearchesRelations = relations(savedSearches, ({ one }) => ({
  organization: one(organizations, {
    fields: [savedSearches.organizationId],
    references: [organizations.id],
  }),
  user: one(users, {
    fields: [savedSearches.userId],
    references: [users.id],
  }),
}));

// ----------------------------------------------------------------------------
// Type Inferences
// ----------------------------------------------------------------------------

export type KPI = typeof kpis.$inferSelect;
export type NewKPI = typeof kpis.$inferInsert;

export type Report = typeof reports.$inferSelect;
export type NewReport = typeof reports.$inferInsert;

export type Dashboard = typeof dashboards.$inferSelect;
export type NewDashboard = typeof dashboards.$inferInsert;

export type ReportSchedule = typeof reportSchedules.$inferSelect;
export type NewReportSchedule = typeof reportSchedules.$inferInsert;

export type Metric = typeof metrics.$inferSelect;
export type NewMetric = typeof metrics.$inferInsert;

export type CycleTime = typeof cycleTimes.$inferSelect;
export type NewCycleTime = typeof cycleTimes.$inferInsert;

export type DeviationAnalysis = typeof deviationAnalyses.$inferSelect;
export type NewDeviationAnalysis = typeof deviationAnalyses.$inferInsert;

export type SavedSearch = typeof savedSearches.$inferSelect;
export type NewSavedSearch = typeof savedSearches.$inferInsert;

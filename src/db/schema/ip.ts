/**
 * ============================================================================
 * DOMAIN: Intellectual Property, Trademarks & Brand Asset Management
 * FILE: src/db/schema/ip.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * Enterprise organizations and multinational corporations manage vital legal IP assets,
 * including brand names, service marks, logos, and patents across various international
 * patent/trademark registries (US PTO, EUIPO, KIPI, UK IPO). Trademarks live on strict
 * 10-year statutory renewal cutoffs. Missing a renewal window causes asset abandonment.
 * 
 * WHAT THIS FILE DOES EXCLUSIVELY:
 * - Tracks corporate trademark filings and certificates (`trademarks`).
 * - Maps Nice Classification categories (`trademark_classes`).
 * - Manages statutory 10-year renewal deadlines and reminders (`trademark_renewals`).
 */

import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  jsonb,
  boolean,
  index,
  uniqueIndex
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { primaryKeyId, timestamps, softDelete } from './helpers';
import { organizations, users } from './core';

// ----------------------------------------------------------------------------
// 1. Trademarks (Corporate Trademarks, Wordmarks, Logos & Service Marks)
// ----------------------------------------------------------------------------

export const trademarks = pgTable(
  'trademarks',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    markName: varchar('mark_name', { length: 255 }).notNull(),
    markType: varchar('mark_type', { length: 50 }).default('wordmark').notNull(), // 'wordmark', 'logo', 'combined', 'service_mark'
    applicationNumber: varchar('application_number', { length: 100 }),
    registrationNumber: varchar('registration_number', { length: 100 }),
    jurisdiction: varchar('jurisdiction', { length: 100 }).notNull(), // e.g. 'United States (USPTO)', 'European Union (EUIPO)', 'Kenya (KIPI)', 'United Kingdom (UKIPO)'
    niceClasses: jsonb('nice_classes').default([]).notNull(), // e.g. ["Class 9 (Software)", "Class 42 (Cloud SaaS)"]
    filingDate: timestamp('filing_date', { withTimezone: true }),
    registrationDate: timestamp('registration_date', { withTimezone: true }),
    renewalDate: timestamp('renewal_date', { withTimezone: true }),
    status: varchar('status', { length: 50 }).default('registered').notNull(), // 'registered', 'pending_examination', 'published', 'renewed', 'expired'
    attorneyOfRecord: varchar('attorney_of_record', { length: 255 }),
    imageUrl: text('image_url'),
    description: text('description'),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('trademarks_org_id_idx').on(table.organizationId),
    index('trademarks_reg_num_idx').on(table.registrationNumber),
    index('trademarks_app_num_idx').on(table.applicationNumber),
    index('trademarks_status_idx').on(table.status),
    index('trademarks_renewal_date_idx').on(table.renewalDate),
  ]
);

// ----------------------------------------------------------------------------
// 2. Trademark Renewals (10-Year Statutory Milestone Records)
// ----------------------------------------------------------------------------

export const trademarkRenewals = pgTable(
  'trademark_renewals',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    trademarkId: uuid('trademark_id')
      .references(() => trademarks.id, { onDelete: 'cascade' })
      .notNull(),
    renewalDueDate: timestamp('renewal_due_date', { withTimezone: true }).notNull(),
    gracePeriodEndDate: timestamp('grace_period_end_date', { withTimezone: true }),
    status: varchar('status', { length: 50 }).default('pending').notNull(), // 'pending', 'filed', 'completed'
    filedAt: timestamp('filed_at', { withTimezone: true }),
    notes: text('notes'),
    ...timestamps,
  },
  (table) => [
    index('trademark_renewals_org_idx').on(table.organizationId),
    index('trademark_renewals_tm_idx').on(table.trademarkId),
    index('trademark_renewals_due_idx').on(table.renewalDueDate),
  ]
);

// ----------------------------------------------------------------------------
// Relations
// ----------------------------------------------------------------------------

export const trademarksRelations = relations(trademarks, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [trademarks.organizationId],
    references: [organizations.id],
  }),
  renewals: many(trademarkRenewals),
}));

export const trademarkRenewalsRelations = relations(trademarkRenewals, ({ one }) => ({
  trademark: one(trademarks, {
    fields: [trademarkRenewals.trademarkId],
    references: [trademarks.id],
  }),
}));

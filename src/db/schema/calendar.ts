/**
 * ============================================================================
 * DOMAIN: Contract Calendar, Deadlines, Milestones & External Sync
 * FILE: src/db/schema/calendar.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * Contract Lifecycle Management is fundamentally temporal. Contracts live and die by
 * strict calendar dates:
 * - 30/60/90-day auto-renewal notice cutoffs (miss it, and you're locked into a 1-year renewal!)
 * - Payment installments and delivery acceptance deadlines
 * - Internal Board and Legal review meetings
 * - Regulatory compliance audits and annual SLA reviews
 * 
 * HOW CALENDAR IS MANAGED IN MKATABA:
 * 1. UNIFIED TIMELINE:
 *    - Automatically synthesizes events from `agreements` (effective/expiry/renewal dates),
 *      `obligations` (due dates), and `payments` (due dates).
 * 2. CUSTOM & SCHEDULED MEETINGS:
 *    - Allows legal and sales teams to schedule deal-specific negotiation calls.
 * 3. EXTERNAL CALENDAR FEEDS:
 *    - Provides private iCal/CalDAV feeds and OAuth sync for Google Calendar & Microsoft Outlook.
 * 4. UI INTEGRATION:
 *    - Direct data model for React Day Picker, FullCalendar, and custom Shadcn month/week views.
 */

import {
  pgTable,
  uuid,
  varchar,
  text,
  boolean,
  timestamp,
  jsonb,
  index,
  uniqueIndex
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { primaryKeyId, timestamps, softDelete } from './helpers';
import { organizations, users } from './core';
import { agreements } from './agreements';
import { obligations } from './obligations';
import { contacts } from './parties';

// ----------------------------------------------------------------------------
// 1. Calendar Events (Contract Critical Path & Deadlines)
// ----------------------------------------------------------------------------

export const calendarEvents = pgTable(
  'calendar_events',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    agreementId: uuid('agreement_id')
      .references(() => agreements.id, { onDelete: 'cascade' }), // Optional link to agreement
    obligationId: uuid('obligation_id')
      .references(() => obligations.id, { onDelete: 'cascade' }), // Optional link to obligation
    title: varchar('title', { length: 255 }).notNull(),
    description: text('description'),
    startAt: timestamp('start_at', { withTimezone: true }).notNull(),
    endAt: timestamp('end_at', { withTimezone: true }).notNull(),
    isAllDay: boolean('is_all_day').default(false).notNull(),
    eventType: varchar('event_type', { length: 50 }).default('custom').notNull(),
    // Types: 'renewal_deadline', 'obligation_milestone', 'payment_due', 'signature_expiry', 'legal_review', 'custom'
    location: varchar('location', { length: 255 }), // Meeting room or Zoom/Teams URL
    color: varchar('color', { length: 30 }).default('#813FD6').notNull(), // Hex color for calendar render
    status: varchar('status', { length: 50 }).default('scheduled').notNull(), // 'scheduled', 'completed', 'cancelled'
    createdBy: uuid('created_by')
      .references(() => users.id, { onDelete: 'set null' }),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('calendar_events_org_id_idx').on(table.organizationId),
    index('calendar_events_obligation_id_idx').on(table.obligationId),
    index('calendar_events_created_by_idx').on(table.createdBy),
    index('calendar_events_agreement_id_idx').on(table.agreementId),
    index('calendar_events_dates_idx').on(table.organizationId, table.startAt, table.endAt),
    index('calendar_events_type_idx').on(table.eventType),
  ]
);

// ----------------------------------------------------------------------------
// 2. Calendar Attendees (Internal Team Members & Counterparty Signatories)
// ----------------------------------------------------------------------------

export const calendarAttendees = pgTable(
  'calendar_attendees',
  {
    id: primaryKeyId(),
    eventId: uuid('event_id')
      .references(() => calendarEvents.id, { onDelete: 'cascade' })
      .notNull(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' }), // Internal attendee
    contactId: uuid('contact_id')
      .references(() => contacts.id, { onDelete: 'cascade' }), // External counterparty attendee
    email: varchar('email', { length: 255 }).notNull(),
    name: varchar('name', { length: 255 }),
    status: varchar('status', { length: 50 }).default('invited').notNull(), // 'invited', 'accepted', 'declined', 'tentative'
    ...timestamps,
  },
  (table) => [
    index('cal_attendees_event_id_idx').on(table.eventId),
    index('cal_attendees_user_id_idx').on(table.userId),
    index('cal_attendees_contact_id_idx').on(table.contactId),
    uniqueIndex('cal_attendees_unique_email').on(table.eventId, table.email),
  ]
);

// ----------------------------------------------------------------------------
// 3. Calendar Integrations (Google Calendar, Outlook & iCal Sync)
// ----------------------------------------------------------------------------

export const calendarIntegrations = pgTable(
  'calendar_integrations',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    provider: varchar('provider', { length: 50 }).notNull(), // 'google_calendar', 'microsoft_outlook', 'ical_feed'
    feedToken: varchar('feed_token', { length: 128 }).notNull(), // Secure token for subscribed iCal feed
    externalCalendarId: varchar('external_calendar_id', { length: 255 }),
    syncToken: text('sync_token'), // Delta sync token for Google/Outlook APIs
    lastSyncAt: timestamp('last_sync_at', { withTimezone: true }),
    isActive: boolean('is_active').default(true).notNull(),
    ...timestamps,
  },
  (table) => [
    index('cal_integrations_org_id_idx').on(table.organizationId),
    index('cal_integrations_user_id_idx').on(table.userId),
    uniqueIndex('cal_integrations_feed_token_unique').on(table.feedToken),
  ]
);

// ----------------------------------------------------------------------------
// Drizzle Relations Definitions
// ----------------------------------------------------------------------------

export const calendarEventsRelations = relations(calendarEvents, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [calendarEvents.organizationId],
    references: [organizations.id],
  }),
  agreement: one(agreements, {
    fields: [calendarEvents.agreementId],
    references: [agreements.id],
  }),
  obligation: one(obligations, {
    fields: [calendarEvents.obligationId],
    references: [obligations.id],
  }),
  createdByUser: one(users, {
    fields: [calendarEvents.createdBy],
    references: [users.id],
  }),
  attendees: many(calendarAttendees),
}));

export const calendarAttendeesRelations = relations(calendarAttendees, ({ one }) => ({
  event: one(calendarEvents, {
    fields: [calendarAttendees.eventId],
    references: [calendarEvents.id],
  }),
  user: one(users, {
    fields: [calendarAttendees.userId],
    references: [users.id],
  }),
  contact: one(contacts, {
    fields: [calendarAttendees.contactId],
    references: [contacts.id],
  }),
}));

export const calendarIntegrationsRelations = relations(calendarIntegrations, ({ one }) => ({
  organization: one(organizations, {
    fields: [calendarIntegrations.organizationId],
    references: [organizations.id],
  }),
  user: one(users, {
    fields: [calendarIntegrations.userId],
    references: [users.id],
  }),
}));

// ----------------------------------------------------------------------------
// Type Inferences
// ----------------------------------------------------------------------------

export type CalendarEvent = typeof calendarEvents.$inferSelect;
export type NewCalendarEvent = typeof calendarEvents.$inferInsert;

export type CalendarAttendee = typeof calendarAttendees.$inferSelect;
export type NewCalendarAttendee = typeof calendarAttendees.$inferInsert;

export type CalendarIntegration = typeof calendarIntegrations.$inferSelect;
export type NewCalendarIntegration = typeof calendarIntegrations.$inferInsert;

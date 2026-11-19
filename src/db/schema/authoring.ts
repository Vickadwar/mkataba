/**
 * ============================================================================
 * DOMAIN: Authoring, Redlining & Negotiation
 * FILE: src/db/schema/authoring.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * Contract negotiations are high-stakes, iterative, and multi-turn. Redlining
 * contracts in offline Word files results in lost context, unvetted changes, and
 * fractured audit trails. This domain powers in-browser rich-text collaborative
 * authoring, structured section decomposition, granular delta tracking (redlines/diffs),
 * threaded clause comments (Google Docs-style), formal change requests, and live
 * counterparty negotiation sessions with tracked bargaining positions.
 * 
 * WHAT THIS FILE DOES EXCLUSIVELY:
 * - Manages working contract workspaces (`drafts`).
 * - Breaks contracts into modular editable blocks (`draft_sections`).
 * - Captures immutable drafting milestones (`revisions`).
 * - Stores machine-readable token diffs and legal redlines (`redlines`).
 * - Provides multi-entity threaded discussions and resolutions (`comments`).
 * - Handles formal customer/vendor modification requests (`change_requests`).
 * - Orchestrates time-bound negotiation meetings and portal access (`negotiation_sessions`).
 * - Records concessions, fallback strategies, and compromises (`negotiation_positions`).
 */

import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  jsonb,
  timestamp,
  index,
  uniqueIndex,
  foreignKey
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { primaryKeyId, timestamps, softDelete } from './helpers';
import { organizations, users } from './core';
import { agreements } from './agreements';
import { templates, clauses } from './templates';
import { companies } from './parties';

// ----------------------------------------------------------------------------
// 1. Drafts (Active Collaborative Document Working Canvas)
// ----------------------------------------------------------------------------

export const drafts = pgTable(
  'drafts',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    agreementId: uuid('agreement_id')
      .references(() => agreements.id, { onDelete: 'cascade' })
      .notNull(),
    templateId: uuid('template_id')
      .references(() => templates.id, { onDelete: 'set null' }),
    status: varchar('status', { length: 50 }).default('in_progress').notNull(),
    createdBy: uuid('created_by')
      .references(() => users.id, { onDelete: 'set null' }),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('drafts_org_id_idx').on(table.organizationId),
    index('drafts_agreement_id_idx').on(table.agreementId),
    index('drafts_status_idx').on(table.status),
    index('drafts_template_id_idx').on(table.templateId),
    index('drafts_created_by_idx').on(table.createdBy),
  ]
);

// ----------------------------------------------------------------------------
// 2. Draft Sections (Modular Document Blocks & Headings)
// ----------------------------------------------------------------------------

export const draftSections = pgTable(
  'draft_sections',
  {
    id: primaryKeyId(),
    draftId: uuid('draft_id')
      .references(() => drafts.id, { onDelete: 'cascade' })
      .notNull(),
    sectionType: varchar('section_type', { length: 50 }).default('clause').notNull(), // 'preamble', 'recital', 'clause', 'signature_block', 'exhibit'
    title: varchar('title', { length: 255 }),
    content: jsonb('content').notNull(), // Section ProseMirror/Tiptap node JSON
    order: integer('order').default(0).notNull(),
    ...timestamps,
  },
  (table) => [
    index('draft_sections_draft_id_idx').on(table.draftId),
    index('draft_sections_order_idx').on(table.draftId, table.order),
  ]
);

// ----------------------------------------------------------------------------
// 3. Revisions (Snapshot History of Document States)
// ----------------------------------------------------------------------------

export const revisions = pgTable(
  'revisions',
  {
    id: primaryKeyId(),
    draftId: uuid('draft_id')
      .references(() => drafts.id, { onDelete: 'cascade' })
      .notNull(),
    versionNumber: integer('version_number').notNull(),
    content: jsonb('content').notNull(), // Full snapshot JSON
    createdBy: uuid('created_by').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('revisions_draft_id_idx').on(table.draftId),
    index('revisions_created_by_idx').on(table.createdBy),
    uniqueIndex('revisions_draft_version_unique').on(table.draftId, table.versionNumber),
  ]
);

// ----------------------------------------------------------------------------
// 4. Redlines (Track-Changes & Word-Level Diffs)
// ----------------------------------------------------------------------------

export const redlines = pgTable(
  'redlines',
  {
    id: primaryKeyId(),
    revisionId: uuid('revision_id')
      .references(() => revisions.id, { onDelete: 'cascade' })
      .notNull(),
    fromVersionId: uuid('from_version_id')
      .references(() => revisions.id, { onDelete: 'cascade' })
      .notNull(),
    toVersionId: uuid('to_version_id')
      .references(() => revisions.id, { onDelete: 'cascade' })
      .notNull(),
    diff: jsonb('diff').notNull(), // Structured token-level insertion/deletion diff
    status: varchar('status', { length: 50 }).default('suggested').notNull(),
    authorId: uuid('author_id').references(() => users.id, { onDelete: 'set null' }),
    decidedBy: uuid('decided_by').references(() => users.id, { onDelete: 'set null' }),
    decidedAt: timestamp('decided_at', { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    index('redlines_revision_id_idx').on(table.revisionId),
    index('redlines_versions_idx').on(table.fromVersionId, table.toVersionId),
    index('redlines_status_idx').on(table.status),
    index('redlines_to_version_idx').on(table.toVersionId),
    index('redlines_author_id_idx').on(table.authorId),
    index('redlines_decided_by_idx').on(table.decidedBy),
  ]
);

// ----------------------------------------------------------------------------
// 5. Comments (Threaded Document & Clause Discussions)
// ----------------------------------------------------------------------------

export const comments = pgTable(
  'comments',
  {
    id: primaryKeyId(),
    entityType: varchar('entity_type', { length: 50 }).notNull(), // 'draft', 'draft_section', 'agreement', 'clause'
    entityId: uuid('entity_id').notNull(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    content: text('content').notNull(),
    parentId: uuid('parent_id'),
    resolvedAt: timestamp('resolved_at', { withTimezone: true }),
    resolvedBy: uuid('resolved_by').references(() => users.id, { onDelete: 'set null' }),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('comments_entity_idx').on(table.entityType, table.entityId),
    index('comments_user_id_idx').on(table.userId),
    index('comments_parent_id_idx').on(table.parentId),
    index('comments_resolved_by_idx').on(table.resolvedBy),
    foreignKey({
      columns: [table.parentId],
      foreignColumns: [table.id],
      name: 'comments_parent_id_fk',
    }).onDelete('cascade'),
  ]
);

// ----------------------------------------------------------------------------
// 6. Change Requests (Formal Counterparty / Department Proposals)
// ----------------------------------------------------------------------------

export const changeRequests = pgTable(
  'change_requests',
  {
    id: primaryKeyId(),
    agreementId: uuid('agreement_id')
      .references(() => agreements.id, { onDelete: 'cascade' })
      .notNull(),
    requestedBy: uuid('requested_by')
      .references(() => users.id, { onDelete: 'set null' }),
    status: varchar('status', { length: 50 }).default('pending').notNull(),
    description: text('description').notNull(),
    changes: jsonb('changes').notNull(), // Specific clauses or terms targeted
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('change_requests_agreement_id_idx').on(table.agreementId),
    index('change_requests_status_idx').on(table.status),
    index('change_requests_requested_by_idx').on(table.requestedBy),
  ]
);

// ----------------------------------------------------------------------------
// 7. Negotiation Sessions (Dedicated Counterparty Collaboration)
// ----------------------------------------------------------------------------

export const negotiationSessions = pgTable(
  'negotiation_sessions',
  {
    id: primaryKeyId(),
    agreementId: uuid('agreement_id')
      .references(() => agreements.id, { onDelete: 'cascade' })
      .notNull(),
    counterpartyId: uuid('counterparty_id')
      .references(() => companies.id, { onDelete: 'cascade' })
      .notNull(),
    status: varchar('status', { length: 50 }).default('active').notNull(),
    startedAt: timestamp('started_at', { withTimezone: true }).defaultNow().notNull(),
    endedAt: timestamp('ended_at', { withTimezone: true }),
    notes: text('notes'),
    ...timestamps,
  },
  (table) => [
    index('negotiation_sessions_agreement_id_idx').on(table.agreementId),
    index('negotiation_sessions_counterparty_id_idx').on(table.counterpartyId),
    index('negotiation_sessions_status_idx').on(table.status),
  ]
);

// ----------------------------------------------------------------------------
// 8. Negotiation Positions (Bargaining Stances & Concessions)
// ----------------------------------------------------------------------------

export const negotiationPositions = pgTable(
  'negotiation_positions',
  {
    id: primaryKeyId(),
    sessionId: uuid('session_id')
      .references(() => negotiationSessions.id, { onDelete: 'cascade' })
      .notNull(),
    clauseId: uuid('clause_id')
      .references(() => clauses.id, { onDelete: 'cascade' })
      .notNull(),
    position: text('position').notNull(), // Proposed language or requirement
    rationale: text('rationale'), // Legal or commercial justification
    status: varchar('status', { length: 50 }).default('proposed').notNull(),
    ...timestamps,
  },
  (table) => [
    index('negotiation_positions_session_id_idx').on(table.sessionId),
    index('negotiation_positions_clause_id_idx').on(table.clauseId),
    index('negotiation_positions_status_idx').on(table.status),
  ]
);

// ----------------------------------------------------------------------------
// Drizzle Relations Definitions
// ----------------------------------------------------------------------------

export const draftsRelations = relations(drafts, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [drafts.organizationId],
    references: [organizations.id],
  }),
  agreement: one(agreements, {
    fields: [drafts.agreementId],
    references: [agreements.id],
  }),
  template: one(templates, {
    fields: [drafts.templateId],
    references: [templates.id],
  }),
  createdByUser: one(users, {
    fields: [drafts.createdBy],
    references: [users.id],
  }),
  sections: many(draftSections),
  revisions: many(revisions),
}));

export const draftSectionsRelations = relations(draftSections, ({ one }) => ({
  draft: one(drafts, {
    fields: [draftSections.draftId],
    references: [drafts.id],
  }),
}));

export const revisionsRelations = relations(revisions, ({ one, many }) => ({
  draft: one(drafts, {
    fields: [revisions.draftId],
    references: [drafts.id],
  }),
  createdByUser: one(users, {
    fields: [revisions.createdBy],
    references: [users.id],
  }),
  outgoingRedlines: many(redlines, { relationName: 'from_revision' }),
  incomingRedlines: many(redlines, { relationName: 'to_revision' }),
}));

export const redlinesRelations = relations(redlines, ({ one }) => ({
  revision: one(revisions, {
    fields: [redlines.revisionId],
    references: [revisions.id],
  }),
  fromRevision: one(revisions, {
    fields: [redlines.fromVersionId],
    references: [revisions.id],
    relationName: 'from_revision',
  }),
  toRevision: one(revisions, {
    fields: [redlines.toVersionId],
    references: [revisions.id],
    relationName: 'to_revision',
  }),
  author: one(users, {
    fields: [redlines.authorId],
    references: [users.id],
  }),
}));

export const commentsRelations = relations(comments, ({ one, many }) => ({
  author: one(users, {
    fields: [comments.userId],
    references: [users.id],
  }),
  parentComment: one(comments, {
    fields: [comments.parentId],
    references: [comments.id],
    relationName: 'threaded_comments',
  }),
  childComments: many(comments, {
    relationName: 'threaded_comments',
  }),
}));

export const changeRequestsRelations = relations(changeRequests, ({ one }) => ({
  agreement: one(agreements, {
    fields: [changeRequests.agreementId],
    references: [agreements.id],
  }),
  requester: one(users, {
    fields: [changeRequests.requestedBy],
    references: [users.id],
  }),
}));

export const negotiationSessionsRelations = relations(negotiationSessions, ({ one, many }) => ({
  agreement: one(agreements, {
    fields: [negotiationSessions.agreementId],
    references: [agreements.id],
  }),
  counterparty: one(companies, {
    fields: [negotiationSessions.counterpartyId],
    references: [companies.id],
  }),
  positions: many(negotiationPositions),
}));

export const negotiationPositionsRelations = relations(negotiationPositions, ({ one }) => ({
  session: one(negotiationSessions, {
    fields: [negotiationPositions.sessionId],
    references: [negotiationSessions.id],
  }),
  clause: one(clauses, {
    fields: [negotiationPositions.clauseId],
    references: [clauses.id],
  }),
}));

// ----------------------------------------------------------------------------
// Type Inferences
// ----------------------------------------------------------------------------

export type Draft = typeof drafts.$inferSelect;
export type NewDraft = typeof drafts.$inferInsert;

export type DraftSection = typeof draftSections.$inferSelect;
export type NewDraftSection = typeof draftSections.$inferInsert;

export type Revision = typeof revisions.$inferSelect;
export type NewRevision = typeof revisions.$inferInsert;

export type Redline = typeof redlines.$inferSelect;
export type NewRedline = typeof redlines.$inferInsert;

export type Comment = typeof comments.$inferSelect;
export type NewComment = typeof comments.$inferInsert;

export type ChangeRequest = typeof changeRequests.$inferSelect;
export type NewChangeRequest = typeof changeRequests.$inferInsert;

export type NegotiationSession = typeof negotiationSessions.$inferSelect;
export type NewNegotiationSession = typeof negotiationSessions.$inferInsert;

export type NegotiationPosition = typeof negotiationPositions.$inferSelect;
export type NewNegotiationPosition = typeof negotiationPositions.$inferInsert;

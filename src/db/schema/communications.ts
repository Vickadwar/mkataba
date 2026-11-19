/**
 * ============================================================================
 * DOMAIN: Communications, Multi-Channel Notifications, Mentions & In-App Chat
 * FILE: src/db/schema/communications.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * Contract management requires continuous, high-touch communication across internal
 * deal teams (Legal, Sales, Finance, Executive Approvers) and external counterparties.
 * Critical contract milestones fail when communication is fragmented across disconnected
 * tools. This domain establishes a unified omni-channel communication infrastructure:
 * 
 * 1. MULTI-CHANNEL NOTIFICATIONS:
 *    - In-App Notification Center (real-time badge count, toast alerts, deep action URLs)
 *    - Email (via Resend / SendGrid / Supabase SMTP for approvals, signatures, and renewals)
 *    - SMS & WhatsApp (via Twilio / Africa's Talking for urgent approvals and deadline warnings)
 *    - Webhooks & Chatbots (Slack / Microsoft Teams deal desk channels)
 * 
 * 2. COLLABORATIVE MENTIONS (@mention):
 *    - Allows users to tag teammates inside contract clauses, comments, and tasks.
 *    - Automatically routes contextual notifications based on user preferences.
 * 
 * 3. REAL-TIME DEAL INBOX & NEGOTIATION CHAT:
 *    - Agreement Internal Deal Rooms (isolated collaboration for internal counsel & sales)
 *    - Counterparty Negotiation Rooms (secure external chat with customer/vendor counsel)
 *    - Direct 1-on-1 messaging between team members
 *    - Integrated with Supabase Realtime for instant messaging and presence indicators
 * 
 * 4. GRANULAR PREFERENCES & DELIVERY OBSERVABILITY:
 *    - Per-user notification matrix (Email, SMS, In-App toggles per event)
 *    - Delivery attempt audit trail (provider message ID, delivery status, latency, bounce tracking)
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
// 1. Notification Templates (Customizable Message Layouts per Channel)
// ----------------------------------------------------------------------------

export const notificationTemplates = pgTable(
  'notification_templates',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' }), // Nullable for global defaults, set for tenant custom branding
    eventKey: varchar('event_key', { length: 100 }).notNull(), // e.g., 'approval_requested', 'contract_expiring', 'user_mentioned'
    channel: varchar('channel', { length: 50 }).notNull(), // 'in_app', 'email', 'sms', 'whatsapp', 'slack'
    subjectTemplate: text('subject_template'), // e.g. "Action Required: {{contract_title}} requires your approval"
    bodyTemplate: text('body_template').notNull(), // HTML / Markdown / Plain Text with {{variable}} tokens
    variables: jsonb('variables').default([]).notNull(), // Schema of supported placeholders
    isActive: boolean('is_active').default(true).notNull(),
    ...timestamps,
  },
  (table) => [
    index('notif_templates_org_id_idx').on(table.organizationId),
    index('notif_templates_event_idx').on(table.eventKey),
    index('notif_templates_channel_idx').on(table.channel),
  ]
);

// ----------------------------------------------------------------------------
// 2. Notification Preferences (User Opt-in / Opt-out Matrix)
// ----------------------------------------------------------------------------

export const notificationPreferences = pgTable(
  'notification_preferences',
  {
    id: primaryKeyId(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    eventKey: varchar('event_key', { length: 100 }).notNull(), // e.g., 'approval_requested', 'mention', 'contract_signed'
    inAppEnabled: boolean('in_app_enabled').default(true).notNull(),
    emailEnabled: boolean('email_enabled').default(true).notNull(),
    smsEnabled: boolean('sms_enabled').default(false).notNull(),
    slackEnabled: boolean('slack_enabled').default(false).notNull(),
    ...timestamps,
  },
  (table) => [
    index('notif_prefs_user_id_idx').on(table.userId),
    index('notif_prefs_org_id_idx').on(table.organizationId),
    uniqueIndex('notif_prefs_user_event_unique').on(table.userId, table.eventKey),
  ]
);

// ----------------------------------------------------------------------------
// 3. Notifications (In-App Notification Center & Queue)
// ----------------------------------------------------------------------------

export const notifications = pgTable(
  'notifications',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    eventKey: varchar('event_key', { length: 100 }).notNull(),
    type: varchar('type', { length: 50 }).default('info').notNull(), // 'info', 'warning', 'action_required', 'approval_requested'
    title: varchar('title', { length: 255 }).notNull(),
    message: text('message').notNull(),
    actionUrl: text('action_url'), // Deep link directly to contract clause, comment thread, or signature page
    priority: varchar('priority', { length: 50 }).default('medium').notNull(), // 'low', 'medium', 'high', 'urgent'
    isRead: boolean('is_read').default(false).notNull(),
    readAt: timestamp('read_at', { withTimezone: true }),
    metadata: jsonb('metadata').default({}).notNull(), // Actor info, agreement title, entity references
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('notifications_org_id_idx').on(table.organizationId),
    index('notifications_org_user_unread_idx').on(table.organizationId, table.userId, table.isRead, table.createdAt),
    index('notifications_user_id_idx').on(table.userId),
    index('notifications_read_idx').on(table.userId, table.isRead),
    index('notifications_created_at_idx').on(table.createdAt),
  ]
);

// ----------------------------------------------------------------------------
// 4. Notification Deliveries (Audit Trail for External Email / SMS Dispatch)
// ----------------------------------------------------------------------------

export const notificationDeliveries = pgTable(
  'notification_deliveries',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    notificationId: uuid('notification_id')
      .references(() => notifications.id, { onDelete: 'cascade' })
      .notNull(),
    channel: varchar('channel', { length: 50 }).notNull(), // 'email', 'sms', 'whatsapp', 'slack'
    recipientAddress: varchar('recipient_address', { length: 255 }).notNull(), // Email address, phone number, or webhook URL
    status: varchar('status', { length: 50 }).default('queued').notNull(), // 'queued', 'sent', 'delivered', 'failed', 'bounced'
    externalMessageId: varchar('external_message_id', { length: 255 }), // Resend email ID, Twilio SMS SID
    errorMessage: text('errorMessage'),
    sentAt: timestamp('sent_at', { withTimezone: true }),
    deliveredAt: timestamp('delivered_at', { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    index('notif_deliveries_org_id_idx').on(table.organizationId),
    index('notif_deliveries_org_status_idx').on(table.organizationId, table.status),
    index('notif_deliveries_notif_id_idx').on(table.notificationId),
    index('notif_deliveries_status_idx').on(table.status),
    index('notif_deliveries_external_id_idx').on(table.externalMessageId),
  ]
);

// ----------------------------------------------------------------------------
// 5. Mentions (@mention Tracking across Documents, Comments & Chat)
// ----------------------------------------------------------------------------

export const mentions = pgTable(
  'mentions',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    entityType: varchar('entity_type', { length: 50 }).notNull(), // 'comment', 'message', 'redline', 'task'
    entityId: uuid('entity_id').notNull(),
    mentionedUserId: uuid('mentioned_user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    mentionedByUserId: uuid('mentioned_by_user_id')
      .references(() => users.id, { onDelete: 'set null' }),
    contextSnippet: text('context_snippet'), // e.g. "...@sarah please review the liability cap in clause 8.2..."
    isResolved: boolean('is_resolved').default(false).notNull(),
    resolvedAt: timestamp('resolved_at', { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    index('mentions_org_id_idx').on(table.organizationId),
    index('mentions_user_id_idx').on(table.mentionedUserId),
    index('mentions_by_user_id_idx').on(table.mentionedByUserId),
    index('mentions_entity_idx').on(table.entityType, table.entityId),
  ]
);

// ----------------------------------------------------------------------------
// 6. Conversations (Deal Rooms, Negotiation Channels & Direct Messages)
// ----------------------------------------------------------------------------

export const conversations = pgTable(
  'conversations',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    type: varchar('type', { length: 50 }).default('agreement_internal_deal_room').notNull(),
    // Types:
    // - 'agreement_internal_deal_room': Internal sales + legal + finance deal team chat
    // - 'agreement_counterparty_negotiation': Secure shared room with external counterparty
    // - 'direct_message': 1-on-1 private messaging
    // - 'general_channel': Department broadcast channel
    agreementId: uuid('agreement_id')
      .references(() => agreements.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 255 }).notNull(),
    isArchived: boolean('is_archived').default(false).notNull(),
    lastMessageAt: timestamp('last_message_at', { withTimezone: true }).defaultNow().notNull(),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('conversations_org_id_idx').on(table.organizationId),
    index('conversations_agreement_id_idx').on(table.agreementId),
    index('conversations_type_idx').on(table.type),
    index('conversations_last_msg_idx').on(table.lastMessageAt),
  ]
);

// ----------------------------------------------------------------------------
// 7. Conversation Participants (Members, External Guests & Unread Counters)
// ----------------------------------------------------------------------------

export const conversationParticipants = pgTable(
  'conversation_participants',
  {
    id: primaryKeyId(),
    conversationId: uuid('conversation_id')
      .references(() => conversations.id, { onDelete: 'cascade' })
      .notNull(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    isExternalGuest: boolean('is_external_guest').default(false).notNull(), // True for counterparty counsel
    role: varchar('role', { length: 50 }).default('member').notNull(), // 'admin', 'member', 'read_only'
    lastReadAt: timestamp('last_read_at', { withTimezone: true }).defaultNow().notNull(),
    unreadCount: integer('unread_count').default(0).notNull(),
    isMuted: boolean('is_muted').default(false).notNull(),
    joinedAt: timestamp('joined_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('conv_parts_conv_id_idx').on(table.conversationId),
    index('conv_parts_user_id_idx').on(table.userId),
    uniqueIndex('conv_parts_unique_user').on(table.conversationId, table.userId),
  ]
);

// ----------------------------------------------------------------------------
// 8. Messages (Deal Room & Inbox Message Stream)
// ----------------------------------------------------------------------------

export const messages = pgTable(
  'messages',
  {
    id: primaryKeyId(),
    conversationId: uuid('conversation_id')
      .references(() => conversations.id, { onDelete: 'cascade' })
      .notNull(),
    senderId: uuid('sender_id')
      .references(() => users.id, { onDelete: 'set null' }),
    content: text('content').notNull(),
    messageType: varchar('message_type', { length: 50 }).default('text').notNull(), // 'text', 'system_event', 'contract_update', 'file_attachment'
    attachments: jsonb('attachments').default([]).notNull(), // Array of { name, url, size, type }
    metadata: jsonb('metadata').default({}).notNull(), // Linked clause reference, approval card payload, etc.
    isEdited: boolean('is_edited').default(false).notNull(),
    editedAt: timestamp('edited_at', { withTimezone: true }),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('messages_conv_id_idx').on(table.conversationId),
    index('messages_sender_id_idx').on(table.senderId),
    index('messages_created_at_idx').on(table.createdAt),
  ]
);

// ----------------------------------------------------------------------------
// Drizzle Relations Definitions
// ----------------------------------------------------------------------------

export const notificationTemplatesRelations = relations(notificationTemplates, ({ one }) => ({
  organization: one(organizations, {
    fields: [notificationTemplates.organizationId],
    references: [organizations.id],
  }),
}));

export const notificationPreferencesRelations = relations(notificationPreferences, ({ one }) => ({
  user: one(users, {
    fields: [notificationPreferences.userId],
    references: [users.id],
  }),
  organization: one(organizations, {
    fields: [notificationPreferences.organizationId],
    references: [organizations.id],
  }),
}));

export const notificationsRelations = relations(notifications, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [notifications.organizationId],
    references: [organizations.id],
  }),
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
  deliveries: many(notificationDeliveries),
}));

export const notificationDeliveriesRelations = relations(notificationDeliveries, ({ one }) => ({
  notification: one(notifications, {
    fields: [notificationDeliveries.notificationId],
    references: [notifications.id],
  }),
}));

export const mentionsRelations = relations(mentions, ({ one }) => ({
  organization: one(organizations, {
    fields: [mentions.organizationId],
    references: [organizations.id],
  }),
  mentionedUser: one(users, {
    fields: [mentions.mentionedUserId],
    references: [users.id],
    relationName: 'user_mentioned',
  }),
  mentionedByUser: one(users, {
    fields: [mentions.mentionedByUserId],
    references: [users.id],
    relationName: 'user_mentioner',
  }),
}));

export const conversationsRelations = relations(conversations, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [conversations.organizationId],
    references: [organizations.id],
  }),
  agreement: one(agreements, {
    fields: [conversations.agreementId],
    references: [agreements.id],
  }),
  participants: many(conversationParticipants),
  messages: many(messages),
}));

export const conversationParticipantsRelations = relations(conversationParticipants, ({ one }) => ({
  conversation: one(conversations, {
    fields: [conversationParticipants.conversationId],
    references: [conversations.id],
  }),
  user: one(users, {
    fields: [conversationParticipants.userId],
    references: [users.id],
  }),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  conversation: one(conversations, {
    fields: [messages.conversationId],
    references: [conversations.id],
  }),
  sender: one(users, {
    fields: [messages.senderId],
    references: [users.id],
  }),
}));

// ----------------------------------------------------------------------------
// Type Inferences
// ----------------------------------------------------------------------------

export type NotificationTemplate = typeof notificationTemplates.$inferSelect;
export type NewNotificationTemplate = typeof notificationTemplates.$inferInsert;

export type NotificationPreference = typeof notificationPreferences.$inferSelect;
export type NewNotificationPreference = typeof notificationPreferences.$inferInsert;

export type Notification = typeof notifications.$inferSelect;
export type NewNotification = typeof notifications.$inferInsert;

export type NotificationDelivery = typeof notificationDeliveries.$inferSelect;
export type NewNotificationDelivery = typeof notificationDeliveries.$inferInsert;

export type Mention = typeof mentions.$inferSelect;
export type NewMention = typeof mentions.$inferInsert;

export type Conversation = typeof conversations.$inferSelect;
export type NewConversation = typeof conversations.$inferInsert;

export type ConversationParticipant = typeof conversationParticipants.$inferSelect;
export type NewConversationParticipant = typeof conversationParticipants.$inferInsert;

export type Message = typeof messages.$inferSelect;
export type NewMessage = typeof messages.$inferInsert;

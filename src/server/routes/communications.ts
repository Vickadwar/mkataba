/**
 * ============================================================================
 * DOMAIN ROUTER: Communications, Mentions & Notifications
 * FILE: src/server/routes/communications.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * Manages all multi-party collaboration channels: in-app notifications, email
 * dispatch logs, @mention alerting, and contextual chat channels linked to
 * negotiation rounds and contracts.
 * 
 * WHAT THIS FILE DOES EXCLUSIVELY:
 * - Wires all 8 communication tables:
 *   1. notificationTemplates ('/templates')
 *   2. notificationPreferences ('/preferences')
 *   3. notifications ('/notifications')
 *   4. notificationDeliveries ('/deliveries')
 *   5. mentions ('/mentions')
 *   6. conversations ('/conversations')
 *   7. conversationParticipants ('/participants')
 *   8. messages ('/messages')
 * - Adds child sub-resource endpoints for messages and participants under conversations.
 */

import { Hono } from 'hono';
import type { AppBindings } from '../types';
import { createCrudRouter } from '../crud/factory';
import * as schema from '@/db/schema';
import { db } from '@/db';
import { eq, asc } from 'drizzle-orm';

export const communicationsRouter = new Hono<AppBindings>();

// ----------------------------------------------------------------------------
// Mount Universal CRUD Routers for All 8 Communication Tables
// ----------------------------------------------------------------------------

communicationsRouter.route('/templates', createCrudRouter('notificationTemplates', schema.notificationTemplates, { moduleName: 'settings_admin' }));
communicationsRouter.route('/preferences', createCrudRouter('notificationPreferences', schema.notificationPreferences, { moduleName: 'settings_admin', tenantScoped: false }));
communicationsRouter.route('/notifications', createCrudRouter('notifications', schema.notifications, { moduleName: 'agreements', tenantScoped: false }));
communicationsRouter.route('/deliveries', createCrudRouter('notificationDeliveries', schema.notificationDeliveries, { moduleName: 'settings_admin', tenantScoped: false }));
communicationsRouter.route('/mentions', createCrudRouter('mentions', schema.mentions, { moduleName: 'negotiation', tenantScoped: false }));

communicationsRouter.route(
  '/conversations',
  createCrudRouter('conversations', schema.conversations, {
    moduleName: 'negotiation',
    withRelations: {
      messages: true,
      participants: true,
    },
  })
);

communicationsRouter.route('/participants', createCrudRouter('conversationParticipants', schema.conversationParticipants, { moduleName: 'negotiation', tenantScoped: false }));
communicationsRouter.route('/messages', createCrudRouter('messages', schema.messages, { moduleName: 'negotiation', tenantScoped: false }));

// ----------------------------------------------------------------------------
// Child Sub-Resource Endpoints (Conversation Child Tables)
// ----------------------------------------------------------------------------

/**
 * GET /communications/conversations/:id/messages
 * Returns the chat messages belonging to a deal conversation.
 */
communicationsRouter.get('/conversations/:id/messages', async (c) => {
  const conversationId = c.req.param('id');
  const messages = await db
    .select()
    .from(schema.messages)
    .where(eq(schema.messages.conversationId, conversationId))
    .orderBy(asc(schema.messages.createdAt));

  return c.json({ success: true, conversationId, data: messages });
});

/**
 * GET /communications/conversations/:id/participants
 * Returns all internal and external members participating in this conversation.
 */
communicationsRouter.get('/conversations/:id/participants', async (c) => {
  const conversationId = c.req.param('id');
  const participants = await db
    .select()
    .from(schema.conversationParticipants)
    .where(eq(schema.conversationParticipants.conversationId, conversationId));

  return c.json({ success: true, conversationId, data: participants });
});

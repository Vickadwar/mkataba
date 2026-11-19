/**
 * ============================================================================
 * DOMAIN: Integrations, External Systems, Webhooks & API Security
 * FILE: src/db/schema/integrations.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * An enterprise CLM does not live in an isolated silo. Contracts originate in CRMs
 * (Salesforce, HubSpot), trigger purchase orders in ERPs (SAP, NetSuite), sync files
 * with document repositories (S3, SharePoint), and invoke electronic signature envelopes
 * (DocuSign, Adobe Sign). External developers require scoped API access, while external
 * microservices consume real-time HTTP event webhooks when agreements transition between
 * lifecycle milestones. This domain manages external system endpoints, synchronization jobs,
 * outgoing webhook subscriptions, cryptographic API key authentication, and OAuth tokens.
 * 
 * WHAT THIS FILE DOES EXCLUSIVELY:
 * - Stores third-party system connections and credentials (`external_systems`).
 * - Manages scheduled, inbound, and outbound ETL sync tasks (`sync_jobs`).
 * - Dispatches authenticated event notifications to customer endpoints (`webhooks`).
 * - Issues cryptographically hashed API credentials for programmatic access (`api_keys`).
 * - Safely stores delegated third-party access and refresh tokens (`oauth_tokens`).
 */

import {
  pgTable,
  uuid,
  varchar,
  text,
  jsonb,
  timestamp,
  index,
  uniqueIndex
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { primaryKeyId, timestamps, softDelete } from './helpers';
import { organizations, users } from './core';

// ----------------------------------------------------------------------------
// 1. External Systems (Configured Third-Party Enterprise Software)
// ----------------------------------------------------------------------------

export const externalSystems = pgTable(
  'external_systems',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 150 }).notNull(), // e.g., "Salesforce Production", "NetSuite ERP"
    type: varchar('type', { length: 50 }).notNull(), // 'salesforce', 'hubspot', 'sap', 'netsuite', 'sharepoint'
    baseUrl: varchar('base_url', { length: 255 }).notNull(),
    authConfig: jsonb('auth_config').default({}).notNull(), // Encrypted credentials, client IDs, endpoints
    status: varchar('status', { length: 50 }).default('active').notNull(),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('external_systems_org_id_idx').on(table.organizationId),
    index('external_systems_type_idx').on(table.type),
  ]
);

// ----------------------------------------------------------------------------
// 2. Sync Jobs (Data Synchronization Pipelines)
// ----------------------------------------------------------------------------

export const syncJobs = pgTable(
  'sync_jobs',
  {
    id: primaryKeyId(),
    systemId: uuid('system_id')
      .references(() => externalSystems.id, { onDelete: 'cascade' })
      .notNull(),
    entityType: varchar('entity_type', { length: 100 }).notNull(), // 'company', 'contact', 'agreement', 'invoice'
    direction: varchar('direction', { length: 50 }).default('bidirectional').notNull(),
    status: varchar('status', { length: 50 }).default('pending').notNull(),
    lastSyncAt: timestamp('last_sync_at', { withTimezone: true }),
    recordsProcessed: jsonb('records_processed').default({ total: 0, succeeded: 0, failed: 0 }).notNull(),
    error: text('error'),
    ...timestamps,
  },
  (table) => [
    index('sync_jobs_system_id_idx').on(table.systemId),
    index('sync_jobs_entity_type_idx').on(table.entityType),
    index('sync_jobs_status_idx').on(table.status),
  ]
);

// ----------------------------------------------------------------------------
// 3. Webhooks (Real-time Outgoing Event Subscriptions)
// ----------------------------------------------------------------------------

export const webhooks = pgTable(
  'webhooks',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    url: varchar('url', { length: 500 }).notNull(),
    events: jsonb('events').notNull(), // Array of event names: ["contract.signed", "approval.requested"]
    secret: varchar('secret', { length: 255 }).notNull(), // HMAC secret for payload signature verification
    status: varchar('status', { length: 50 }).default('active').notNull(),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('webhooks_org_id_idx').on(table.organizationId),
    index('webhooks_status_idx').on(table.status),
  ]
);

// ----------------------------------------------------------------------------
// 4. API Keys (Developer Programmatic Authentication)
// ----------------------------------------------------------------------------

export const apiKeys = pgTable(
  'api_keys',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 150 }).notNull(),
    keyPrefix: varchar('key_prefix', { length: 16 }).notNull(), // Visible token prefix (e.g. "mkt_live_")
    keyHash: varchar('key_hash', { length: 128 }).notNull(), // SHA-256 hashed secret
    scopes: jsonb('scopes').default(['read:contracts']).notNull(), // Granular OAuth/API scopes
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    lastUsedAt: timestamp('last_used_at', { withTimezone: true }),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('api_keys_org_id_idx').on(table.organizationId),
    uniqueIndex('api_keys_hash_unique').on(table.keyHash),
  ]
);

// ----------------------------------------------------------------------------
// 5. OAuth Tokens (User Delegated Provider Credentials)
// ----------------------------------------------------------------------------

export const oauthTokens = pgTable(
  'oauth_tokens',
  {
    id: primaryKeyId(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    provider: varchar('provider', { length: 50 }).notNull(), // 'google', 'microsoft', 'salesforce', 'docusign'
    accessToken: text('access_token').notNull(),
    refreshToken: text('refresh_token'),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    scope: text('scope'),
    ...timestamps,
  },
  (table) => [
    index('oauth_tokens_user_id_idx').on(table.userId),
    uniqueIndex('oauth_tokens_user_provider_unique').on(table.userId, table.provider),
  ]
);

// ----------------------------------------------------------------------------
// Drizzle Relations Definitions
// ----------------------------------------------------------------------------

export const externalSystemsRelations = relations(externalSystems, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [externalSystems.organizationId],
    references: [organizations.id],
  }),
  syncJobs: many(syncJobs),
}));

export const syncJobsRelations = relations(syncJobs, ({ one }) => ({
  system: one(externalSystems, {
    fields: [syncJobs.systemId],
    references: [externalSystems.id],
  }),
}));

export const webhooksRelations = relations(webhooks, ({ one }) => ({
  organization: one(organizations, {
    fields: [webhooks.organizationId],
    references: [organizations.id],
  }),
}));

export const apiKeysRelations = relations(apiKeys, ({ one }) => ({
  organization: one(organizations, {
    fields: [apiKeys.organizationId],
    references: [organizations.id],
  }),
}));

export const oauthTokensRelations = relations(oauthTokens, ({ one }) => ({
  user: one(users, {
    fields: [oauthTokens.userId],
    references: [users.id],
  }),
}));

// ----------------------------------------------------------------------------
// Type Inferences
// ----------------------------------------------------------------------------

export type ExternalSystem = typeof externalSystems.$inferSelect;
export type NewExternalSystem = typeof externalSystems.$inferInsert;

export type SyncJob = typeof syncJobs.$inferSelect;
export type NewSyncJob = typeof syncJobs.$inferInsert;

export type Webhook = typeof webhooks.$inferSelect;
export type NewWebhook = typeof webhooks.$inferInsert;

export type ApiKey = typeof apiKeys.$inferSelect;
export type NewApiKey = typeof apiKeys.$inferInsert;

export type OAuthToken = typeof oauthTokens.$inferSelect;
export type NewOAuthToken = typeof oauthTokens.$inferInsert;

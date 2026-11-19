/**
 * ============================================================================
 * DOMAIN: SaaS Platform Administration, Subscriptions & Metered Billing
 * FILE: src/db/schema/saas.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * As the platform owner of Mkataba, you need total operational command over your
 * multi-tenant ecosystem. This includes defining commercial tiers (Starter, Growth,
 * Enterprise), provisioning customer accounts, enforcing usage quotas (max contracts,
 * active seats, AI token consumption, cloud storage gigabytes), tracking recurring
 * subscriptions, generating SaaS platform invoices, toggling tenant-specific feature
 * flags, and logging super-admin platform events.
 * 
 * WHAT THIS FILE DOES EXCLUSIVELY:
 * - Plans (`plans`): Commercial tiers, feature entitlements, seat & token quotas.
 * - Subscriptions (`subscriptions`): Real-time billing status, renewal periods, Stripe/Payment gateway links.
 * - Platform Invoices (`subscription_invoices`): SaaS billing statements issued to tenant organizations.
 * - Tenant Usage (`tenant_usage`): Metered consumption tracking (AI tokens, contracts, storage, API calls).
 * - Feature Flags (`tenant_feature_flags`): Per-tenant operational overrides (e.g. enable beta AI redlining).
 * - Platform Audit Logs (`platform_audit_logs`): Super-admin oversight tracking across all tenant instances.
 */

import {
  pgTable,
  uuid,
  varchar,
  text,
  boolean,
  integer,
  bigint,
  jsonb,
  timestamp,
  index,
  uniqueIndex,
  primaryKey
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { primaryKeyId, timestamps, softDelete, monetary } from './helpers';
import { organizations, users } from './core';

// ----------------------------------------------------------------------------
// 1. Subscription Plans (Commercial Tiers & Entitlements)
// ----------------------------------------------------------------------------

export const plans = pgTable(
  'plans',
  {
    id: primaryKeyId(),
    name: varchar('name', { length: 100 }).notNull(), // "Starter", "Professional", "Enterprise"
    slug: varchar('slug', { length: 50 }).notNull(), // "starter", "pro", "enterprise"
    description: text('description'),
    priceMonthly: monetary('price_monthly').default('0.0000').notNull(),
    priceAnnually: monetary('price_annually').default('0.0000').notNull(),
    currency: varchar('currency', { length: 10 }).default('USD').notNull(),
    
    // Entitlements & Quotas
    maxUsers: integer('max_users').default(5).notNull(), // -1 = Unlimited
    maxContracts: integer('max_contracts').default(100).notNull(), // -1 = Unlimited
    maxStorageGb: integer('max_storage_gb').default(10).notNull(),
    maxAiTokensMonthly: integer('max_ai_tokens_monthly').default(100000).notNull(),
    
    // Feature Gates
    hasAiRedlining: boolean('has_ai_redlining').default(false).notNull(),
    hasPlaybooks: boolean('has_playbooks').default(false).notNull(),
    hasCustomBranding: boolean('has_custom_branding').default(false).notNull(),
    hasDedicatedSchema: boolean('has_dedicated_schema').default(false).notNull(), // Isolated schema tier
    hasSlaGuarantee: boolean('has_sla_guarantee').default(false).notNull(),
    
    isActive: boolean('is_active').default(true).notNull(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('plans_slug_unique').on(table.slug),
    index('plans_active_idx').on(table.isActive),
  ]
);

// ----------------------------------------------------------------------------
// 2. Subscriptions (Tenant Billing State & Gateway Integration)
// ----------------------------------------------------------------------------

export const subscriptions = pgTable(
  'subscriptions',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    planId: uuid('plan_id')
      .references(() => plans.id, { onDelete: 'restrict' })
      .notNull(),
    status: varchar('status', { length: 50 }).default('active').notNull(), // 'trialing', 'active', 'past_due', 'canceled', 'unpaid', 'paused'
    billingInterval: varchar('billing_interval', { length: 20 }).default('monthly').notNull(), // 'monthly', 'annually'
    
    // Period Timestamps
    currentPeriodStart: timestamp('current_period_start', { withTimezone: true }).notNull(),
    currentPeriodEnd: timestamp('current_period_end', { withTimezone: true }).notNull(),
    trialEndsAt: timestamp('trial_ends_at', { withTimezone: true }),
    cancelAtPeriodEnd: boolean('cancel_at_period_end').default(false).notNull(),
    canceledAt: timestamp('canceled_at', { withTimezone: true }),
    
    // Payment Gateway References (Stripe, DPO, Flutterwave, M-Pesa B2B)
    gatewayCustomerId: varchar('gateway_customer_id', { length: 255 }),
    gatewaySubscriptionId: varchar('gateway_subscription_id', { length: 255 }),
    ...timestamps,
  },
  (table) => [
    index('subscriptions_org_id_idx').on(table.organizationId),
    index('subscriptions_plan_id_idx').on(table.planId),
    index('subscriptions_status_idx').on(table.status),
    index('subscriptions_period_end_idx').on(table.currentPeriodEnd),
  ]
);

// ----------------------------------------------------------------------------
// 3. Subscription Invoices (Platform Billing Statements to Tenants)
// ----------------------------------------------------------------------------

export const subscriptionInvoices = pgTable(
  'subscription_invoices',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    subscriptionId: uuid('subscription_id')
      .references(() => subscriptions.id, { onDelete: 'set null' }),
    invoiceNumber: varchar('invoice_number', { length: 100 }).notNull(), // "MKT-INV-2026-0001"
    amountDue: monetary('amount_due').notNull(),
    amountPaid: monetary('amount_paid').default('0.0000').notNull(),
    currency: varchar('currency', { length: 10 }).default('USD').notNull(),
    status: varchar('status', { length: 50 }).default('open').notNull(), // 'draft', 'open', 'paid', 'uncollectible', 'void'
    dueDate: timestamp('due_date', { withTimezone: true }).notNull(),
    paidAt: timestamp('paid_at', { withTimezone: true }),
    hostedInvoiceUrl: text('hosted_invoice_url'),
    invoicePdfUrl: text('invoice_pdf_url'),
    ...timestamps,
  },
  (table) => [
    index('sub_invoices_org_id_idx').on(table.organizationId),
    index('sub_invoices_subscription_id_idx').on(table.subscriptionId),
    uniqueIndex('sub_invoices_invoice_num_unique').on(table.invoiceNumber),
    index('sub_invoices_status_idx').on(table.status),
  ]
);

// ----------------------------------------------------------------------------
// 4. Tenant Usage Metering (Real-Time Consumption Accounting)
// ----------------------------------------------------------------------------

export const tenantUsage = pgTable(
  'tenant_usage',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    periodStart: timestamp('period_start', { withTimezone: true }).notNull(),
    periodEnd: timestamp('period_end', { withTimezone: true }).notNull(),
    
    // Real-Time Metered Counters
    contractsCreatedCount: integer('contracts_created_count').default(0).notNull(),
    activeUsersCount: integer('active_users_count').default(0).notNull(),
    storageBytesUsed: bigint('storage_bytes_used', { mode: 'number' }).default(0).notNull(),
    aiTokensConsumed: bigint('ai_tokens_consumed', { mode: 'number' }).default(0).notNull(),
    eSignaturesCompletedCount: integer('esignatures_completed_count').default(0).notNull(),
    apiCallsCount: integer('api_calls_count').default(0).notNull(),
    
    lastMeteredAt: timestamp('last_metered_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('tenant_usage_org_id_idx').on(table.organizationId),
    index('tenant_usage_period_idx').on(table.organizationId, table.periodStart, table.periodEnd),
  ]
);

// ----------------------------------------------------------------------------
// 5. Tenant Feature Flag Overrides (Granular Capability Toggles)
// ----------------------------------------------------------------------------

export const tenantFeatureFlags = pgTable(
  'tenant_feature_flags',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    featureKey: varchar('feature_key', { length: 100 }).notNull(), // e.g. "beta_agentic_workflow", "custom_saml_sso", "unlimited_ai"
    isEnabled: boolean('is_enabled').default(true).notNull(),
    config: jsonb('config').default({}).notNull(),
    notes: text('notes'),
    ...timestamps,
  },
  (table) => [
    index('tenant_ff_org_id_idx').on(table.organizationId),
    uniqueIndex('tenant_ff_org_key_unique').on(table.organizationId, table.featureKey),
  ]
);

// ----------------------------------------------------------------------------
// 6. Platform Audit Logs (Super-Admin Cross-Tenant Actions)
// ----------------------------------------------------------------------------

export const platformAuditLogs = pgTable(
  'platform_audit_logs',
  {
    id: uuid('id').defaultRandom().notNull(),
    superAdminUserId: uuid('super_admin_user_id')
      .references(() => users.id, { onDelete: 'set null' }),
    targetOrganizationId: uuid('target_organization_id')
      .references(() => organizations.id, { onDelete: 'set null' }),
    action: varchar('action', { length: 150 }).notNull(), // e.g. "PLAN_UPGRADE", "TENANT_SUSPEND", "IMPERSONATION_START", "QUOTA_OVERRIDE"
    details: jsonb('details').default({}).notNull(),
    ipAddress: varchar('ip_address', { length: 64 }),
    userAgent: text('user_agent'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.id, table.createdAt], name: 'platform_audit_logs_pk' }),
    index('platform_audit_admin_id_idx').on(table.superAdminUserId),
    index('platform_audit_target_org_id_idx').on(table.targetOrganizationId),
    index('platform_audit_org_created_idx').on(table.targetOrganizationId, table.createdAt),
    index('platform_audit_action_created_idx').on(table.action, table.createdAt),
    index('platform_audit_created_at_idx').on(table.createdAt),
  ]
);

// ----------------------------------------------------------------------------
// Drizzle Relations Definitions
// ----------------------------------------------------------------------------

export const plansRelations = relations(plans, ({ many }) => ({
  subscriptions: many(subscriptions),
}));

export const subscriptionsRelations = relations(subscriptions, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [subscriptions.organizationId],
    references: [organizations.id],
  }),
  plan: one(plans, {
    fields: [subscriptions.planId],
    references: [plans.id],
  }),
  invoices: many(subscriptionInvoices),
}));

export const subscriptionInvoicesRelations = relations(subscriptionInvoices, ({ one }) => ({
  organization: one(organizations, {
    fields: [subscriptionInvoices.organizationId],
    references: [organizations.id],
  }),
  subscription: one(subscriptions, {
    fields: [subscriptionInvoices.subscriptionId],
    references: [subscriptions.id],
  }),
}));

export const tenantUsageRelations = relations(tenantUsage, ({ one }) => ({
  organization: one(organizations, {
    fields: [tenantUsage.organizationId],
    references: [organizations.id],
  }),
}));

export const tenantFeatureFlagsRelations = relations(tenantFeatureFlags, ({ one }) => ({
  organization: one(organizations, {
    fields: [tenantFeatureFlags.organizationId],
    references: [organizations.id],
  }),
}));

export const platformAuditLogsRelations = relations(platformAuditLogs, ({ one }) => ({
  superAdminUser: one(users, {
    fields: [platformAuditLogs.superAdminUserId],
    references: [users.id],
  }),
  targetOrganization: one(organizations, {
    fields: [platformAuditLogs.targetOrganizationId],
    references: [organizations.id],
  }),
}));

// ----------------------------------------------------------------------------
// 7. Tenant Backups (Portable Tenant Snapshots, Archives & Disaster Recovery)
// ----------------------------------------------------------------------------

export const tenantBackups = pgTable(
  'tenant_backups',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    backupNumber: varchar('backup_number', { length: 50 }).notNull(), // e.g. "BKP-TENANT-2026-0001"
    backupType: varchar('backup_type', { length: 50 }).default('full_export').notNull(), // 'full_export', 'agreements_only', 'audit_compliance', 'scheduled_snapshot'
    status: varchar('status', { length: 50 }).default('pending').notNull(), // 'pending', 'in_progress', 'completed', 'failed', 'restored'
    fileUrl: text('file_url'), // Local file path or cloud storage URI
    fileSizeBytes: bigint('file_size_bytes', { mode: 'number' }).default(0).notNull(),
    checksumSha256: varchar('checksum_sha256', { length: 128 }), // SHA-256 integrity hash for cross-instance migration verification
    encryptionAlgorithm: varchar('encryption_algorithm', { length: 50 }).default('AES-256-GCM').notNull(),
    tablesIncluded: jsonb('tables_included').default([]).notNull(), // List of table names included in snapshot
    totalRecords: integer('total_records').default(0).notNull(),
    manifest: jsonb('manifest').default({}).notNull(), // Table counts, agreement count, contract value total
    initiatedBy: uuid('initiated_by').references(() => users.id, { onDelete: 'set null' }),
    startedAt: timestamp('started_at', { withTimezone: true }).defaultNow().notNull(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    expiresAt: timestamp('expires_at', { withTimezone: true }), // Retention expiration date
    errorMessage: text('error_message'),
    ...timestamps,
  },
  (table) => [
    index('tenant_backups_org_id_idx').on(table.organizationId),
    index('tenant_backups_initiated_by_idx').on(table.initiatedBy),
    index('tenant_backups_status_idx').on(table.status),
    index('tenant_backups_created_at_idx').on(table.createdAt),
    uniqueIndex('tenant_backups_org_number_unique').on(table.organizationId, table.backupNumber),
  ]
);

export const tenantBackupsRelations = relations(tenantBackups, ({ one }) => ({
  organization: one(organizations, {
    fields: [tenantBackups.organizationId],
    references: [organizations.id],
  }),
  initiatedByUser: one(users, {
    fields: [tenantBackups.initiatedBy],
    references: [users.id],
  }),
}));

// ----------------------------------------------------------------------------
// Type Inferences
// ----------------------------------------------------------------------------

export type Plan = typeof plans.$inferSelect;
export type NewPlan = typeof plans.$inferInsert;

export type Subscription = typeof subscriptions.$inferSelect;
export type NewSubscription = typeof subscriptions.$inferInsert;

export type SubscriptionInvoice = typeof subscriptionInvoices.$inferSelect;
export type NewSubscriptionInvoice = typeof subscriptionInvoices.$inferInsert;

export type TenantUsage = typeof tenantUsage.$inferSelect;
export type NewTenantUsage = typeof tenantUsage.$inferInsert;

export type TenantFeatureFlag = typeof tenantFeatureFlags.$inferSelect;
export type NewTenantFeatureFlag = typeof tenantFeatureFlags.$inferInsert;

export type PlatformAuditLog = typeof platformAuditLogs.$inferSelect;
export type NewPlatformAuditLog = typeof platformAuditLogs.$inferInsert;

export type TenantBackup = typeof tenantBackups.$inferSelect;
export type NewTenantBackup = typeof tenantBackups.$inferInsert;


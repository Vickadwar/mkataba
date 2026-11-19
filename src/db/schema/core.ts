/**
 * ============================================================================
 * DOMAIN: Core & Identity Management
 * FILE: src/db/schema/core.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * An enterprise multi-tenant CLM platform requires a rock-solid security foundation.
 * Tenant boundary isolation (Organizations), authentication profiles (Users),
 * granular Role-Based Access Control (Roles & Permissions), organizational hierarchy
 * (Departments & Teams), tamper-evident audit logging, secure attachments, and 
 * system configurations reside here to protect every contract interaction.
 * 
 * WHAT THIS FILE DOES EXCLUSIVELY:
 * - Establishes tenant boundaries (`organizations`) with domain-level controls.
 * - Manages user accounts (`users`) linked to Supabase Auth UUIDs.
 * - Implements RBAC with `roles`, `permissions`, and composite `user_roles`.
 * - Models organizational reporting structures (`departments`, `teams`).
 * - Provides system-wide immutable security tracking (`audit_logs`).
 * - Manages multi-entity file attachments and tenant settings.
 */

import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  boolean,
  jsonb,
  integer,
  index,
  uniqueIndex,
  primaryKey,
  foreignKey
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { primaryKeyId, timestamps, softDelete } from './helpers';

// ----------------------------------------------------------------------------
// 1. Organizations (Multi-Tenant Root Boundary)
// ----------------------------------------------------------------------------

export const organizations = pgTable(
  'organizations',
  {
    id: primaryKeyId(),
    name: varchar('name', { length: 255 }).notNull(), // Commercial / Brand display name
    legalName: varchar('legal_name', { length: 255 }), // Registered statutory legal name
    tradeName: varchar('trade_name', { length: 255 }), // Doing Business As (DBA)
    registrationNumber: varchar('registration_number', { length: 100 }), // Company Reg / Certificate of Inc #
    taxPin: varchar('tax_pin', { length: 100 }), // Tax PIN: e.g. KRA PIN, URA TIN, IRS EIN, VAT ID
    entityType: varchar('entity_type', { length: 50 }).default('private_limited').notNull(), // 'private_limited', 'public_limited', 'llc', 'corporation', 'partnership', 'sole_proprietorship', 'government', 'ngo'
    incorporationDate: timestamp('incorporation_date', { withTimezone: true }),
    countryCode: varchar('country_code', { length: 2 }).default('KE'), // Primary ISO 3166-1 alpha-2 jurisdiction
    industry: varchar('industry', { length: 100 }), // Sector (e.g. Banking, Telecom, Healthcare, Logistics)
    website: varchar('website', { length: 255 }),
    officialEmail: varchar('official_email', { length: 255 }),
    officialPhone: varchar('official_phone', { length: 50 }),
    defaultCurrencyCode: varchar('default_currency_code', { length: 10 }).default('USD').notNull(),
    fiscalYearStartMonth: integer('fiscal_year_start_month').default(1).notNull(), // 1 = January, 7 = July
    slug: varchar('slug', { length: 100 }).notNull(),
    domain: varchar('domain', { length: 255 }),
    logo: text('logo'), // Better Auth organization plugin column
    logoUrl: text('logo_url'),
    metadata: text('metadata'), // Better Auth organization plugin column
    parentId: uuid('parent_id'), // Self-referential FK: Parent Holding Company / Group HQ
    isHoldingCompany: boolean('is_holding_company').default(false).notNull(),
    settings: jsonb('settings').default({}).notNull(),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    uniqueIndex('organizations_slug_unique').on(table.slug),
    index('organizations_reg_num_idx').on(table.registrationNumber),
    index('organizations_tax_pin_idx').on(table.taxPin),
    index('organizations_domain_idx').on(table.domain),
    index('organizations_country_idx').on(table.countryCode),
    index('organizations_parent_id_idx').on(table.parentId),
    index('organizations_created_at_idx').on(table.createdAt),
    foreignKey({
      columns: [table.parentId],
      foreignColumns: [table.id],
      name: 'organizations_parent_id_fk',
    }).onDelete('set null'),
  ]
);

// ----------------------------------------------------------------------------
// 2. Users (Unified Better Auth & Enterprise Profile)
// ----------------------------------------------------------------------------

export const users = pgTable(
  'users',
  {
    id: primaryKeyId(),
    name: varchar('name', { length: 255 }).notNull(),
    email: varchar('email', { length: 255 }).notNull(),
    emailVerified: boolean('email_verified').default(false).notNull(),
    image: text('image'),
    role: varchar('role', { length: 50 }).default('contract_manager').notNull(),
    status: varchar('status', { length: 50 }).default('active').notNull(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' }),
    departmentId: uuid('department_id')
      .references(() => departments.id, { onDelete: 'set null' }),
    phoneNumber: varchar('phone_number', { length: 50 }),
    jobTitle: varchar('job_title', { length: 150 }),
    twoFactorEnabled: boolean('two_factor_enabled').default(false).notNull(),
    mustResetPassword: boolean('must_reset_password').default(false).notNull(),
    banned: boolean('banned').default(false).notNull(),
    banReason: text('ban_reason'),
    banExpires: timestamp('ban_expires', { withTimezone: true }),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    uniqueIndex('users_email_unique').on(table.email),
    index('users_org_id_idx').on(table.organizationId),
    index('users_dept_id_idx').on(table.departmentId),
    index('users_status_idx').on(table.status),
    index('users_role_idx').on(table.role),
  ]
);

// ----------------------------------------------------------------------------
// 3. Roles & Permissions (Fine-grained RBAC)
// ----------------------------------------------------------------------------

export const roles = pgTable(
  'roles',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 100 }).notNull(),
    description: text('description'),
    permissions: jsonb('permissions').default([]).notNull(), // Granular capability flags
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('roles_org_id_idx').on(table.organizationId),
    uniqueIndex('roles_org_name_unique').on(table.organizationId, table.name),
  ]
);

export const permissions = pgTable(
  'permissions',
  {
    id: primaryKeyId(),
    name: varchar('name', { length: 100 }).notNull(),
    description: text('description'),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('permissions_name_unique').on(table.name),
  ]
);

// Composite Primary Key Join Table: User Roles
export const userRoles = pgTable(
  'user_roles',
  {
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    roleId: uuid('role_id')
      .references(() => roles.id, { onDelete: 'cascade' })
      .notNull(),
    assignedAt: timestamp('assigned_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.roleId] }),
    index('user_roles_user_id_idx').on(table.userId),
    index('user_roles_role_id_idx').on(table.roleId),
  ]
);

// ----------------------------------------------------------------------------
// 4. Organizational Hierarchy (Departments & Teams)
// ----------------------------------------------------------------------------

export const departments = pgTable(
  'departments',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 150 }).notNull(),
    parentId: uuid('parent_id'),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('departments_org_id_idx').on(table.organizationId),
    index('departments_parent_id_idx').on(table.parentId),
    foreignKey({
      columns: [table.parentId],
      foreignColumns: [table.id],
      name: 'departments_parent_id_fk',
    }).onDelete('set null'),
  ]
);

export const teams = pgTable(
  'teams',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    departmentId: uuid('department_id')
      .references(() => departments.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 150 }).notNull(),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('teams_org_id_idx').on(table.organizationId),
    index('teams_department_id_idx').on(table.departmentId),
  ]
);

// ----------------------------------------------------------------------------
// 5. System-wide Audit Logs (Immutable Legal Trail)
// ----------------------------------------------------------------------------

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: uuid('id').defaultRandom().notNull(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    action: varchar('action', { length: 100 }).notNull(),
    entityType: varchar('entity_type', { length: 100 }).notNull(),
    entityId: uuid('entity_id').notNull(),
    changes: jsonb('changes'),
    ipAddress: varchar('ip_address', { length: 64 }),
    userAgent: text('user_agent'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.id, table.createdAt], name: 'audit_logs_pk' }),
    index('audit_logs_org_id_idx').on(table.organizationId),
    index('audit_logs_org_created_idx').on(table.organizationId, table.createdAt),
    index('audit_logs_org_entity_idx').on(table.organizationId, table.entityType, table.entityId),
    index('audit_logs_action_created_idx').on(table.action, table.createdAt),
    index('audit_logs_user_id_idx').on(table.userId),
    index('audit_logs_created_at_idx').on(table.createdAt),
  ]
);

// ----------------------------------------------------------------------------
// 6. Attachments (Polymorphic Document & File Storage)
// ----------------------------------------------------------------------------

export const attachments = pgTable(
  'attachments',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    entityType: varchar('entity_type', { length: 100 }).notNull(),
    entityId: uuid('entity_id').notNull(),
    fileName: varchar('file_name', { length: 255 }).notNull(),
    fileUrl: text('file_url').notNull(),
    mimeType: varchar('mime_type', { length: 100 }).notNull(),
    size: integer('size').notNull(), // Size in bytes
    uploadedBy: uuid('uploaded_by').references(() => users.id, { onDelete: 'set null' }),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('attachments_org_id_idx').on(table.organizationId),
    index('attachments_entity_idx').on(table.entityType, table.entityId),
    index('attachments_uploaded_by_idx').on(table.uploadedBy),
  ]
);

// ----------------------------------------------------------------------------
// 7. Organization Settings (Key-Value Dynamic Config)
// ----------------------------------------------------------------------------

export const settings = pgTable(
  'settings',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    key: varchar('key', { length: 100 }).notNull(),
    value: jsonb('value').notNull(),
    ...timestamps,
  },
  (table) => [
    index('settings_org_id_idx').on(table.organizationId),
    uniqueIndex('settings_org_key_unique').on(table.organizationId, table.key),
  ]
);

// ----------------------------------------------------------------------------
// 8. Integrations (Third-Party Connectors)
// ----------------------------------------------------------------------------

export const integrations = pgTable(
  'integrations',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 150 }).notNull(),
    type: varchar('type', { length: 50 }).notNull(),
    config: jsonb('config').default({}).notNull(),
    status: varchar('status', { length: 50 }).default('configuring').notNull(),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('integrations_org_id_idx').on(table.organizationId),
    index('integrations_type_idx').on(table.type),
    index('integrations_status_idx').on(table.status),
  ]
);

// ----------------------------------------------------------------------------
// Drizzle Relations Definitions
// ----------------------------------------------------------------------------

export const organizationsRelations = relations(organizations, ({ many }) => ({
  users: many(users),
  roles: many(roles),
  departments: many(departments),
  teams: many(teams),
  auditLogs: many(auditLogs),
  attachments: many(attachments),
  settings: many(settings),
  integrations: many(integrations),
}));

export const usersRelations = relations(users, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [users.organizationId],
    references: [organizations.id],
  }),
  department: one(departments, {
    fields: [users.departmentId],
    references: [departments.id],
  }),
  userRoles: many(userRoles),
  auditLogs: many(auditLogs),
  uploadedAttachments: many(attachments),
}));

export const rolesRelations = relations(roles, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [roles.organizationId],
    references: [organizations.id],
  }),
  userRoles: many(userRoles),
}));

export const userRolesRelations = relations(userRoles, ({ one }) => ({
  user: one(users, {
    fields: [userRoles.userId],
    references: [users.id],
  }),
  role: one(roles, {
    fields: [userRoles.roleId],
    references: [roles.id],
  }),
}));

export const departmentsRelations = relations(departments, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [departments.organizationId],
    references: [organizations.id],
  }),
  parentDepartment: one(departments, {
    fields: [departments.parentId],
    references: [departments.id],
    relationName: 'department_hierarchy',
  }),
  childDepartments: many(departments, {
    relationName: 'department_hierarchy',
  }),
  teams: many(teams),
}));

export const teamsRelations = relations(teams, ({ one }) => ({
  organization: one(organizations, {
    fields: [teams.organizationId],
    references: [organizations.id],
  }),
  department: one(departments, {
    fields: [teams.departmentId],
    references: [departments.id],
  }),
}));

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  organization: one(organizations, {
    fields: [auditLogs.organizationId],
    references: [organizations.id],
  }),
  user: one(users, {
    fields: [auditLogs.userId],
    references: [users.id],
  }),
}));

export const attachmentsRelations = relations(attachments, ({ one }) => ({
  organization: one(organizations, {
    fields: [attachments.organizationId],
    references: [organizations.id],
  }),
  uploader: one(users, {
    fields: [attachments.uploadedBy],
    references: [users.id],
  }),
}));

export const settingsRelations = relations(settings, ({ one }) => ({
  organization: one(organizations, {
    fields: [settings.organizationId],
    references: [organizations.id],
  }),
}));

export const integrationsRelations = relations(integrations, ({ one }) => ({
  organization: one(organizations, {
    fields: [integrations.organizationId],
    references: [organizations.id],
  }),
}));

// ----------------------------------------------------------------------------
// Type Inferences
// ----------------------------------------------------------------------------

export type Organization = typeof organizations.$inferSelect;
export type NewOrganization = typeof organizations.$inferInsert;

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;

export type Role = typeof roles.$inferSelect;
export type NewRole = typeof roles.$inferInsert;

export type Permission = typeof permissions.$inferSelect;
export type NewPermission = typeof permissions.$inferInsert;

export type UserRoleType = typeof userRoles.$inferSelect;
export type NewUserRoleType = typeof userRoles.$inferInsert;

export type Department = typeof departments.$inferSelect;
export type NewDepartment = typeof departments.$inferInsert;

export type Team = typeof teams.$inferSelect;
export type NewTeam = typeof teams.$inferInsert;

export type AuditLog = typeof auditLogs.$inferSelect;
export type NewAuditLog = typeof auditLogs.$inferInsert;

export type Attachment = typeof attachments.$inferSelect;
export type NewAttachment = typeof attachments.$inferInsert;

export type Setting = typeof settings.$inferSelect;
export type NewSetting = typeof settings.$inferInsert;

export type Integration = typeof integrations.$inferSelect;
export type NewIntegration = typeof integrations.$inferInsert;

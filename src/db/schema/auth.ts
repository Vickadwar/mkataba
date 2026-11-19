/**
 * ============================================================================
 * DOMAIN: Authentication, Session Governance & Enterprise IAM (SAP/Frappe Style)
 * FILE: src/db/schema/auth.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * Enterprise Contract Lifecycle Management requires an uncompromised, zero-lock-in
 * authentication and user identity system. Mkataba adopts Better Auth (Open Source)
 * running on top of Supabase PostgreSQL, extended with enterprise-grade user
 * management modeled after SAP NetWeaver (PFCG Composite Roles & Profiles) and
 * Frappe/ERPNext (Role Profiles, Module Profiles, User Permissions, and AD/SCIM sync).
 * 
 * WHAT THIS FILE DOES EXCLUSIVELY:
 * - Tracks active multi-device web sessions (`sessions`) with IP, agent, and tenant context.
 * - Manages social OAuth credentials and password hashes (`accounts`).
 * - Manages email and password reset security challenges (`verifications`).
 * - Powers multi-tenant enterprise organization membership (`organization_members`).
 * - Handles team invitations with time-limited cryptographic tokens (`organization_invitations`).
 * - Provides native Time-Based One-Time Password (TOTP) two-factor authentication (`two_factors`).
 * - Manages WebAuthn / FIDO2 biometric Passkeys (`passkeys`).
 * - Powers enterprise SAML 2.0 and OIDC single sign-on (`sso_providers`) for Okta / Azure AD.
 * - [ENTERPRISE IAM] Role Profiles (`role_profiles`, `role_profile_roles`): Bundled composite roles (like SAP Composite Roles & Frappe Role Profile).
 * - [ENTERPRISE IAM] Module Profiles (`module_profiles`): Desk & API workspace module access gates (like Frappe Module Profile / SAP Work Centers).
 * - [ENTERPRISE IAM] User Security Profiles (`user_security_profiles`): Multi-tenant assignment of role & module profiles per user.
 * - [ENTERPRISE IAM] User Permission Restrictions (`user_permission_restrictions`): Row-level data restrictions (Frappe User Permission / SAP Auth Objects).
 * - [ENTERPRISE IAM] Active Directory / LDAP / SCIM Directory Group Mappings (`directory_group_mappings`): Auto-provisions role & module profiles based on AD/Entra ID groups.
 * - [ENTERPRISE IAM] Enterprise Security Policies (`enterprise_security_policies`): Tenant 2FA enforcement, session timeouts, and IP allowlists.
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
  uniqueIndex,
  primaryKey,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { primaryKeyId, timestamps, softDelete } from './helpers';
import { organizations, users, departments, roles } from './core';

// ----------------------------------------------------------------------------
// 1. Sessions (Active Multi-Device Sessions & Tenant Context)
// ----------------------------------------------------------------------------

export const sessions = pgTable(
  'sessions',
  {
    id: primaryKeyId(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    token: varchar('token', { length: 255 }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    ipAddress: varchar('ip_address', { length: 64 }),
    userAgent: text('user_agent'),
    rememberDevice: boolean('remember_device').default(false).notNull(),
    deviceFingerprint: varchar('device_fingerprint', { length: 255 }),
    activeOrganizationId: uuid('active_organization_id')
      .references(() => organizations.id, { onDelete: 'set null' }),
    impersonatedBy: uuid('impersonated_by')
      .references(() => users.id, { onDelete: 'set null' }),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('sessions_token_unique').on(table.token),
    index('sessions_user_id_idx').on(table.userId),
    index('sessions_expires_at_idx').on(table.expiresAt),
    index('sessions_active_org_idx').on(table.activeOrganizationId),
    index('sessions_impersonated_by_idx').on(table.impersonatedBy),
  ]
);

// ----------------------------------------------------------------------------
// 2. Accounts (OAuth Providers & Credential Storage)
// ----------------------------------------------------------------------------

export const accounts = pgTable(
  'accounts',
  {
    id: primaryKeyId(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    accountId: varchar('account_id', { length: 255 }).notNull(),
    providerId: varchar('provider_id', { length: 100 }).notNull(), // 'credential', 'google', 'microsoft', 'okta'
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: timestamp('access_token_expires_at', { withTimezone: true }),
    refreshTokenExpiresAt: timestamp('refresh_token_expires_at', { withTimezone: true }),
    scope: text('scope'),
    password: text('password'), // Better Auth Argon2id / bcrypt hash
    ...timestamps,
  },
  (table) => [
    index('accounts_user_id_idx').on(table.userId),
    index('accounts_provider_account_idx').on(table.providerId, table.accountId),
  ]
);

// ----------------------------------------------------------------------------
// 3. Verifications (Email Verification & Password Reset Tokens)
// ----------------------------------------------------------------------------

export const verifications = pgTable(
  'verifications',
  {
    id: primaryKeyId(),
    identifier: varchar('identifier', { length: 255 }).notNull(),
    value: text('value').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    ...timestamps,
  },
  (table) => [
    index('verifications_identifier_idx').on(table.identifier),
    index('verifications_expires_at_idx').on(table.expiresAt),
  ]
);

// ----------------------------------------------------------------------------
// 4. Organization Members (Better Auth Multi-Tenant Membership)
// ----------------------------------------------------------------------------

export const organizationMembers = pgTable(
  'organization_members',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    role: varchar('role', { length: 50 }).default('member').notNull(), // 'owner', 'admin', 'legal_counsel', 'member'
    ...timestamps,
  },
  (table) => [
    index('org_members_org_id_idx').on(table.organizationId),
    index('org_members_user_id_idx').on(table.userId),
    uniqueIndex('org_members_org_user_unique').on(table.organizationId, table.userId),
  ]
);

// ----------------------------------------------------------------------------
// 5. Organization Invitations (Team Onboarding & Access Requests)
// ----------------------------------------------------------------------------

export const organizationInvitations = pgTable(
  'organization_invitations',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    email: varchar('email', { length: 255 }).notNull(),
    role: varchar('role', { length: 50 }).default('member').notNull(),
    status: varchar('status', { length: 50 }).default('pending').notNull(), // 'pending', 'accepted', 'rejected', 'canceled'
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    inviterId: uuid('inviter_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    ...timestamps,
  },
  (table) => [
    index('org_invitations_org_id_idx').on(table.organizationId),
    index('org_invitations_email_idx').on(table.email),
    index('org_invitations_status_idx').on(table.status),
    index('org_invitations_inviter_id_idx').on(table.inviterId),
  ]
);

// ----------------------------------------------------------------------------
// 6. Two-Factor Authentication (TOTP Secret & Backup Codes)
// ----------------------------------------------------------------------------

export const twoFactors = pgTable(
  'two_factors',
  {
    id: primaryKeyId(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    secret: text('secret').notNull(),
    backupCodes: text('backup_codes').notNull(), // JSON stringified array of hashed backup codes
    verified: boolean('verified').default(true).notNull(),
    failedVerificationCount: integer('failed_verification_count').default(0).notNull(),
    lockedUntil: timestamp('locked_until', { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    index('two_factors_user_id_idx').on(table.userId),
    uniqueIndex('two_factors_user_unique').on(table.userId),
  ]
);

// ----------------------------------------------------------------------------
// 7. Passkeys (WebAuthn / FIDO2 Biometric Hardware Keys)
// ----------------------------------------------------------------------------

export const passkeys = pgTable(
  'passkeys',
  {
    id: primaryKeyId(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 150 }),
    publicKey: text('public_key').notNull(),
    webauthnUserId: varchar('webauthn_user_id', { length: 255 }).notNull(),
    counter: integer('counter').default(0).notNull(),
    deviceType: varchar('device_type', { length: 50 }).notNull(),
    backedUp: boolean('backed_up').default(false).notNull(),
    transports: varchar('transports', { length: 255 }),
    ...timestamps,
  },
  (table) => [
    index('passkeys_user_id_idx').on(table.userId),
    index('passkeys_webauthn_id_idx').on(table.webauthnUserId),
  ]
);

// ----------------------------------------------------------------------------
// 7b. Trusted Devices (30-Day Remember Device Security Enforcement)
// ----------------------------------------------------------------------------
// Enforces 30-day device trust to bypass repetitive 2FA challenges on secure,
// recognized company hardware. Automatically expires after 30 days or manual revocation.

export const trustedDevices = pgTable(
  'trusted_devices',
  {
    id: primaryKeyId(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    deviceFingerprint: varchar('device_fingerprint', { length: 255 }).notNull(),
    deviceName: varchar('device_name', { length: 255 }),
    ipAddress: varchar('ip_address', { length: 64 }),
    userAgent: text('user_agent'),
    trustedUntil: timestamp('trusted_until', { withTimezone: true }).notNull(),
    isRevoked: boolean('is_revoked').default(false).notNull(),
    ...timestamps,
  },
  (table) => [
    index('trusted_devices_user_id_idx').on(table.userId),
    index('trusted_devices_trusted_until_idx').on(table.trustedUntil),
    uniqueIndex('trusted_devices_user_fingerprint_unique').on(table.userId, table.deviceFingerprint),
  ]
);

// ----------------------------------------------------------------------------
// 8. SSO Providers (Enterprise SAML 2.0 & OIDC Federation for Active Directory/Okta)
// ----------------------------------------------------------------------------

export const ssoProviders = pgTable(
  'sso_providers',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    providerId: varchar('provider_id', { length: 100 }).notNull(), // 'azure-ad', 'okta', 'google-workspace', 'saml-custom'
    issuer: varchar('issuer', { length: 500 }).notNull(),
    domain: varchar('domain', { length: 255 }).notNull(), // e.g. "safaricom.co.ke" or "equitybank.co.ke"
    samlConfig: jsonb('saml_config'),
    oidcConfig: jsonb('oidc_config'),
    status: varchar('status', { length: 50 }).default('active').notNull(),
    ...timestamps,
  },
  (table) => [
    index('sso_providers_org_id_idx').on(table.organizationId),
    index('sso_providers_domain_idx').on(table.domain),
    uniqueIndex('sso_providers_org_domain_unique').on(table.organizationId, table.domain),
  ]
);

// ----------------------------------------------------------------------------
// 9. Role Profiles (SAP Composite Roles / Frappe Role Profile)
// ----------------------------------------------------------------------------
// A Role Profile is a cohesive bundle of atomic roles assigned to users en masse.
// Modifying a Role Profile dynamically propagates across all assigned users.

export const roleProfiles = pgTable(
  'role_profiles',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 150 }).notNull(), // e.g. "Senior Legal Counsel", "Procurement Specialist"
    code: varchar('code', { length: 50 }).notNull(), // e.g. "ROLE_PROF_LEGAL_SR", "ROLE_PROF_PROC_SPEC"
    description: text('description'),
    isDefault: boolean('is_default').default(false).notNull(),
    isSystem: boolean('is_system').default(false).notNull(), // System-managed profiles cannot be deleted
    status: varchar('status', { length: 50 }).default('active').notNull(),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('role_profiles_org_id_idx').on(table.organizationId),
    uniqueIndex('role_profiles_org_code_unique').on(table.organizationId, table.code),
    index('role_profiles_status_idx').on(table.status),
  ]
);

// Join table: Maps atomic roles into a composite Role Profile
export const roleProfileRoles = pgTable(
  'role_profile_roles',
  {
    roleProfileId: uuid('role_profile_id')
      .references(() => roleProfiles.id, { onDelete: 'cascade' })
      .notNull(),
    roleId: uuid('role_id')
      .references(() => roles.id, { onDelete: 'cascade' })
      .notNull(),
    assignedAt: timestamp('assigned_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.roleProfileId, table.roleId] }),
    index('role_profile_roles_prof_idx').on(table.roleProfileId),
    index('role_profile_roles_role_idx').on(table.roleId),
  ]
);

// ----------------------------------------------------------------------------
// 10. Module Profiles (Frappe Module Profile / SAP Work Centers)
// ----------------------------------------------------------------------------
// Controls which top-level workspaces, desk navigation items, and API endpoints
// a user is permitted to interact with (e.g. Legal Desk vs Finance vs AI Studio).

export const moduleProfiles = pgTable(
  'module_profiles',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 150 }).notNull(), // e.g. "Legal Operations Full Suite", "Procurement Desk Only"
    code: varchar('code', { length: 50 }).notNull(), // e.g. "MOD_PROF_LEGAL_SUITE", "MOD_PROF_PROC_DESK"
    description: text('description'),
    allowedModules: jsonb('allowed_modules').default([
      'agreements',
      'authoring',
      'negotiation',
      'workflows',
      'execution',
      'obligations'
    ]).notNull(), // Array of allowed module slugs
    deniedModules: jsonb('denied_modules').default([]).notNull(),
    isDefault: boolean('is_default').default(false).notNull(),
    status: varchar('status', { length: 50 }).default('active').notNull(),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('module_profiles_org_id_idx').on(table.organizationId),
    uniqueIndex('module_profiles_org_code_unique').on(table.organizationId, table.code),
    index('module_profiles_status_idx').on(table.status),
  ]
);

// ----------------------------------------------------------------------------
// 11. User Security Profiles (Enterprise User Assignment)
// ----------------------------------------------------------------------------
// Bridges users to their assigned Role Profile and Module Profile per tenant organization.

export const userSecurityProfiles = pgTable(
  'user_security_profiles',
  {
    id: primaryKeyId(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    roleProfileId: uuid('role_profile_id')
      .references(() => roleProfiles.id, { onDelete: 'set null' }),
    moduleProfileId: uuid('module_profile_id')
      .references(() => moduleProfiles.id, { onDelete: 'set null' }),
    isSuspended: boolean('is_suspended').default(false).notNull(),
    suspensionReason: text('suspension_reason'),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('user_sec_profiles_user_org_unique').on(table.userId, table.organizationId),
    index('user_sec_profiles_org_id_idx').on(table.organizationId),
    index('user_sec_profiles_role_prof_idx').on(table.roleProfileId),
    index('user_sec_profiles_mod_prof_idx').on(table.moduleProfileId),
  ]
);

// ----------------------------------------------------------------------------
// 12. User Permission Restrictions (Frappe User Permissions / SAP Auth Objects)
// ----------------------------------------------------------------------------
// Implements granular row-level data access restrictions. E.g., restricting a user
// to only contracts belonging to a specific department, company, or jurisdiction.

export const userPermissionRestrictions = pgTable(
  'user_permission_restrictions',
  {
    id: primaryKeyId(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    restrictedDocType: varchar('restricted_doc_type', { length: 100 }).notNull(), // 'company', 'department', 'jurisdiction', 'contract_type', 'country'
    restrictedDocValue: varchar('restricted_doc_value', { length: 255 }).notNull(), // UUID or string value
    isApplicableToAll: boolean('is_applicable_to_all').default(true).notNull(),
    allowAccess: boolean('allow_access').default(true).notNull(), // true = Allow filter, false = Explicit deny
    ...timestamps,
  },
  (table) => [
    index('user_perm_rest_user_org_idx').on(table.userId, table.organizationId),
    index('user_perm_rest_org_id_idx').on(table.organizationId),
    index('user_perm_rest_doc_type_idx').on(table.restrictedDocType),
    index('user_perm_rest_doc_val_idx').on(table.restrictedDocValue),
  ]
);

// ----------------------------------------------------------------------------
// 13. Directory Group Mappings (Active Directory / Azure AD / Okta SCIM Sync)
// ----------------------------------------------------------------------------
// Automatically maps Active Directory (Azure AD / Entra ID / Okta) security groups
// to Mkataba Role Profiles, Module Profiles, and Departments upon SSO login.

export const directoryGroupMappings = pgTable(
  'directory_group_mappings',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    ssoProviderId: uuid('sso_provider_id')
      .references(() => ssoProviders.id, { onDelete: 'cascade' }),
    directoryGroupName: varchar('directory_group_name', { length: 255 }).notNull(), // e.g. "Entra-Legal-Counsel-EastAfrica"
    directoryGroupSid: varchar('directory_group_sid', { length: 255 }), // AD SID or Azure AD Group Object ID
    roleProfileId: uuid('role_profile_id')
      .references(() => roleProfiles.id, { onDelete: 'set null' }),
    moduleProfileId: uuid('module_profile_id')
      .references(() => moduleProfiles.id, { onDelete: 'set null' }),
    defaultDepartmentId: uuid('default_department_id')
      .references(() => departments.id, { onDelete: 'set null' }),
    priority: integer('priority').default(10).notNull(),
    autoSync: boolean('auto_sync').default(true).notNull(),
    status: varchar('status', { length: 50 }).default('active').notNull(),
    ...timestamps,
  },
  (table) => [
    index('dir_group_mappings_org_id_idx').on(table.organizationId),
    index('dir_group_mappings_sso_prov_idx').on(table.ssoProviderId),
    index('dir_group_mappings_role_prof_idx').on(table.roleProfileId),
    index('dir_group_mappings_mod_prof_idx').on(table.moduleProfileId),
    index('dir_group_mappings_default_dept_idx').on(table.defaultDepartmentId),
    index('dir_group_mappings_name_idx').on(table.directoryGroupName),
    index('dir_group_mappings_sid_idx').on(table.directoryGroupSid),
  ]
);

// ----------------------------------------------------------------------------
// 14. Enterprise Security Policies (Tenant IAM & Authentication Governance)
// ----------------------------------------------------------------------------
// Organization-wide security policies governing 2FA enforcement, password rules,
// session timeouts, and IP allowlists.

export const enterpriseSecurityPolicies = pgTable(
  'enterprise_security_policies',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    twoFactorEnforcement: varchar('two_factor_enforcement', { length: 50 }).default('optional').notNull(), // 'optional', 'mandatory_all', 'mandatory_admins', 'mandatory_external'
    allowedAuthMethods: jsonb('allowed_auth_methods').default([
      'credential',
      'google',
      'microsoft_azure_ad',
      'okta',
      'passkey'
    ]).notNull(),
    passwordMinLength: integer('password_min_length').default(12).notNull(),
    passwordRequireNumbers: boolean('password_require_numbers').default(true).notNull(),
    passwordRequireSymbols: boolean('password_require_symbols').default(true).notNull(),
    passwordRequireUppercase: boolean('password_require_uppercase').default(true).notNull(),
    passwordExpiryDays: integer('password_expiry_days').default(90).notNull(), // 0 = never expire
    sessionMaxIdleMinutes: integer('session_max_idle_minutes').default(60).notNull(),
    maxConcurrentSessions: integer('max_concurrent_sessions').default(5).notNull(),
    ssoStrictEnforcement: boolean('sso_strict_enforcement').default(false).notNull(), // Disables password login if user domain has SSO
    ipWhitelist: jsonb('ip_whitelist').default([]).notNull(), // CIDR blocks allowed to authenticate
    ...timestamps,
  },
  (table) => [
    uniqueIndex('ent_sec_policies_org_unique').on(table.organizationId),
  ]
);

// ----------------------------------------------------------------------------
// Drizzle Relations
// ----------------------------------------------------------------------------

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
  activeOrganization: one(organizations, {
    fields: [sessions.activeOrganizationId],
    references: [organizations.id],
  }),
}));

export const accountsRelations = relations(accounts, ({ one }) => ({
  user: one(users, {
    fields: [accounts.userId],
    references: [users.id],
  }),
}));

export const organizationMembersRelations = relations(organizationMembers, ({ one }) => ({
  organization: one(organizations, {
    fields: [organizationMembers.organizationId],
    references: [organizations.id],
  }),
  user: one(users, {
    fields: [organizationMembers.userId],
    references: [users.id],
  }),
}));

export const organizationInvitationsRelations = relations(organizationInvitations, ({ one }) => ({
  organization: one(organizations, {
    fields: [organizationInvitations.organizationId],
    references: [organizations.id],
  }),
  inviter: one(users, {
    fields: [organizationInvitations.inviterId],
    references: [users.id],
  }),
}));

export const twoFactorsRelations = relations(twoFactors, ({ one }) => ({
  user: one(users, {
    fields: [twoFactors.userId],
    references: [users.id],
  }),
}));

export const passkeysRelations = relations(passkeys, ({ one }) => ({
  user: one(users, {
    fields: [passkeys.userId],
    references: [users.id],
  }),
}));

export const ssoProvidersRelations = relations(ssoProviders, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [ssoProviders.organizationId],
    references: [organizations.id],
  }),
  directoryGroupMappings: many(directoryGroupMappings),
}));

export const roleProfilesRelations = relations(roleProfiles, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [roleProfiles.organizationId],
    references: [organizations.id],
  }),
  roles: many(roleProfileRoles),
  userSecurityProfiles: many(userSecurityProfiles),
  directoryGroupMappings: many(directoryGroupMappings),
}));

export const roleProfileRolesRelations = relations(roleProfileRoles, ({ one }) => ({
  roleProfile: one(roleProfiles, {
    fields: [roleProfileRoles.roleProfileId],
    references: [roleProfiles.id],
  }),
  role: one(roles, {
    fields: [roleProfileRoles.roleId],
    references: [roles.id],
  }),
}));

export const moduleProfilesRelations = relations(moduleProfiles, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [moduleProfiles.organizationId],
    references: [organizations.id],
  }),
  userSecurityProfiles: many(userSecurityProfiles),
  directoryGroupMappings: many(directoryGroupMappings),
}));

export const userSecurityProfilesRelations = relations(userSecurityProfiles, ({ one }) => ({
  user: one(users, {
    fields: [userSecurityProfiles.userId],
    references: [users.id],
  }),
  organization: one(organizations, {
    fields: [userSecurityProfiles.organizationId],
    references: [organizations.id],
  }),
  roleProfile: one(roleProfiles, {
    fields: [userSecurityProfiles.roleProfileId],
    references: [roleProfiles.id],
  }),
  moduleProfile: one(moduleProfiles, {
    fields: [userSecurityProfiles.moduleProfileId],
    references: [moduleProfiles.id],
  }),
}));

export const userPermissionRestrictionsRelations = relations(userPermissionRestrictions, ({ one }) => ({
  user: one(users, {
    fields: [userPermissionRestrictions.userId],
    references: [users.id],
  }),
  organization: one(organizations, {
    fields: [userPermissionRestrictions.organizationId],
    references: [organizations.id],
  }),
}));

export const directoryGroupMappingsRelations = relations(directoryGroupMappings, ({ one }) => ({
  organization: one(organizations, {
    fields: [directoryGroupMappings.organizationId],
    references: [organizations.id],
  }),
  ssoProvider: one(ssoProviders, {
    fields: [directoryGroupMappings.ssoProviderId],
    references: [ssoProviders.id],
  }),
  roleProfile: one(roleProfiles, {
    fields: [directoryGroupMappings.roleProfileId],
    references: [roleProfiles.id],
  }),
  moduleProfile: one(moduleProfiles, {
    fields: [directoryGroupMappings.moduleProfileId],
    references: [moduleProfiles.id],
  }),
  defaultDepartment: one(departments, {
    fields: [directoryGroupMappings.defaultDepartmentId],
    references: [departments.id],
  }),
}));

export const enterpriseSecurityPoliciesRelations = relations(enterpriseSecurityPolicies, ({ one }) => ({
  organization: one(organizations, {
    fields: [enterpriseSecurityPolicies.organizationId],
    references: [organizations.id],
  }),
}));

export const trustedDevicesRelations = relations(trustedDevices, ({ one }) => ({
  user: one(users, {
    fields: [trustedDevices.userId],
    references: [users.id],
  }),
}));

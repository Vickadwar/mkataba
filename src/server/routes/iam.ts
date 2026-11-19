/**
 * ============================================================================
 * DOMAIN ROUTER: Enterprise IAM & User Governance (SAP & Frappe Style)
 * FILE: src/server/routes/iam.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * Powers enterprise user management, Active Directory / Entra ID SSO federation,
 * TOTP 2FA, WebAuthn Passkeys, SAP Composite Role Profiles, and Frappe Module Profiles.
 * 
 * WHAT THIS FILE DOES EXCLUSIVELY:
 * - Wires 15 identity and authentication tables:
 *   1. sessions ('/sessions')
 *   2. accounts ('/accounts')
 *   3. verifications ('/verifications')
 *   4. organizationMembers ('/organization-members')
 *   5. organizationInvitations ('/organization-invitations')
 *   6. twoFactors ('/two-factors')
 *   7. passkeys ('/passkeys')
 *   8. ssoProviders ('/sso-providers')
 *   9. roleProfiles ('/role-profiles')
 *   10. roleProfileRoles ('/role-profile-roles')
 *   11. moduleProfiles ('/module-profiles')
 *   12. userSecurityProfiles ('/user-security-profiles')
 *   13. userPermissionRestrictions ('/user-permission-restrictions')
 *   14. directoryGroupMappings ('/directory-group-mappings')
 *   15. enterpriseSecurityPolicies ('/enterprise-security-policies')
 * - Provides high-level endpoints for `effective-permissions` and `sync-directory-groups`.
 */

import { Hono } from 'hono';
import type { AppBindings } from '../types';
import { createCrudRouter } from '../crud/factory';
import * as schema from '@/db/schema';
import { requireAuth } from '../middleware/auth-guard';
import { getUserEffectivePermissions, syncUserDirectoryGroups } from '@/lib/enterprise-iam';
import { db } from '@/db';
import { eq } from 'drizzle-orm';

export const iamRouter = new Hono<AppBindings>();

// ----------------------------------------------------------------------------
// Mount Universal CRUD Routers for All 15 IAM Tables
// ----------------------------------------------------------------------------

iamRouter.route('/sessions', createCrudRouter('sessions', schema.sessions, { moduleName: 'settings_admin', tenantScoped: false }));
iamRouter.route('/accounts', createCrudRouter('accounts', schema.accounts, { moduleName: 'settings_admin', tenantScoped: false }));
iamRouter.route('/verifications', createCrudRouter('verifications', schema.verifications, { moduleName: 'settings_admin', tenantScoped: false }));
iamRouter.route('/organization-members', createCrudRouter('organizationMembers', schema.organizationMembers, { moduleName: 'settings_admin' }));
iamRouter.route('/organization-invitations', createCrudRouter('organizationInvitations', schema.organizationInvitations, { moduleName: 'settings_admin' }));
iamRouter.route('/two-factors', createCrudRouter('twoFactors', schema.twoFactors, { moduleName: 'settings_admin', tenantScoped: false }));
iamRouter.route('/passkeys', createCrudRouter('passkeys', schema.passkeys, { moduleName: 'settings_admin', tenantScoped: false }));
iamRouter.route('/trusted-devices', createCrudRouter('trustedDevices', schema.trustedDevices, { moduleName: 'settings_admin', tenantScoped: false }));
iamRouter.route('/sso-providers', createCrudRouter('ssoProviders', schema.ssoProviders, { moduleName: 'settings_admin' }));

// SAP & Frappe Enterprise User Management
iamRouter.route(
  '/role-profiles',
  createCrudRouter('roleProfiles', schema.roleProfiles, {
    moduleName: 'settings_admin',
    withRelations: {
      roles: true,
      directoryGroupMappings: true,
    },
  })
);
iamRouter.route('/role-profile-roles', createCrudRouter('roleProfileRoles', schema.roleProfileRoles, { moduleName: 'settings_admin', tenantScoped: false }));
iamRouter.route('/module-profiles', createCrudRouter('moduleProfiles', schema.moduleProfiles, { moduleName: 'settings_admin' }));
iamRouter.route('/user-security-profiles', createCrudRouter('userSecurityProfiles', schema.userSecurityProfiles, { moduleName: 'settings_admin' }));
iamRouter.route('/user-permission-restrictions', createCrudRouter('userPermissionRestrictions', schema.userPermissionRestrictions, { moduleName: 'settings_admin' }));
iamRouter.route('/directory-group-mappings', createCrudRouter('directoryGroupMappings', schema.directoryGroupMappings, { moduleName: 'settings_admin' }));
iamRouter.route('/enterprise-security-policies', createCrudRouter('enterpriseSecurityPolicies', schema.enterpriseSecurityPolicies, { moduleName: 'settings_admin' }));

// ----------------------------------------------------------------------------
// Child Sub-Resource Endpoints (Role Profile Bundled Roles)
// ----------------------------------------------------------------------------

/**
 * GET /iam/role-profiles/:id/roles
 * Returns atomic roles bundled inside a composite Role Profile (SAP Composite Role pattern).
 */
iamRouter.get('/role-profiles/:id/roles', requireAuth, async (c) => {
  const roleProfileId = c.req.param('id');
  const mappedRoles = await db
    .select({
      roleId: schema.roles.id,
      name: schema.roles.name,
      description: schema.roles.description,
      permissions: schema.roles.permissions,
      assignedAt: schema.roleProfileRoles.assignedAt,
    })
    .from(schema.roleProfileRoles)
    .innerJoin(schema.roles, eq(schema.roleProfileRoles.roleId, schema.roles.id))
    .where(eq(schema.roleProfileRoles.roleProfileId, roleProfileId));

  return c.json({ success: true, roleProfileId, data: mappedRoles });
});


// ----------------------------------------------------------------------------
// Specialized High-Level IAM Endpoints
// ----------------------------------------------------------------------------

/**
 * GET /iam/me/effective-permissions
 * Returns the resolved effective permissions, atomic roles, and module bounds for the current user.
 */
iamRouter.get('/me/effective-permissions', requireAuth, async (c) => {
  const user = c.get('user');
  const orgId = c.get('organizationId');

  if (!user || !orgId) {
    return c.json({ success: false, error: { message: 'User or tenant context missing' } }, 400);
  }

  const permissions = await getUserEffectivePermissions(user.id, orgId);

  return c.json({
    success: true,
    data: permissions,
  });
});

/**
 * POST /iam/sync-directory-groups
 * Synchronizes user role and module profiles with Active Directory / Azure AD groups.
 */
iamRouter.post('/sync-directory-groups', requireAuth, async (c) => {
  const orgId = c.get('organizationId');
  const body = await c.req.json();
  const { userId, directoryGroups } = body;

  if (!userId || !orgId || !Array.isArray(directoryGroups)) {
    return c.json({ success: false, error: { message: 'userId and directoryGroups array are required' } }, 400);
  }

  const result = await syncUserDirectoryGroups(userId, orgId, directoryGroups);

  return c.json({
    success: true,
    message: 'Active Directory groups synchronized successfully',
    data: result,
  });
});

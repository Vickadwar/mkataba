/**
 * ============================================================================
 * SERVICE: Enterprise Identity & Access Management (IAM) Engine
 * FILE: src/lib/enterprise-iam.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * Translates SAP NetWeaver (PFCG Composite Roles) and Frappe/ERPNext
 * (Role Profiles, Module Profiles, User Permissions, and AD/SCIM sync)
 * concepts into executable runtime authorization checks for Mkataba CLM.
 * 
 * CORE CAPABILITIES:
 * 1. Role Profiles: Bundled composite roles for user management at scale.
 * 2. Module Profiles: High-level workspace and navigation access gating.
 * 3. User Permission Restrictions: Row-level data restrictions (SAP Auth Objects / Frappe User Perms).
 * 4. Active Directory & SSO Group Sync: Auto-provisioning profiles from Entra ID / Okta group tokens.
 * 5. Security Policy Evaluation: 2FA enforcement, session idle timeouts, and IP whitelisting.
 */

import { db } from '@/db';
import {
  users,
  roles,
  userSecurityProfiles,
  roleProfiles,
  roleProfileRoles,
  moduleProfiles,
  userPermissionRestrictions,
  directoryGroupMappings,
  enterpriseSecurityPolicies,
} from '@/db/schema';
import { eq, and, inArray } from 'drizzle-orm';
import type { EnterpriseModule, TwoFactorPolicy } from '@/db/schema/enums';

export interface UserEffectivePermissions {
  userId: string;
  organizationId: string;
  roleProfile: {
    id: string;
    name: string;
    code: string;
  } | null;
  moduleProfile: {
    id: string;
    name: string;
    code: string;
    allowedModules: string[];
    deniedModules: string[];
  } | null;
  atomicRoles: string[];
  grantedPermissions: string[];
  isSuspended: boolean;
}

export interface PermissionCheckResult {
  allowed: boolean;
  reason?: string;
}

/**
 * Resolves the full effective authorization state for a user within an organization.
 * Combines their composite Role Profile, atomic roles, and Module Profile.
 */
export async function getUserEffectivePermissions(
  userId: string,
  organizationId: string
): Promise<UserEffectivePermissions> {
  // 1. Fetch user security profile
  const secProfile = await db.query.userSecurityProfiles.findFirst({
    where: and(
      eq(userSecurityProfiles.userId, userId),
      eq(userSecurityProfiles.organizationId, organizationId)
    ),
    with: {
      roleProfile: {
        with: {
          roles: {
            with: {
              role: true,
            },
          },
        },
      },
      moduleProfile: true,
    },
  });

  if (!secProfile) {
    return {
      userId,
      organizationId,
      roleProfile: null,
      moduleProfile: null,
      atomicRoles: [],
      grantedPermissions: [],
      isSuspended: false,
    };
  }

  // 2. Extract atomic roles and permissions from composite Role Profile
  const atomicRoles: string[] = [];
  const permissionSet = new Set<string>();

  if (secProfile.roleProfile?.roles) {
    for (const rpr of secProfile.roleProfile.roles) {
      if (rpr.role) {
        atomicRoles.push(rpr.role.name);
        const perms = Array.isArray(rpr.role.permissions) ? (rpr.role.permissions as string[]) : [];
        for (const p of perms) {
          permissionSet.add(p);
        }
      }
    }
  }

  // 3. Extract module profile bounds
  const moduleProfileData = secProfile.moduleProfile
    ? {
        id: secProfile.moduleProfile.id,
        name: secProfile.moduleProfile.name,
        code: secProfile.moduleProfile.code,
        allowedModules: (secProfile.moduleProfile.allowedModules as string[]) || [],
        deniedModules: (secProfile.moduleProfile.deniedModules as string[]) || [],
      }
    : null;

  return {
    userId,
    organizationId,
    roleProfile: secProfile.roleProfile
      ? {
          id: secProfile.roleProfile.id,
          name: secProfile.roleProfile.name,
          code: secProfile.roleProfile.code,
        }
      : null,
    moduleProfile: moduleProfileData,
    atomicRoles,
    grantedPermissions: Array.from(permissionSet),
    isSuspended: secProfile.isSuspended,
  };
}

/**
 * Checks whether a user is permitted to access a top-level Mkataba workspace module.
 * Equivalent to Frappe Module Profile / SAP Work Center authorization.
 */
export async function canUserAccessModule(
  userId: string,
  organizationId: string,
  moduleName: EnterpriseModule
): Promise<PermissionCheckResult> {
  const perms = await getUserEffectivePermissions(userId, organizationId);

  if (perms.isSuspended) {
    return { allowed: false, reason: 'User security profile is suspended in this organization.' };
  }

  // If no module profile is assigned, allow standard access by default
  if (!perms.moduleProfile) {
    return { allowed: true };
  }

  // Check explicit denied list first
  if (perms.moduleProfile.deniedModules.includes(moduleName)) {
    return {
      allowed: false,
      reason: `Access to '${moduleName}' is explicitly blocked by your Module Profile (${perms.moduleProfile.name}).`,
    };
  }

  // Check allowed list
  if (
    perms.moduleProfile.allowedModules.length > 0 &&
    !perms.moduleProfile.allowedModules.includes(moduleName)
  ) {
    return {
      allowed: false,
      reason: `Module '${moduleName}' is not included in your assigned Module Profile (${perms.moduleProfile.name}).`,
    };
  }

  return { allowed: true };
}

/**
 * Evaluates row-level data restrictions (SAP Authorization Objects / Frappe User Permissions).
 * Example: checking if user is allowed to access documents for 'KE' jurisdiction or 'Procurement' dept.
 */
export async function validateUserPermissionRestriction(
  userId: string,
  organizationId: string,
  docType: 'company' | 'department' | 'jurisdiction' | 'contract_type' | 'country',
  docValue: string
): Promise<PermissionCheckResult> {
  const restrictions = await db.query.userPermissionRestrictions.findMany({
    where: and(
      eq(userPermissionRestrictions.userId, userId),
      eq(userPermissionRestrictions.organizationId, organizationId),
      eq(userPermissionRestrictions.restrictedDocType, docType)
    ),
  });

  // If no restrictions exist for this docType, full access is granted by default
  if (restrictions.length === 0) {
    return { allowed: true };
  }

  // Check if there is an explicit allow or deny rule
  const matchedRule = restrictions.find((r) => r.restrictedDocValue === docValue);

  if (matchedRule) {
    return matchedRule.allowAccess
      ? { allowed: true }
      : { allowed: false, reason: `Explicit access restriction denying ${docType}: ${docValue}` };
  }

  // If restriction list exists for this docType but value is not in it, access is denied (allowlist mode)
  return {
    allowed: false,
    reason: `Access restricted: User is not authorized for ${docType}: ${docValue}`,
  };
}

/**
 * Synchronizes user roles and module profiles with Active Directory / Azure AD (Entra ID) / Okta groups.
 * Triggered automatically upon SSO callback or SCIM provisioning events.
 */
export async function syncUserDirectoryGroups(
  userId: string,
  organizationId: string,
  directoryGroupNamesOrSids: string[]
): Promise<{ mappedRoleProfileId?: string; mappedModuleProfileId?: string; defaultDepartmentId?: string }> {
  if (!directoryGroupNamesOrSids || directoryGroupNamesOrSids.length === 0) {
    return {};
  }

  // Fetch all active directory group mappings for this organization
  const mappings = await db.query.directoryGroupMappings.findMany({
    where: and(
      eq(directoryGroupMappings.organizationId, organizationId),
      eq(directoryGroupMappings.status, 'active')
    ),
    orderBy: (m, { desc }) => [desc(m.priority)],
  });

  let selectedMapping: typeof mappings[0] | undefined;

  for (const m of mappings) {
    if (
      directoryGroupNamesOrSids.includes(m.directoryGroupName) ||
      (m.directoryGroupSid && directoryGroupNamesOrSids.includes(m.directoryGroupSid))
    ) {
      selectedMapping = m;
      break; // Take highest priority match
    }
  }

  if (!selectedMapping) {
    return {};
  }

  // Upsert user security profile with mapped Role Profile and Module Profile
  await db
    .insert(userSecurityProfiles)
    .values({
      userId,
      organizationId,
      roleProfileId: selectedMapping.roleProfileId,
      moduleProfileId: selectedMapping.moduleProfileId,
    })
    .onConflictDoUpdate({
      target: [userSecurityProfiles.userId, userSecurityProfiles.organizationId],
      set: {
        roleProfileId: selectedMapping.roleProfileId,
        moduleProfileId: selectedMapping.moduleProfileId,
        updatedAt: new Date(),
      },
    });

  // If default department is specified, update user record
  if (selectedMapping.defaultDepartmentId) {
    await db
      .update(users)
      .set({
        departmentId: selectedMapping.defaultDepartmentId,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));
  }

  return {
    mappedRoleProfileId: selectedMapping.roleProfileId || undefined,
    mappedModuleProfileId: selectedMapping.moduleProfileId || undefined,
    defaultDepartmentId: selectedMapping.defaultDepartmentId || undefined,
  };
}

/**
 * Checks whether 2FA is mandatory for a given user based on tenant security policies.
 */
export async function evaluateTwoFactorEnforcement(
  organizationId: string,
  userRole: string,
  isExternalUser: boolean
): Promise<{ required: boolean; policy: TwoFactorPolicy }> {
  const policy = await db.query.enterpriseSecurityPolicies.findFirst({
    where: eq(enterpriseSecurityPolicies.organizationId, organizationId),
  });

  const enforcement = (policy?.twoFactorEnforcement as TwoFactorPolicy) || 'optional';

  switch (enforcement) {
    case 'mandatory_all':
      return { required: true, policy: enforcement };
    case 'mandatory_admins':
      return {
        required: ['super_admin', 'admin', 'legal_counsel'].includes(userRole),
        policy: enforcement,
      };
    case 'mandatory_external':
      return { required: isExternalUser, policy: enforcement };
    default:
      return { required: false, policy: enforcement };
  }
}

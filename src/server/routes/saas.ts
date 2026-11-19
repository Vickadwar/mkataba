/**
 * ============================================================================
 * DOMAIN ROUTER: SaaS Platform Operations & Core Tenant Governance
 * FILE: src/server/routes/saas.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * Manages the multi-tenant SaaS foundation: subscription plans, seat billing,
 * feature flags, usage metering, disaster recovery backups, organizational units
 * (Departments & Teams), and system-wide immutable audit logging.
 * 
 * WHAT THIS FILE DOES EXCLUSIVELY:
 * - Wires 18 SaaS platform and core organization tables:
 *   1. plans ('/plans')
 *   2. subscriptions ('/subscriptions')
 *   3. subscriptionInvoices ('/subscription-invoices')
 *   4. tenantUsage ('/tenant-usage')
 *   5. tenantFeatureFlags ('/feature-flags')
 *   6. platformAuditLogs ('/platform-audit-logs')
 *   7. tenantBackups ('/backups')
 *   8. organizations ('/organizations')
 *   9. users ('/users')
 *   10. roles ('/roles')
 *   11. permissions ('/permissions')
 *   12. userRoles ('/user-roles')
 *   13. departments ('/departments')
 *   14. teams ('/teams')
 *   15. auditLogs ('/audit-logs')
 *   16. attachments ('/attachments')
 *   17. settings ('/settings')
 *   18. integrations ('/configured-integrations')
 * - Adds child sub-resource endpoints for organization departments, members, and department teams.
 */

import { Hono } from 'hono';
import type { AppBindings } from '../types';
import { createCrudRouter } from '../crud/factory';
import * as schema from '@/db/schema';
import { db } from '@/db';
import { eq } from 'drizzle-orm';

export const saasRouter = new Hono<AppBindings>();

// ----------------------------------------------------------------------------
// Mount Universal CRUD Routers for All 18 Platform & Core Tables
// ----------------------------------------------------------------------------

// SaaS Billing & Platform Management
saasRouter.route('/plans', createCrudRouter('plans', schema.plans, { moduleName: 'settings_admin', tenantScoped: false }));
saasRouter.route('/subscriptions', createCrudRouter('subscriptions', schema.subscriptions, { moduleName: 'settings_admin' }));
saasRouter.route('/subscription-invoices', createCrudRouter('subscriptionInvoices', schema.subscriptionInvoices, { moduleName: 'settings_admin' }));
saasRouter.route('/tenant-usage', createCrudRouter('tenantUsage', schema.tenantUsage, { moduleName: 'settings_admin' }));
saasRouter.route('/feature-flags', createCrudRouter('tenantFeatureFlags', schema.tenantFeatureFlags, { moduleName: 'settings_admin' }));
saasRouter.route('/platform-audit-logs', createCrudRouter('platformAuditLogs', schema.platformAuditLogs, { moduleName: 'settings_admin', tenantScoped: false }));
saasRouter.route('/backups', createCrudRouter('tenantBackups', schema.tenantBackups, { moduleName: 'settings_admin' }));

// Core Organizational Hierarchy & User Accounts
saasRouter.route(
  '/organizations',
  createCrudRouter('organizations', schema.organizations, {
    moduleName: 'settings_admin',
    tenantScoped: false,
    withRelations: {
      departments: true,
      members: true,
      teams: true,
    },
  })
);

saasRouter.route('/users', createCrudRouter('users', schema.users, { moduleName: 'settings_admin' }));
saasRouter.route('/roles', createCrudRouter('roles', schema.roles, { moduleName: 'settings_admin' }));
saasRouter.route('/permissions', createCrudRouter('permissions', schema.permissions, { moduleName: 'settings_admin', tenantScoped: false }));
saasRouter.route('/user-roles', createCrudRouter('userRoles', schema.userRoles, { moduleName: 'settings_admin', tenantScoped: false }));

saasRouter.route(
  '/departments',
  createCrudRouter('departments', schema.departments, {
    moduleName: 'settings_admin',
    withRelations: {
      teams: true,
    },
  })
);

saasRouter.route('/teams', createCrudRouter('teams', schema.teams, { moduleName: 'settings_admin' }));
saasRouter.route('/audit-logs', createCrudRouter('auditLogs', schema.auditLogs, { moduleName: 'settings_admin' }));
saasRouter.route('/attachments', createCrudRouter('attachments', schema.attachments, { moduleName: 'settings_admin' }));
saasRouter.route('/settings', createCrudRouter('settings', schema.settings, { moduleName: 'settings_admin' }));
saasRouter.route('/configured-integrations', createCrudRouter('integrations', schema.integrations, { moduleName: 'integrations' }));

// ----------------------------------------------------------------------------
// Child Sub-Resource Endpoints (Organization Hierarchy Child Tables)
// ----------------------------------------------------------------------------

/**
 * GET /saas/organizations/:id/departments
 * Returns all business units (Legal, HR, Procurement) under an organization.
 */
saasRouter.get('/organizations/:id/departments', async (c) => {
  const organizationId = c.req.param('id');
  const depts = await db
    .select()
    .from(schema.departments)
    .where(eq(schema.departments.organizationId, organizationId));

  return c.json({ success: true, organizationId, data: depts });
});

/**
 * GET /saas/departments/:id/teams
 * Returns functional squads and teams within a department.
 */
saasRouter.get('/departments/:id/teams', async (c) => {
  const departmentId = c.req.param('id');
  const teamsList = await db
    .select()
    .from(schema.teams)
    .where(eq(schema.teams.departmentId, departmentId));

  return c.json({ success: true, departmentId, data: teamsList });
});

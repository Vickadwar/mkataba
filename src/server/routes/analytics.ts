/**
 * ============================================================================
 * DOMAIN ROUTER: Analytics, KPIs & Business Intelligence
 * FILE: src/server/routes/analytics.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * Gives corporate legal, procurement, and executive teams visibility into
 * cycle times (bottlenecks across the 10 stages), portfolio value, deviation
 * from standard playbooks, and scheduled executive reports.
 * 
 * WHAT THIS FILE DOES EXCLUSIVELY:
 * - Wires all 8 analytics and business intelligence tables:
 *   1. kpis ('/kpis')
 *   2. reports ('/reports')
 *   3. dashboards ('/dashboards')
 *   4. reportSchedules ('/schedules')
 *   5. metrics ('/metrics')
 *   6. cycleTimes ('/cycle-times')
 *   7. deviationAnalyses ('/deviation-analyses')
 *   8. savedSearches ('/saved-searches')
 */

import { Hono } from 'hono';
import type { AppBindings } from '../types';
import { createCrudRouter } from '../crud/factory';
import * as schema from '@/db/schema';

export const analyticsRouter = new Hono<AppBindings>();

// ----------------------------------------------------------------------------
// Mount Universal CRUD Routers for All 8 Analytics Tables
// ----------------------------------------------------------------------------

analyticsRouter.route('/kpis', createCrudRouter('kpis', schema.kpis, { moduleName: 'analytics' }));
analyticsRouter.route('/reports', createCrudRouter('reports', schema.reports, { moduleName: 'analytics' }));
analyticsRouter.route('/dashboards', createCrudRouter('dashboards', schema.dashboards, { moduleName: 'analytics' }));
analyticsRouter.route('/schedules', createCrudRouter('reportSchedules', schema.reportSchedules, { moduleName: 'analytics' }));
analyticsRouter.route('/metrics', createCrudRouter('metrics', schema.metrics, { moduleName: 'analytics' }));
analyticsRouter.route('/cycle-times', createCrudRouter('cycleTimes', schema.cycleTimes, { moduleName: 'analytics' }));
analyticsRouter.route('/deviation-analyses', createCrudRouter('deviationAnalyses', schema.deviationAnalyses, { moduleName: 'analytics' }));
analyticsRouter.route('/saved-searches', createCrudRouter('savedSearches', schema.savedSearches, { moduleName: 'analytics' }));

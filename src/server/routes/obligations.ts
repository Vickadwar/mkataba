/**
 * ============================================================================
 * DOMAIN ROUTER: Contract Obligations, SLAs, Milestones & Financials
 * FILE: src/server/routes/obligations.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * Manages post-execution commitments for both internal teams and external vendors:
 * SLA benchmarks, milestone deliverables, invoices, payments, renewal notices,
 * and automated reminders.
 * 
 * WHAT THIS FILE DOES EXCLUSIVELY:
 * - Wires all 11 post-execution obligation tables:
 *   1. obligationTypes ('/types')
 *   2. obligations ('/obligations')
 *   3. slas ('/slas')
 *   4. milestones ('/milestones')
 *   5. deliverables ('/deliverables')
 *   6. invoices ('/invoices')
 *   7. payments ('/payments')
 *   8. renewals ('/renewals')
 *   9. notices ('/notices')
 *   10. reminders ('/reminders')
 *   11. performanceMetrics ('/performance-metrics')
 */

import { Hono } from 'hono';
import type { AppBindings } from '../types';
import { createCrudRouter } from '../crud/factory';
import * as schema from '@/db/schema';

export const obligationsRouter = new Hono<AppBindings>();

// ----------------------------------------------------------------------------
// Mount Universal CRUD Routers for All 11 Obligation Tables
// ----------------------------------------------------------------------------

obligationsRouter.route('/types', createCrudRouter('obligationTypes', schema.obligationTypes, { moduleName: 'obligations', tenantScoped: false }));
obligationsRouter.route('/obligations', createCrudRouter('obligations', schema.obligations, { moduleName: 'obligations' }));
obligationsRouter.route('/slas', createCrudRouter('slas', schema.slas, { moduleName: 'obligations' }));
obligationsRouter.route('/milestones', createCrudRouter('milestones', schema.milestones, { moduleName: 'obligations', tenantScoped: false }));
obligationsRouter.route('/deliverables', createCrudRouter('deliverables', schema.deliverables, { moduleName: 'obligations', tenantScoped: false }));
obligationsRouter.route('/invoices', createCrudRouter('invoices', schema.invoices, { moduleName: 'obligations' }));
obligationsRouter.route('/payments', createCrudRouter('payments', schema.payments, { moduleName: 'obligations', tenantScoped: false }));
obligationsRouter.route('/renewals', createCrudRouter('renewals', schema.renewals, { moduleName: 'obligations' }));
obligationsRouter.route('/notices', createCrudRouter('notices', schema.notices, { moduleName: 'obligations' }));
obligationsRouter.route('/reminders', createCrudRouter('reminders', schema.reminders, { moduleName: 'obligations', tenantScoped: false }));
obligationsRouter.route('/performance-metrics', createCrudRouter('performanceMetrics', schema.performanceMetrics, { moduleName: 'obligations', tenantScoped: false }));

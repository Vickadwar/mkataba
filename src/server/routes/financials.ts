/**
 * ============================================================================
 * DOMAIN ROUTER: Financials, Pricing & Currencies
 * FILE: src/server/routes/financials.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * Enterprise contracts operate across multiple sovereign currencies (KES, USD, EUR),
 * fluctuating exchange rates, structured rate cards (Price Books), and tax rate brackets.
 * 
 * WHAT THIS FILE DOES EXCLUSIVELY:
 * - Wires all 5 financial infrastructure tables:
 *   1. currencies ('/currencies')
 *   2. exchangeRates ('/exchange-rates')
 *   3. priceBooks ('/price-books')
 *   4. priceBookEntries ('/price-book-entries')
 *   5. taxRates ('/tax-rates')
 * - Adds child sub-resource endpoints for price book entries.
 */

import { Hono } from 'hono';
import type { AppBindings } from '../types';
import { createCrudRouter } from '../crud/factory';
import * as schema from '@/db/schema';
import { db } from '@/db';
import { eq } from 'drizzle-orm';

export const financialsRouter = new Hono<AppBindings>();

// ----------------------------------------------------------------------------
// Mount Universal CRUD Routers for All 5 Financial Tables
// ----------------------------------------------------------------------------

financialsRouter.route('/currencies', createCrudRouter('currencies', schema.currencies, { moduleName: 'settings_admin', tenantScoped: false }));
financialsRouter.route('/exchange-rates', createCrudRouter('exchangeRates', schema.exchangeRates, { moduleName: 'settings_admin', tenantScoped: false }));

financialsRouter.route(
  '/price-books',
  createCrudRouter('priceBooks', schema.priceBooks, {
    moduleName: 'agreements',
    withRelations: {
      entries: true,
    },
  })
);

financialsRouter.route('/price-book-entries', createCrudRouter('priceBookEntries', schema.priceBookEntries, { moduleName: 'agreements', tenantScoped: false }));
financialsRouter.route('/tax-rates', createCrudRouter('taxRates', schema.taxRates, { moduleName: 'settings_admin' }));

// ----------------------------------------------------------------------------
// Child Sub-Resource Endpoints (Price Book Child Tables)
// ----------------------------------------------------------------------------

/**
 * GET /financials/price-books/:id/entries
 * Returns line-item unit rates and volume discounts under a rate card.
 */
financialsRouter.get('/price-books/:id/entries', async (c) => {
  const priceBookId = c.req.param('id');
  const entries = await db
    .select()
    .from(schema.priceBookEntries)
    .where(eq(schema.priceBookEntries.priceBookId, priceBookId));

  return c.json({ success: true, priceBookId, data: entries });
});

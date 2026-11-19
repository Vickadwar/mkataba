/**
 * ============================================================================
 * DOMAIN ROUTER: Parties, Jurisdictions, Trademarks & Calendars
 * FILE: src/server/routes/parties-geo.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * Covers external vendor and customer master records, legal signatory contacts,
 * physical addresses, sovereign jurisdictions, intellectual property licenses,
 * and synchronized calendar milestones (Google / Outlook).
 * 
 * WHAT THIS FILE DOES EXCLUSIVELY:
 * - Wires 12 related entity tables:
 *   1. companies ('/companies')
 *   2. contacts ('/contacts')
 *   3. addresses ('/addresses')
 *   4. partyRoles ('/party-roles')
 *   5. countries ('/countries')
 *   6. administrativeDivisions ('/administrative-divisions')
 *   7. jurisdictions ('/jurisdictions')
 *   8. trademarks ('/trademarks')
 *   9. trademarkRenewals ('/trademark-renewals')
 *   10. calendarEvents ('/calendar-events')
 *   11. calendarAttendees ('/calendar-attendees')
 *   12. calendarIntegrations ('/calendar-integrations')
 * - Adds child sub-resource endpoints for company contacts, addresses, and country divisions.
 */

import { Hono } from 'hono';
import type { AppBindings } from '../types';
import { createCrudRouter } from '../crud/factory';
import * as schema from '@/db/schema';
import { db } from '@/db';
import { eq, and, isNull } from 'drizzle-orm';

export const partiesGeoRouter = new Hono<AppBindings>();

// ----------------------------------------------------------------------------
// Mount Universal CRUD Routers for All 12 Tables
// ----------------------------------------------------------------------------

// Parties & Contacts
partiesGeoRouter.route(
  '/companies',
  createCrudRouter('companies', schema.companies, {
    moduleName: 'agreements',
    withRelations: {
      contacts: true,
      addresses: true,
    },
  })
);

partiesGeoRouter.route('/contacts', createCrudRouter('contacts', schema.contacts, { moduleName: 'agreements', tenantScoped: false }));
partiesGeoRouter.route('/addresses', createCrudRouter('addresses', schema.addresses, { moduleName: 'agreements', tenantScoped: false }));
partiesGeoRouter.route('/party-roles', createCrudRouter('partyRoles', schema.partyRoles, { moduleName: 'agreements', tenantScoped: false }));

// Geographic Jurisdictions
partiesGeoRouter.route(
  '/countries',
  createCrudRouter('countries', schema.countries, {
    moduleName: 'settings_admin',
    tenantScoped: false,
    withRelations: {
      administrativeDivisions: true,
    },
  })
);

partiesGeoRouter.route('/administrative-divisions', createCrudRouter('administrativeDivisions', schema.administrativeDivisions, { moduleName: 'settings_admin', tenantScoped: false }));
partiesGeoRouter.route('/jurisdictions', createCrudRouter('jurisdictions', schema.jurisdictions, { moduleName: 'settings_admin', tenantScoped: false }));

// Intellectual Property
partiesGeoRouter.route('/trademarks', createCrudRouter('trademarks', schema.trademarks, { moduleName: 'agreements' }));
partiesGeoRouter.route('/trademark-renewals', createCrudRouter('trademarkRenewals', schema.trademarkRenewals, { moduleName: 'agreements', tenantScoped: false }));

// Calendar Milestones
partiesGeoRouter.route('/calendar-events', createCrudRouter('calendarEvents', schema.calendarEvents, { moduleName: 'obligations' }));
partiesGeoRouter.route('/calendar-attendees', createCrudRouter('calendarAttendees', schema.calendarAttendees, { moduleName: 'obligations', tenantScoped: false }));
partiesGeoRouter.route('/calendar-integrations', createCrudRouter('calendarIntegrations', schema.calendarIntegrations, { moduleName: 'obligations' }));

// ----------------------------------------------------------------------------
// Child Sub-Resource Endpoints (Company & Country Child Tables)
// ----------------------------------------------------------------------------

/**
 * GET /parties-geo/companies/:id/contacts
 * Returns all registered contacts and officers for a counterparty company.
 */
partiesGeoRouter.get('/companies/:id/contacts', async (c) => {
  const companyId = c.req.param('id');
  const contacts = await db
    .select()
    .from(schema.contacts)
    .where(eq(schema.contacts.companyId, companyId));

  return c.json({ success: true, companyId, data: contacts });
});

/**
 * GET /parties-geo/companies/:id/addresses
 * Returns headquarters, billing, and operational sites for a company.
 */
partiesGeoRouter.get('/companies/:id/addresses', async (c) => {
  const companyId = c.req.param('id');
  const addresses = await db
    .select()
    .from(schema.addresses)
    .where(
      and(
        eq(schema.addresses.entityType, 'company'),
        eq(schema.addresses.entityId, companyId),
        isNull(schema.addresses.deletedAt)
      )
    );

  return c.json({ success: true, companyId, data: addresses });
});

/**
 * GET /parties-geo/countries/:id/divisions
 * Returns states, counties, or provinces within a sovereign country.
 */
partiesGeoRouter.get('/countries/:id/divisions', async (c) => {
  const countryId = c.req.param('id');
  const divisions = await db
    .select()
    .from(schema.administrativeDivisions)
    .where(eq(schema.administrativeDivisions.countryId, countryId));

  return c.json({ success: true, countryId, data: divisions });
});

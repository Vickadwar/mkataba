/**
 * ============================================================================
 * DOMAIN: Financials, Multi-Currency, Price Books & Taxation
 * FILE: src/db/schema/financials.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * Enterprise contracts are financial instruments. Commercial agreements define
 * contract values, payment milestones, volume discounts, hourly rate cards,
 * currency conversions, and tax treatments (VAT, WHT, Sales Tax, GST).
 * Keeping Financials strictly decoupled from Geography ensures a clean, modular
 * schema that is easy to understand and maintain.
 * 
 * WHAT THIS FILE DOES EXCLUSIVELY:
 * - Currencies (`currencies`): Canonical ISO-4217 currency specifications.
 * - Exchange Rates (`exchange_rates`): High-precision conversion matrices for normalized portfolio reporting.
 * - Price Books (`price_books`): Master corporate rate cards and standard price schedules.
 * - Price Book Entries (`price_book_entries`): SKU/service rates, tiers, and billing cadences.
 * - Tax Rates (`tax_rates`): Tenant-scoped and jurisdiction-linked VAT, WHT, and GST rules.
 */

import {
  pgTable,
  uuid,
  varchar,
  text,
  boolean,
  integer,
  numeric,
  timestamp,
  index,
  uniqueIndex
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { primaryKeyId, timestamps, softDelete, monetary } from './helpers';
import { organizations } from './core';

// ----------------------------------------------------------------------------
// 1. Currencies (ISO-4217 Standard)
// ----------------------------------------------------------------------------

export const currencies = pgTable(
  'currencies',
  {
    code: varchar('code', { length: 3 }).primaryKey(), // ISO 4217: "USD", "KES", "EUR", "GBP", "UGX", "TZS", "ZAR"
    name: varchar('name', { length: 100 }).notNull(), // "US Dollar", "Kenyan Shilling", "Euro"
    symbol: varchar('symbol', { length: 10 }).notNull(), // "$", "KSh", "€", "£", "USh"
    decimalPlaces: integer('decimal_places').default(2).notNull(), // 2 for USD/KES, 0 for JPY/UGX
    isBaseCurrency: boolean('is_base_currency').default(false).notNull(),
    isActive: boolean('is_active').default(true).notNull(),
    ...timestamps,
  },
  (table) => [
    index('currencies_active_idx').on(table.isActive),
  ]
);

// ----------------------------------------------------------------------------
// 2. Exchange Rates (Portfolio Normalization & Historical Conversions)
// ----------------------------------------------------------------------------

export const exchangeRates = pgTable(
  'exchange_rates',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' }), // Nullable for global market rates, set for tenant custom locked rate
    baseCurrency: varchar('base_currency', { length: 3 })
      .references(() => currencies.code, { onDelete: 'cascade' })
      .notNull(),
    targetCurrency: varchar('target_currency', { length: 3 })
      .references(() => currencies.code, { onDelete: 'cascade' })
      .notNull(),
    rate: numeric('rate', { precision: 19, scale: 6 }).notNull(), // 1 Base Currency = X Target Currency
    effectiveDate: timestamp('effective_date', { withTimezone: true }).defaultNow().notNull(),
    source: varchar('source', { length: 100 }).default('market_rate').notNull(), // 'central_bank', 'ecb', 'open_exchange_rates', 'manual_contract_override'
    ...timestamps,
  },
  (table) => [
    index('exchange_rates_currencies_idx').on(table.baseCurrency, table.targetCurrency),
    index('exchange_rates_target_currency_idx').on(table.targetCurrency),
    index('exchange_rates_effective_date_idx').on(table.effectiveDate),
    index('exchange_rates_org_id_idx').on(table.organizationId),
  ]
);

// ----------------------------------------------------------------------------
// 3. Price Books (Master Rate Cards & Standard Catalogs)
// ----------------------------------------------------------------------------

export const priceBooks = pgTable(
  'price_books',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 150 }).notNull(), // e.g. "Standard Commercial Rate Card 2026", "Enterprise SaaS Tier"
    description: text('description'),
    currencyCode: varchar('currency_code', { length: 3 })
      .references(() => currencies.code, { onDelete: 'restrict' })
      .notNull(),
    isDefault: boolean('is_default').default(false).notNull(),
    isActive: boolean('is_active').default(true).notNull(),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('price_books_org_id_idx').on(table.organizationId),
    index('price_books_currency_idx').on(table.currencyCode),
    uniqueIndex('price_books_org_name_unique').on(table.organizationId, table.name),
  ]
);

// ----------------------------------------------------------------------------
// 4. Price Book Entries (Individual SKU & Service Line Pricing)
// ----------------------------------------------------------------------------

export const priceBookEntries = pgTable(
  'price_book_entries',
  {
    id: primaryKeyId(),
    priceBookId: uuid('price_book_id')
      .references(() => priceBooks.id, { onDelete: 'cascade' })
      .notNull(),
    itemCode: varchar('item_code', { length: 100 }).notNull(), // SKU or service code
    itemName: varchar('item_name', { length: 255 }).notNull(), // "Senior Legal Consulting", "Platform License"
    unitOfMeasure: varchar('unit_of_measure', { length: 50 }).default('unit').notNull(), // 'hour', 'month', 'year', 'user'
    unitPrice: monetary('unit_price').notNull(),
    billingFrequency: varchar('billing_frequency', { length: 50 }).default('monthly').notNull(), // 'one_time', 'monthly', 'quarterly', 'annual'
    isActive: boolean('is_active').default(true).notNull(),
    ...timestamps,
  },
  (table) => [
    index('price_book_entries_pb_id_idx').on(table.priceBookId),
    uniqueIndex('price_book_entries_pb_sku_unique').on(table.priceBookId, table.itemCode),
  ]
);

// ----------------------------------------------------------------------------
// 5. Tax Rates (VAT, Withholding Tax & Sales Taxes)
// ----------------------------------------------------------------------------

export const taxRates = pgTable(
  'tax_rates',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 100 }).notNull(), // e.g. "Standard VAT 16%", "Withholding Tax 5%", "State Sales Tax"
    ratePercentage: numeric('rate_percentage', { precision: 6, scale: 3 }).notNull(), // e.g. 16.000 (16%), 5.000 (5%)
    taxType: varchar('tax_type', { length: 50 }).default('vat').notNull(), // 'vat', 'withholding_tax', 'sales_tax', 'gst'
    countryCode: varchar('country_code', { length: 2 }), // Optional ISO country code
    isRecoverable: boolean('is_recoverable').default(false).notNull(),
    isActive: boolean('is_active').default(true).notNull(),
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('tax_rates_org_id_idx').on(table.organizationId),
    uniqueIndex('tax_rates_org_name_unique').on(table.organizationId, table.name),
  ]
);

// ----------------------------------------------------------------------------
// Drizzle Relations Definitions
// ----------------------------------------------------------------------------

export const currenciesRelations = relations(currencies, ({ many }) => ({
  baseExchangeRates: many(exchangeRates, { relationName: 'base_rates' }),
  targetExchangeRates: many(exchangeRates, { relationName: 'target_rates' }),
  priceBooks: many(priceBooks),
}));

export const exchangeRatesRelations = relations(exchangeRates, ({ one }) => ({
  baseCurr: one(currencies, {
    fields: [exchangeRates.baseCurrency],
    references: [currencies.code],
    relationName: 'base_rates',
  }),
  targetCurr: one(currencies, {
    fields: [exchangeRates.targetCurrency],
    references: [currencies.code],
    relationName: 'target_rates',
  }),
  organization: one(organizations, {
    fields: [exchangeRates.organizationId],
    references: [organizations.id],
  }),
}));

export const priceBooksRelations = relations(priceBooks, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [priceBooks.organizationId],
    references: [organizations.id],
  }),
  currency: one(currencies, {
    fields: [priceBooks.currencyCode],
    references: [currencies.code],
  }),
  entries: many(priceBookEntries),
}));

export const priceBookEntriesRelations = relations(priceBookEntries, ({ one }) => ({
  priceBook: one(priceBooks, {
    fields: [priceBookEntries.priceBookId],
    references: [priceBooks.id],
  }),
}));

export const taxRatesRelations = relations(taxRates, ({ one }) => ({
  organization: one(organizations, {
    fields: [taxRates.organizationId],
    references: [organizations.id],
  }),
}));

// ----------------------------------------------------------------------------
// Type Inferences
// ----------------------------------------------------------------------------

export type Currency = typeof currencies.$inferSelect;
export type NewCurrency = typeof currencies.$inferInsert;

export type ExchangeRate = typeof exchangeRates.$inferSelect;
export type NewExchangeRate = typeof exchangeRates.$inferInsert;

export type PriceBook = typeof priceBooks.$inferSelect;
export type NewPriceBook = typeof priceBooks.$inferInsert;

export type PriceBookEntry = typeof priceBookEntries.$inferSelect;
export type NewPriceBookEntry = typeof priceBookEntries.$inferInsert;

export type TaxRate = typeof taxRates.$inferSelect;
export type NewTaxRate = typeof taxRates.$inferInsert;

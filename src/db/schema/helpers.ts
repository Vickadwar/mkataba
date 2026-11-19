/**
 * ============================================================================
 * DOMAIN: Schema Helpers & Reusable Column Utilities
 * FILE: src/db/schema/helpers.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * Enterprise schemas suffer from code drift when columns like primary keys,
 * audit timestamps, soft-delete flags, and currency amounts are written ad-hoc.
 * This file establishes an immutable standard for table metadata, ensuring every
 * entity conforms to database security, auditability, and temporal tracking rules.
 * 
 * WHAT THIS FILE DOES EXCLUSIVELY:
 * - Provides standardized `uuid` primary key generation (`uuid v4`).
 * - Provides `createdAt`, `updatedAt`, and `deletedAt` (soft-delete) timestamp helpers.
 * - Enforces financial precision (`numeric(19, 4)`) for multi-currency contract values.
 * - Provides pgvector dimension typing (1536) for OpenAI / Gemini text embeddings.
 */

import { uuid, timestamp, numeric, vector } from 'drizzle-orm/pg-core';

/**
 * Standard UUID v4 primary key column definition
 */
export const primaryKeyId = () => uuid('id').primaryKey().defaultRandom();

/**
 * Audit timestamps with timezone support
 */
export const timestamps = {
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
};

/**
 * Soft deletion timestamp helper
 */
export const softDelete = {
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
};

/**
 * Combines base columns: primary key, timestamps, and soft-delete
 */
export const baseEntity = {
  id: primaryKeyId(),
  ...timestamps,
  ...softDelete,
};

/**
 * High-precision monetary column for multi-currency contracts
 * 19 digits total, 4 decimal places (conforms to GAAP/IFRS financial accounting)
 */
export const monetary = (columnName: string) =>
  numeric(columnName, { precision: 19, scale: 4 });

/**
 * Standard vector embedding column definition for pgvector (1536 dimensions)
 * Compatible with OpenAI text-embedding-3 / Gemini text-embedding models
 */
export const vector1536 = (columnName: string) =>
  vector(columnName, { dimensions: 1536 });

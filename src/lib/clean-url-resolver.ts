/**
 * ============================================================================
 * SERVER-SIDE CLEAN URL → UUID RESOLVER (POSTGRES / DRIZZLE)
 * FILE: src/lib/clean-url-resolver.ts
 * ============================================================================
 * Transparently resolves clean slugs, business reference codes (MKT-2026-014),
 * prefixed short IDs (usr_0e8d860f, pty_14a00864), AND legacy full UUIDs into
 * exact Postgres UUIDs for all backend API routes and Server Components.
 */

import { and, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { parseCleanParam } from "./clean-urls";

export async function resolveUserUuid(rawParam: string): Promise<string | null> {
  const parsed = parseCleanParam(rawParam);
  if (parsed.fullUuid) return parsed.fullUuid;

  if (parsed.hexPrefix) {
    const pattern = `${parsed.hexPrefix}-%`;
    const [row] = await db
      .select({ id: schema.users.id })
      .from(schema.users)
      .where(and(sql`CAST(${schema.users.id} AS TEXT) ILIKE ${pattern}`, isNull(schema.users.deletedAt)))
      .limit(1);
    return row?.id || null;
  }

  return null;
}

export async function resolveCompanyUuid(
  rawParam: string,
  organizationId?: string
): Promise<string | null> {
  const parsed = parseCleanParam(rawParam);
  if (parsed.fullUuid) return parsed.fullUuid;

  const orgCond = organizationId ? eq(schema.companies.organizationId, organizationId) : undefined;

  if (parsed.hexPrefix) {
    const pattern = `${parsed.hexPrefix}-%`;
    const [row] = await db
      .select({ id: schema.companies.id })
      .from(schema.companies)
      .where(
        and(
          orgCond,
          sql`CAST(${schema.companies.id} AS TEXT) ILIKE ${pattern}`,
          isNull(schema.companies.deletedAt)
        )
      )
      .limit(1);
    if (row?.id) return row.id;
  }

  // Fallback: match by exact name or registration number
  const [byName] = await db
    .select({ id: schema.companies.id })
    .from(schema.companies)
    .where(
      and(
        orgCond,
        sql`LOWER(${schema.companies.name}) = ${parsed.codeOrSlug.toLowerCase()}`,
        isNull(schema.companies.deletedAt)
      )
    )
    .limit(1);
  return byName?.id || null;
}

export async function resolveAgreementUuid(
  rawParam: string,
  organizationId?: string
): Promise<string | null> {
  const parsed = parseCleanParam(rawParam);
  if (parsed.fullUuid) return parsed.fullUuid;

  const orgCond = organizationId ? eq(schema.agreements.organizationId, organizationId) : undefined;

  // 1. Exact contract_number match (e.g. MKT-2026-014)
  const [byNumber] = await db
    .select({ id: schema.agreements.id })
    .from(schema.agreements)
    .where(
      and(
        orgCond,
        sql`LOWER(${schema.agreements.contractNumber}) = ${parsed.codeOrSlug.toLowerCase()}`,
        isNull(schema.agreements.deletedAt)
      )
    )
    .limit(1);
  if (byNumber?.id) return byNumber.id;

  // 2. Short 8-char hex UUID prefix match (e.g. ctr_efd34237 or slug-efd34237)
  if (parsed.hexPrefix) {
    const pattern = `${parsed.hexPrefix}-%`;
    const [byPrefix] = await db
      .select({ id: schema.agreements.id })
      .from(schema.agreements)
      .where(
        and(
          orgCond,
          sql`CAST(${schema.agreements.id} AS TEXT) ILIKE ${pattern}`,
          isNull(schema.agreements.deletedAt)
        )
      )
      .limit(1);
    if (byPrefix?.id) return byPrefix.id;
  }

  return null;
}

export async function resolveDepartmentUuid(
  rawParam: string,
  organizationId?: string
): Promise<string | null> {
  const parsed = parseCleanParam(rawParam);
  if (parsed.fullUuid) return parsed.fullUuid;

  const orgCond = organizationId ? eq(schema.departments.organizationId, organizationId) : undefined;

  // 1. Short 8-char hex UUID prefix match (e.g. legal-a53178bf or dept_a53178bf)
  if (parsed.hexPrefix) {
    const pattern = `${parsed.hexPrefix}-%`;
    const [byPrefix] = await db
      .select({ id: schema.departments.id })
      .from(schema.departments)
      .where(
        and(
          orgCond,
          sql`CAST(${schema.departments.id} AS TEXT) ILIKE ${pattern}`,
          isNull(schema.departments.deletedAt)
        )
      )
      .limit(1);
    if (byPrefix?.id) return byPrefix.id;
  }

  // 2. Fallback: exact department name match
  const [byName] = await db
    .select({ id: schema.departments.id })
    .from(schema.departments)
    .where(
      and(
        orgCond,
        sql`LOWER(${schema.departments.name}) = ${parsed.codeOrSlug.toLowerCase()}`,
        isNull(schema.departments.deletedAt)
      )
    )
    .limit(1);
  return byName?.id || null;
}

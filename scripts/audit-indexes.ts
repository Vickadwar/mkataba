/**
 * ============================================================================
 * SCRIPT: Index & Partition Safety Audit
 * FILE: scripts/audit-indexes.ts
 * ============================================================================
 *
 * Checks, using Drizzle's own table metadata (getTableConfig):
 *   1. Every foreign key is covered by an index whose LEADING columns match the
 *      FK columns (Postgres does NOT auto-index FK columns; unindexed FKs cause
 *      slow joins and table-wide locks on parent DELETE/UPDATE).
 *   2. Every table declared as partitioned:
 *        - has a primary key that includes the partition key column
 *        - has every unique index include the partition key column
 *        - is NOT the target of any foreign key (Postgres requires a unique
 *          constraint on the referenced columns alone, which partitioned tables
 *          cannot provide unless it includes the partition key)
 *
 * USAGE:  pnpm db:audit-indexes        (exits 1 on any failure)
 */

import * as schema from '../src/db/schema';
import { is } from 'drizzle-orm';
import { PgTable, getTableConfig } from 'drizzle-orm/pg-core';

// Tables partitioned by scripts/partition-maintenance.sql -> partition key column (DB name)
export const PARTITIONED_TABLES: Record<string, string> = {
  audit_logs: 'created_at',
  platform_audit_logs: 'created_at',
  ai_audit_logs: 'created_at',
};

type TableInfo = ReturnType<typeof getTableConfig>;

const tables: TableInfo[] = (Object.values(schema) as unknown[])
  .filter((v): v is PgTable => !!v && typeof v === 'object' && is(v, PgTable))
  .map((t) => getTableConfig(t as PgTable));

/** Leading-column lists of every index / PK / unique column on a table. */
function coveringPrefixes(t: TableInfo): string[][] {
  const prefixes: string[][] = [];
  for (const idx of t.indexes) {
    const cols = idx.config.columns
      .map((c) => ('name' in c && typeof c.name === 'string' ? c.name : null))
      .filter((n): n is string => n !== null);
    if (cols.length) prefixes.push(cols);
  }
  for (const pk of t.primaryKeys) prefixes.push(pk.columns.map((c) => c.name));
  for (const col of t.columns) {
    if (col.primary || col.isUnique) prefixes.push([col.name]);
  }
  return prefixes;
}

function isCovered(fkCols: string[], prefixes: string[][]): boolean {
  return prefixes.some(
    (p) => p.length >= fkCols.length && fkCols.every((c, i) => p[i] === c),
  );
}

const unindexedFks: string[] = [];
const partitionErrors: string[] = [];

for (const t of tables) {
  const prefixes = coveringPrefixes(t);

  // --- 1. FK coverage ------------------------------------------------------
  for (const fk of t.foreignKeys) {
    const ref = fk.reference();
    const fkCols = ref.columns.map((c) => c.name);
    const target = getTableConfig(ref.foreignTable).name;

    if (!isCovered(fkCols, prefixes)) {
      unindexedFks.push(`${t.name}(${fkCols.join(', ')}) -> ${target}`);
    }

    // --- 2c. No inbound FKs to partitioned tables ----------------------------
    if (PARTITIONED_TABLES[target]) {
      partitionErrors.push(
        `${t.name}(${fkCols.join(', ')}) has a FK to partitioned table "${target}"`,
      );
    }
  }

  // --- 2a/2b. Partitioned table shape -----------------------------------------
  const partKey = PARTITIONED_TABLES[t.name];
  if (partKey) {
    const pkCols = t.primaryKeys.flatMap((pk) => pk.columns.map((c) => c.name));
    const inlinePk = t.columns.filter((c) => c.primary).map((c) => c.name);
    const allPk = [...pkCols, ...inlinePk];
    if (!allPk.includes(partKey)) {
      partitionErrors.push(`${t.name}: primary key (${allPk.join(', ')}) must include "${partKey}"`);
    }
    for (const idx of t.indexes.filter((i) => i.config.unique)) {
      const cols = idx.config.columns.map((c) => ('name' in c ? c.name : ''));
      if (!cols.includes(partKey)) {
        partitionErrors.push(`${t.name}: unique index "${idx.config.name}" must include "${partKey}"`);
      }
    }
  }
}

console.log('=== INDEX & PARTITION SAFETY AUDIT ===\n');
console.log(`Tables scanned: ${tables.length}`);
console.log(`Foreign keys scanned: ${tables.reduce((n, t) => n + t.foreignKeys.length, 0)}\n`);

if (unindexedFks.length) {
  console.log(`❌ ${unindexedFks.length} foreign key(s) without a covering index:`);
  unindexedFks.forEach((f) => console.log(`   - ${f}`));
} else {
  console.log('✅ Every foreign key has a covering index.');
}

if (partitionErrors.length) {
  console.log(`\n❌ ${partitionErrors.length} partitioning problem(s):`);
  partitionErrors.forEach((e) => console.log(`   - ${e}`));
} else {
  console.log(`✅ Partitioned tables are safe: ${Object.keys(PARTITIONED_TABLES).join(', ')}`);
}

process.exit(unindexedFks.length || partitionErrors.length ? 1 : 0);

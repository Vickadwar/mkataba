import * as schema from '../src/db/schema';
import { is, getTableColumns, getTableName } from 'drizzle-orm';
import { PgTable } from 'drizzle-orm/pg-core';

console.log('=== MULTI-TENANCY & COLLUSION AUDIT ===\n');

const tables: { name: string; hasOrgId: boolean; columns: string[]; uniqueIndexes: any[] }[] = [];

for (const [key, value] of Object.entries(schema)) {
  if (value && typeof value === 'object' && is(value, PgTable)) {
    const tableName = getTableName(value);
    const cols = getTableColumns(value);
    const colNames = Object.keys(cols);
    const hasOrgId = 'organizationId' in cols;

    tables.push({
      name: tableName,
      hasOrgId,
      columns: colNames,
      uniqueIndexes: []
    });
  }
}

console.log(`Found ${tables.length} tables in total.\n`);

const tenantTablesWithoutOrgId: string[] = [];
const platformSharedTables = [
  'organizations', // Tenant definition itself
  'users', // Global identity or tenant user (email unique)
  'countries', // Canonical ISO
  'currencies', // Canonical ISO
  'plans', // Platform owner billing plans
  'permissions', // Canonical RBAC vocabulary
];

for (const t of tables) {
  if (!t.hasOrgId && !platformSharedTables.includes(t.name)) {
    tenantTablesWithoutOrgId.push(t.name);
  }
}

console.log('Tables without organizationId (excluding known platform shared):');
console.log(tenantTablesWithoutOrgId);

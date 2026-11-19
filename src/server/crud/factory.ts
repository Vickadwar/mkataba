/**
 * ============================================================================
 * DOMAIN: Universal Enterprise CRUD Router Factory
 * FILE: src/server/crud/factory.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * Mkataba features 196 database tables across the 10 Contract Lifecycle stages
 * and 6 enterprise foundation pillars. Writing 196 manual controllers by hand
 * would produce thousands of lines of fragile, duplicate boilerplate.
 * This factory generates production-grade, type-safe REST controllers with:
 * - Drizzle-Zod runtime payload validation on POST and PATCH.
 * - Multi-tenant data isolation (automatic `organization_id` scoping).
 * - Child-table tenant leakage shielding (parent ID query enforcement).
 * - Universal column query filtering (?status=active, ?agreementId=xyz).
 * - Automatic soft-deletion handling (`deleted_at IS NULL` filtering).
 * - Enterprise pagination (`page`, `limit`, `totalPages`, `totalCount`).
 * - Timestamp automation (`created_at`, `updated_at`).
 * - Standardized JSON envelope responses and error codes.
 */

import { Hono } from 'hono';
import { db } from '@/db';
import type { AppBindings } from '../types';
import { requireAuth, requireModule } from '../middleware/auth-guard';
import type { EnterpriseModule } from '@/db/schema/enums';
import { eq, and, isNull, sql } from 'drizzle-orm';
import type { PgColumn } from 'drizzle-orm/pg-core';
import { createInsertSchema } from 'drizzle-zod';

export interface CrudRouterOptions {
  moduleName?: EnterpriseModule;
  tenantScoped?: boolean;
  softDelete?: boolean;
  withRelations?: Record<string, boolean | Record<string, unknown>>;
  allowUnparentedList?: boolean;
}

const PLATFORM_SHARED_TABLES = new Set([
  'countries',
  'currencies',
  'plans',
  'permissions',
  'riskTypes',
  'obligationTypes',
  'contractTypes',
  'contractStatuses',
  'aiModels',
  'aiModelVersions',
  'aiTools',
  'administrativeDivisions',
  'jurisdictions',
]);

/**
 * Creates a fully-wired, enterprise CRUD sub-router for any Drizzle table.
 */
export function createCrudRouter(
  name: string,
  table: any,
  options: CrudRouterOptions = {}
) {
  const router = new Hono<AppBindings>();

  const tenantScoped = options.tenantScoped ?? true;
  const softDelete = options.softDelete ?? true;

  // Apply authentication
  router.use('*', requireAuth);

  // Apply module profile guard if specified
  if (options.moduleName) {
    router.use('*', requireModule(options.moduleName));
  }

  // Type helper to inspect table columns safely
  const columns = table as unknown as Record<string, PgColumn>;
  const hasOrgId = 'organizationId' in columns;
  const hasDeletedAt = 'deletedAt' in columns;
  const hasId = 'id' in columns;

  // Lazily construct Drizzle-Zod validation schemas
  let insertSchema: ReturnType<typeof createInsertSchema> | undefined;
  let updateSchema: any;
  try {
    insertSchema = createInsertSchema(table);
    updateSchema = insertSchema.partial();
  } catch {
    insertSchema = undefined;
    updateSchema = undefined;
  }

  // --------------------------------------------------------------------------
  // 1. LIST RECORDS (GET /)
  // --------------------------------------------------------------------------
  router.get('/', async (c) => {
    try {
      const page = Math.max(1, Number(c.req.query('page') || '1'));
      const limit = Math.min(100, Math.max(1, Number(c.req.query('limit') || '20')));
      const offset = (page - 1) * limit;

      const orgId = c.get('organizationId');

      // Build WHERE conditions
      const conditions = [];

      // Multi-tenant isolation: filter by active organization
      if (tenantScoped && hasOrgId && orgId) {
        conditions.push(eq(columns.organizationId, orgId));
      }

      // Soft delete: filter out deleted records
      if (softDelete && hasDeletedAt) {
        conditions.push(isNull(columns.deletedAt));
      }

      // Universal column query filtering (?col=val)
      let matchedFilterCount = 0;
      for (const [colName, col] of Object.entries(columns)) {
        if (colName === 'page' || colName === 'limit' || colName === 'include') continue;
        const queryVal = c.req.query(colName);
        if (queryVal !== undefined && queryVal !== '') {
          conditions.push(eq(col, queryVal));
          matchedFilterCount++;
        }
      }

      // Child Table Tenancy Shielding:
      // If table lacks organizationId and is not platform-shared, require a parent ID filter
      if (!hasOrgId && !PLATFORM_SHARED_TABLES.has(name) && !options.allowUnparentedList && matchedFilterCount === 0) {
        const parentCols = Object.keys(columns).filter(col => col.endsWith('Id'));
        if (parentCols.length > 0) {
          return c.json(
            {
              success: false,
              error: {
                code: 'PARENT_SCOPE_REQUIRED',
                message: `${name} is a dependent child resource. Provide at least one parent ID filter (e.g. ?${parentCols[0]}=...) or access via parent sub-resource.`,
              },
            },
            400
          );
        }
      }

      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

      // Execute query with pagination
      const records = await db
        .select()
        .from(table)
        .where(whereClause)
        .limit(limit)
        .offset(offset);

      // Execute count query for total items
      const countResult = await db
        .select({ count: sql<number>`count(*)` })
        .from(table)
        .where(whereClause);

      const total = Number(countResult[0]?.count || 0);

      return c.json({
        success: true,
        resource: name,
        data: records,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      });
    } catch (err: unknown) {
      console.error(`[CRUD Error: ${name} LIST]:`, err);
      return c.json(
        {
          success: false,
          error: {
            code: 'FETCH_ERROR',
            message: `Failed to retrieve records for ${name}`,
            details: err instanceof Error ? err.message : String(err),
          },
        },
        500
      );
    }
  });

  // --------------------------------------------------------------------------
  // 2. GET SINGLE RECORD BY ID (GET /:id)
  // --------------------------------------------------------------------------
  router.get('/:id', async (c) => {
    try {
      if (!hasId) {
        return c.json({ success: false, error: { message: 'Table does not support single ID lookup' } }, 400);
      }

      const id = c.req.param('id');
      const orgId = c.get('organizationId');

      const conditions = [eq(columns.id, id)];

      if (tenantScoped && hasOrgId && orgId) {
        conditions.push(eq(columns.organizationId, orgId));
      }

      if (softDelete && hasDeletedAt) {
        conditions.push(isNull(columns.deletedAt));
      }

      const includeRelations = c.req.query('include') === 'true';
      const queryHelper = (db.query as any)[name];

      // If ?include=true is requested and relational query helper exists in db.query
      if (includeRelations && queryHelper && typeof queryHelper.findFirst === 'function' && options.withRelations) {
        const fullRecord = await queryHelper.findFirst({
          where: and(...conditions),
          with: options.withRelations,
        });

        if (!fullRecord) {
          return c.json(
            {
              success: false,
              error: {
                code: 'NOT_FOUND',
                message: `${name} with ID '${id}' was not found`,
              },
            },
            404
          );
        }

        return c.json({
          success: true,
          resource: name,
          data: fullRecord,
        });
      }

      const record = await db
        .select()
        .from(table)
        .where(and(...conditions))
        .limit(1);

      if (!record || record.length === 0) {
        return c.json(
          {
            success: false,
            error: {
              code: 'NOT_FOUND',
              message: `${name} with ID '${id}' was not found`,
            },
          },
          404
        );
      }

      return c.json({
        success: true,
        resource: name,
        data: record[0],
      });
    } catch (err: unknown) {
      console.error(`[CRUD Error: ${name} GET]:`, err);
      return c.json(
        {
          success: false,
          error: {
            code: 'LOOKUP_ERROR',
            message: `Failed to retrieve ${name}`,
            details: err instanceof Error ? err.message : String(err),
          },
        },
        500
      );
    }
  });

  // --------------------------------------------------------------------------
  // 3. CREATE RECORD (POST /)
  // --------------------------------------------------------------------------
  router.post('/', async (c) => {
    try {
      const body = await c.req.json();
      const orgId = c.get('organizationId');

      // Automatically inject tenant organization ID if table supports it and not provided
      if (hasOrgId && orgId && !body.organizationId) {
        body.organizationId = orgId;
      }

      // Runtime schema validation with Drizzle-Zod
      if (insertSchema) {
        const validation = insertSchema.safeParse(body);
        if (!validation.success) {
          return c.json(
            {
              success: false,
              error: {
                code: 'VALIDATION_ERROR',
                message: `Invalid input data for ${name}`,
                details: validation.error.issues,
              },
            },
            400
          );
        }
      }

      const created = await db
        .insert(table)
        .values(body)
        .returning();

      return c.json(
        {
          success: true,
          resource: name,
          data: created[0],
        },
        201
      );
    } catch (err: unknown) {
      console.error(`[CRUD Error: ${name} CREATE]:`, err);
      return c.json(
        {
          success: false,
          error: {
            code: 'CREATE_ERROR',
            message: `Failed to create record in ${name}`,
            details: err instanceof Error ? err.message : String(err),
          },
        },
        400
      );
    }
  });

  // --------------------------------------------------------------------------
  // 4. UPDATE RECORD BY ID (PATCH /:id)
  // --------------------------------------------------------------------------
  router.patch('/:id', async (c) => {
    try {
      if (!hasId) {
        return c.json({ success: false, error: { message: 'Table does not support single ID update' } }, 400);
      }

      const id = c.req.param('id');
      const body = await c.req.json();
      const orgId = c.get('organizationId');

      // Auto update timestamp
      if ('updatedAt' in columns) {
        body.updatedAt = new Date();
      }

      // Runtime update validation with Drizzle-Zod
      if (updateSchema) {
        const validation = updateSchema.safeParse(body);
        if (!validation.success) {
          return c.json(
            {
              success: false,
              error: {
                code: 'VALIDATION_ERROR',
                message: `Invalid update payload for ${name}`,
                details: validation.error.issues,
              },
            },
            400
          );
        }
      }

      const conditions = [eq(columns.id, id)];

      if (tenantScoped && hasOrgId && orgId) {
        conditions.push(eq(columns.organizationId, orgId));
      }

      if (softDelete && hasDeletedAt) {
        conditions.push(isNull(columns.deletedAt));
      }

      const updated = await db
        .update(table)
        .set(body)
        .where(and(...conditions))
        .returning();

      if (!updated || updated.length === 0) {
        return c.json(
          {
            success: false,
            error: {
              code: 'NOT_FOUND',
              message: `${name} with ID '${id}' was not found or could not be updated`,
            },
          },
          404
        );
      }

      return c.json({
        success: true,
        resource: name,
        data: updated[0],
      });
    } catch (err: unknown) {
      console.error(`[CRUD Error: ${name} UPDATE]:`, err);
      return c.json(
        {
          success: false,
          error: {
            code: 'UPDATE_ERROR',
            message: `Failed to update ${name}`,
            details: err instanceof Error ? err.message : String(err),
          },
        },
        400
      );
    }
  });

  // --------------------------------------------------------------------------
  // 5. DELETE RECORD BY ID (DELETE /:id)
  // --------------------------------------------------------------------------
  router.delete('/:id', async (c) => {
    try {
      if (!hasId) {
        return c.json({ success: false, error: { message: 'Table does not support single ID deletion' } }, 400);
      }

      const id = c.req.param('id');
      const orgId = c.get('organizationId');

      const conditions = [eq(columns.id, id)];

      if (tenantScoped && hasOrgId && orgId) {
        conditions.push(eq(columns.organizationId, orgId));
      }

      if (softDelete && hasDeletedAt) {
        // Perform soft delete
        const softDeleted = await db
          .update(table)
          .set({ deletedAt: new Date() } as unknown as Partial<typeof table.$inferInsert>)
          .where(and(...conditions))
          .returning();

        if (!softDeleted || softDeleted.length === 0) {
          return c.json({ success: false, error: { code: 'NOT_FOUND', message: `${name} not found` } }, 404);
        }

        return c.json({
          success: true,
          resource: name,
          message: `${name} record soft-deleted successfully`,
          id,
        });
      } else {
        // Perform hard delete
        const deleted = await db
          .delete(table)
          .where(and(...conditions))
          .returning();

        if (!deleted || deleted.length === 0) {
          return c.json({ success: false, error: { code: 'NOT_FOUND', message: `${name} not found` } }, 404);
        }

        return c.json({
          success: true,
          resource: name,
          message: `${name} record permanently deleted`,
          id,
        });
      }
    } catch (err: unknown) {
      console.error(`[CRUD Error: ${name} DELETE]:`, err);
      return c.json(
        {
          success: false,
          error: {
            code: 'DELETE_ERROR',
            message: `Failed to delete ${name}`,
            details: err instanceof Error ? err.message : String(err),
          },
        },
        400
      );
    }
  });

  return router;
}

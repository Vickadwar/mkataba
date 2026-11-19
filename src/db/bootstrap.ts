/**
 * ============================================================================
 * SUPABASE CLOUD PRE-MIGRATION BOOTSTRAP
 * FILE: src/db/bootstrap.ts
 * ============================================================================
 *
 * Enables the `vector` (pgvector) extension on Supabase PostgreSQL and creates
 * the `contract-documents` Storage bucket before `drizzle-kit push` runs.
 */

import postgres from 'postgres';
import * as dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config({ path: '.env.local' });
dotenv.config({ path: '.env' });

async function bootstrap() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL is not set in .env.local');
  }

  console.log('🔌 Connecting to Supabase Cloud PostgreSQL...');
  const sql = postgres(url, { prepare: false, max: 1 });

  try {
    console.log('🧠 Enabling pgvector extension (CREATE EXTENSION IF NOT EXISTS vector)...');
    await sql`CREATE EXTENSION IF NOT EXISTS vector;`;
    console.log('✅ pgvector extension enabled!');

    console.log('🔐 Ensuring Better Auth v1.7+ schema columns exist...');
    await sql`ALTER TABLE IF EXISTS "organizations" ADD COLUMN IF NOT EXISTS "logo" text;`;
    await sql`ALTER TABLE IF EXISTS "organizations" ADD COLUMN IF NOT EXISTS "metadata" text;`;
    await sql`ALTER TABLE IF EXISTS "two_factors" ADD COLUMN IF NOT EXISTS "verified" boolean DEFAULT true NOT NULL;`;
    await sql`ALTER TABLE IF EXISTS "two_factors" ADD COLUMN IF NOT EXISTS "failed_verification_count" integer DEFAULT 0 NOT NULL;`;
    await sql`ALTER TABLE IF EXISTS "two_factors" ADD COLUMN IF NOT EXISTS "locked_until" timestamp with time zone;`;
    console.log('✅ Better Auth schema columns verified!');
  } finally {
    await sql.end();
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (supabaseUrl && supabaseKey) {
    console.log('📦 Ensuring Supabase Storage bucket "contract-documents" exists...');
    const supabase = createClient(supabaseUrl, supabaseKey);
    const { data: buckets } = await supabase.storage.listBuckets();
    if (!buckets?.some((b) => b.name === 'contract-documents')) {
      await supabase.storage.createBucket('contract-documents', {
        public: true,
        fileSizeLimit: 52428800,
      });
      console.log('✅ Created "contract-documents" Storage bucket!');
    } else {
      console.log('✅ "contract-documents" Storage bucket already exists!');
    }
  }
}

bootstrap()
  .then(() => {
    console.log('🎉 Bootstrap finished successfully.');
    process.exit(0);
  })
  .catch((err) => {
    console.error('❌ Bootstrap error:', err);
    process.exit(1);
  });

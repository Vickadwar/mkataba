/**
 * ============================================================================
 * SERVICE: Supabase Storage Admin Client & Document Upload Helper
 * FILE: src/lib/supabase-admin.ts
 * ============================================================================
 *
 * Manages uploading contract documents (.pdf, .docx, .doc, .txt) to the
 * Supabase Storage bucket `contract-documents`. Automatically creates the
 * bucket if it does not exist, and falls back to inline data URLs if
 * Supabase Storage credentials are not yet configured.
 */

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const CONTRACT_DOCS_BUCKET = 'contract-documents';

let supabaseAdminInstance: SupabaseClient | null = null;
let bucketEnsured = false;

export function getSupabaseAdmin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key || url.includes('[PROJECT_REF]')) {
    return null;
  }

  if (!supabaseAdminInstance) {
    supabaseAdminInstance = createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }

  return supabaseAdminInstance;
}

/**
 * Uploads a document buffer to Supabase Storage (`contract-documents` bucket)
 * and returns a publicly accessible URL (or inline data URI fallback).
 */
export async function uploadContractFileToStorage(params: {
  fileName: string;
  mimeType: string;
  buffer: Buffer;
  folder?: string;
}): Promise<{ fileUrl: string; storageProvider: 'supabase' | 'inline' }> {
  const { fileName, mimeType, buffer, folder = 'uploads' } = params;
  const supabase = getSupabaseAdmin();

  if (supabase) {
    try {
      if (!bucketEnsured) {
        const { data: buckets } = await supabase.storage.listBuckets();
        const exists = buckets?.some((b) => b.name === CONTRACT_DOCS_BUCKET);
        if (!exists) {
          await supabase.storage.createBucket(CONTRACT_DOCS_BUCKET, {
            public: true,
            fileSizeLimit: 52428800, // 50MB
          });
        }
        bucketEnsured = true;
      }

      const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
      const storagePath = `${folder}/${Date.now()}-${safeName}`;

      const { error: uploadError } = await supabase.storage
        .from(CONTRACT_DOCS_BUCKET)
        .upload(storagePath, buffer, {
          contentType: mimeType,
          upsert: true,
        });

      if (!uploadError) {
        const { data: publicUrlData } = supabase.storage
          .from(CONTRACT_DOCS_BUCKET)
          .getPublicUrl(storagePath);

        if (publicUrlData?.publicUrl) {
          return {
            fileUrl: publicUrlData.publicUrl,
            storageProvider: 'supabase',
          };
        }
      } else {
        console.warn('[Supabase Storage Upload Warning]:', uploadError.message);
      }
    } catch (err) {
      console.warn('[Supabase Storage Fallback]:', err);
    }
  }

  // Fallback: inline base64 data URI (works for PDFs and small DOCX files in POC/demo)
  const base64 = buffer.toString('base64');
  return {
    fileUrl: `data:${mimeType};base64,${base64}`,
    storageProvider: 'inline',
  };
}

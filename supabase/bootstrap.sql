-- ============================================================================
-- MKATABA CLM — SUPABASE CLOUD PRE-PUSH BOOTSTRAP SQL
-- Run this once in your Supabase SQL Editor BEFORE running `pnpm db:push`
-- ============================================================================

-- 1. Enable pgvector for 1536-dimensional AI semantic contract embeddings (`ai_embeddings`)
CREATE EXTENSION IF NOT EXISTS vector;

-- 2. Ensure `contract-documents` storage bucket exists for .docx and .pdf uploads
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('contract-documents', 'contract-documents', true, 52428800)
ON CONFLICT (id) DO NOTHING;

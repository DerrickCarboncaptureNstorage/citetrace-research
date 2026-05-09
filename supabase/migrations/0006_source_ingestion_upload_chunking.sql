-- Phase 6 source ingestion, upload, and chunking foundation.
-- This adds status tracking for uploaded sources and preserves chunk metadata.
-- It does not perform LLM drafting, infer manuscript claims, or invent source content.

alter table public.source_documents
  add column if not exists file_name text,
  add column if not exists file_mime_type text,
  add column if not exists file_size bigint,
  add column if not exists ingestion_status text not null default 'Registered',
  add column if not exists chunk_count integer not null default 0,
  add column if not exists last_ingested_at timestamptz;

alter table public.document_chunks
  add column if not exists section_heading text;

create index if not exists source_documents_ingestion_status_idx
  on public.source_documents(ingestion_status);

create index if not exists source_documents_last_ingested_at_idx
  on public.source_documents(last_ingested_at desc);

create index if not exists document_chunks_section_heading_idx
  on public.document_chunks(section_heading);

drop function if exists public.match_document_chunks(vector, uuid, integer);
drop function if exists public.keyword_document_chunks(text, uuid, integer);

create or replace function public.match_document_chunks(
  query_embedding vector,
  match_project_id uuid,
  match_count integer default 8
)
returns table (
  chunk_id uuid,
  source_document_id uuid,
  project_id uuid,
  user_id uuid,
  chunk_index integer,
  content text,
  page_number integer,
  section_heading text,
  token_count integer,
  embedding_status text,
  embedding_model text,
  embedding_dimensions integer,
  metadata jsonb,
  created_at timestamptz,
  source_title text,
  source_authors text,
  source_year text,
  source_doi text,
  source_url text,
  source_venue text,
  source_type text,
  source_verification_status text,
  source_author_verified boolean,
  similarity double precision
)
language sql
stable
as $$
  select
    dc.id as chunk_id,
    dc.source_document_id,
    dc.project_id,
    dc.user_id,
    dc.chunk_index,
    dc.content,
    dc.page_number,
    dc.section_heading,
    dc.token_count,
    dc.embedding_status,
    dc.embedding_model,
    dc.embedding_dimensions,
    dc.metadata,
    dc.created_at,
    sd.title as source_title,
    sd.authors as source_authors,
    sd.year as source_year,
    sd.doi as source_doi,
    sd.url as source_url,
    sd.venue as source_venue,
    sd.source_type,
    sd.verification_status as source_verification_status,
    sd.author_verified as source_author_verified,
    1 - (dc.embedding <=> query_embedding) as similarity
  from public.document_chunks dc
  join public.source_documents sd on sd.id = dc.source_document_id
  where dc.project_id = match_project_id
    and dc.user_id = auth.uid()
    and sd.user_id = auth.uid()
    and dc.embedding is not null
  order by dc.embedding <=> query_embedding
  limit match_count;
$$;

create or replace function public.keyword_document_chunks(
  keyword_query text,
  match_project_id uuid,
  match_count integer default 8
)
returns table (
  chunk_id uuid,
  source_document_id uuid,
  project_id uuid,
  user_id uuid,
  chunk_index integer,
  content text,
  page_number integer,
  section_heading text,
  token_count integer,
  embedding_status text,
  embedding_model text,
  embedding_dimensions integer,
  metadata jsonb,
  created_at timestamptz,
  source_title text,
  source_authors text,
  source_year text,
  source_doi text,
  source_url text,
  source_venue text,
  source_type text,
  source_verification_status text,
  source_author_verified boolean,
  keyword_rank double precision
)
language sql
stable
as $$
  select
    dc.id as chunk_id,
    dc.source_document_id,
    dc.project_id,
    dc.user_id,
    dc.chunk_index,
    dc.content,
    dc.page_number,
    dc.section_heading,
    dc.token_count,
    dc.embedding_status,
    dc.embedding_model,
    dc.embedding_dimensions,
    dc.metadata,
    dc.created_at,
    sd.title as source_title,
    sd.authors as source_authors,
    sd.year as source_year,
    sd.doi as source_doi,
    sd.url as source_url,
    sd.venue as source_venue,
    sd.source_type,
    sd.verification_status as source_verification_status,
    sd.author_verified as source_author_verified,
    ts_rank_cd(
      to_tsvector('english', coalesce(dc.content, '') || ' ' || coalesce(sd.title, '') || ' ' || coalesce(sd.authors, '')),
      plainto_tsquery('english', keyword_query)
    )::double precision as keyword_rank
  from public.document_chunks dc
  join public.source_documents sd on sd.id = dc.source_document_id
  where dc.project_id = match_project_id
    and dc.user_id = auth.uid()
    and sd.user_id = auth.uid()
    and to_tsvector('english', coalesce(dc.content, '') || ' ' || coalesce(sd.title, '') || ' ' || coalesce(sd.authors, ''))
      @@ plainto_tsquery('english', keyword_query)
  order by keyword_rank desc
  limit match_count;
$$;

insert into storage.buckets (id, name, public)
values ('source-documents', 'source-documents', false)
on conflict (id) do nothing;

create policy "Users can upload own source files"
  on storage.objects for insert
  with check (
    bucket_id = 'source-documents'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users can read own source files"
  on storage.objects for select
  using (
    bucket_id = 'source-documents'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users can update own source files"
  on storage.objects for update
  using (
    bucket_id = 'source-documents'
    and auth.uid()::text = (storage.foldername(name))[1]
  )
  with check (
    bucket_id = 'source-documents'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users can delete own source files"
  on storage.objects for delete
  using (
    bucket_id = 'source-documents'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

comment on column public.source_documents.ingestion_status is 'Phase 6 upload/extraction/chunking status: Registered, Uploaded, Extracted, Chunked, Failed, or Needs Review.';
comment on column public.source_documents.chunk_count is 'Number of persisted document chunks derived from this source.';
comment on column public.source_documents.last_ingested_at is 'Timestamp of the latest upload/extraction/chunking attempt.';
comment on column public.document_chunks.section_heading is 'Best-effort heading preserved from text or Markdown structure when available.';

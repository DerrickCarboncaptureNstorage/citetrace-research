-- Phase 5 embeddings and pgvector retrieval foundation.
-- This enables storing chunk embeddings and retrieving source-grounded chunks.
-- It does not generate manuscript claims or call drafting LLMs.

alter table public.document_chunks
  add column if not exists embedding_status text not null default 'Not embedded',
  add column if not exists embedding_model text,
  add column if not exists embedding_dimensions integer;

create index if not exists document_chunks_embedding_status_idx
  on public.document_chunks(embedding_status);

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

comment on function public.match_document_chunks(vector, uuid, integer) is 'User-scoped pgvector chunk similarity search for source-grounded retrieval.';
comment on function public.keyword_document_chunks(text, uuid, integer) is 'User-scoped keyword fallback search over chunks and source metadata.';

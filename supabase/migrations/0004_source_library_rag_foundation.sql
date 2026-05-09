-- Phase 4 Source Library and RAG foundation.
-- This migration adds project/user-scoped source metadata and placeholder RAG run models.
-- It does not enable real extraction, embeddings, LLM calls, or generated claims.

create extension if not exists vector;

create table if not exists public.source_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  project_id uuid not null references public.manuscript_projects(id) on delete cascade,
  title text not null default '',
  authors text not null default '',
  year text,
  doi text,
  url text,
  venue text,
  source_type text not null default 'Manual',
  verification_status text not null default 'Unverified',
  author_verified boolean not null default false,
  notes text,
  storage_path text,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.document_chunks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  project_id uuid not null references public.manuscript_projects(id) on delete cascade,
  source_document_id uuid not null references public.source_documents(id) on delete cascade,
  chunk_index integer not null,
  content text not null,
  page_number integer,
  token_count integer,
  embedding vector,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  unique (source_document_id, chunk_index)
);

create table if not exists public.rag_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  project_id uuid not null references public.manuscript_projects(id) on delete cascade,
  source_document_id uuid references public.source_documents(id) on delete set null,
  run_type text not null,
  status text not null default 'Not configured',
  input jsonb not null default '{}',
  output jsonb not null default '{}',
  message text not null default 'RAG not configured yet.',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists source_documents_project_id_idx on public.source_documents(project_id);
create index if not exists source_documents_user_id_idx on public.source_documents(user_id);
create index if not exists source_documents_verification_status_idx on public.source_documents(verification_status);
create index if not exists document_chunks_project_id_idx on public.document_chunks(project_id);
create index if not exists document_chunks_source_document_id_idx on public.document_chunks(source_document_id);
create index if not exists rag_runs_project_id_created_at_idx on public.rag_runs(project_id, created_at desc);
create index if not exists rag_runs_status_idx on public.rag_runs(status);

alter table public.source_documents enable row level security;
alter table public.document_chunks enable row level security;
alter table public.rag_runs enable row level security;

create policy "Users can manage own source documents"
  on public.source_documents for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can manage own document chunks"
  on public.document_chunks for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can manage own rag runs"
  on public.rag_runs for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop trigger if exists set_source_documents_updated_at on public.source_documents;
create trigger set_source_documents_updated_at
before update on public.source_documents
for each row execute function public.set_updated_at();

drop trigger if exists set_rag_runs_updated_at on public.rag_runs;
create trigger set_rag_runs_updated_at
before update on public.rag_runs
for each row execute function public.set_updated_at();

comment on table public.source_documents is 'User-owned project source metadata. Manual records only in Phase 4; no fake citation generation.';
comment on table public.document_chunks is 'Future extracted text chunks for retrieval. Rows must be derived from verified source documents.';
comment on table public.rag_runs is 'Future ingestion/retrieval run records. Phase 4 stores model only; RAG is not configured yet.';
comment on column public.document_chunks.embedding is 'Placeholder vector column for future embeddings. Requires pgvector before use.';

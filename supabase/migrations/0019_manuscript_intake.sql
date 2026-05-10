-- Phase 24 manuscript intake, uploaded manuscript metadata, and raw reference blocks.
-- Uploaded manuscripts are not submitted externally. Extracted sections require author review.

create table if not exists public.manuscript_uploads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.manuscript_projects(id) on delete cascade,
  source_document_id uuid references public.source_documents(id) on delete set null,
  method text not null default 'Upload',
  file_format text not null default 'Unsupported',
  file_name text,
  file_mime_type text,
  file_size bigint,
  storage_path text,
  extraction_status text not null default 'Needs Review',
  extraction_message text not null default '',
  warnings jsonb not null default '[]'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.raw_reference_blocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.manuscript_projects(id) on delete cascade,
  manuscript_upload_id uuid references public.manuscript_uploads(id) on delete set null,
  raw_text text not null,
  parser_status text not null default 'Needs Review',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists manuscript_uploads_user_project_idx on public.manuscript_uploads(user_id, project_id);
create index if not exists manuscript_uploads_source_document_idx on public.manuscript_uploads(source_document_id);
create index if not exists raw_reference_blocks_user_project_idx on public.raw_reference_blocks(user_id, project_id);
create index if not exists raw_reference_blocks_upload_idx on public.raw_reference_blocks(manuscript_upload_id);

alter table public.manuscript_uploads enable row level security;
alter table public.raw_reference_blocks enable row level security;

drop policy if exists "Users manage own manuscript uploads" on public.manuscript_uploads;
create policy "Users manage own manuscript uploads"
  on public.manuscript_uploads for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users manage own raw reference blocks" on public.raw_reference_blocks;
create policy "Users manage own raw reference blocks"
  on public.raw_reference_blocks for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop trigger if exists set_manuscript_uploads_updated_at on public.manuscript_uploads;
create trigger set_manuscript_uploads_updated_at
before update on public.manuscript_uploads
for each row execute function public.set_updated_at();

drop trigger if exists set_raw_reference_blocks_updated_at on public.raw_reference_blocks;
create trigger set_raw_reference_blocks_updated_at
before update on public.raw_reference_blocks
for each row execute function public.set_updated_at();

comment on table public.manuscript_uploads is 'User-owned uploaded or pasted manuscript intake records. Extracted sections require author review.';
comment on table public.raw_reference_blocks is 'Raw reference list text detected during manuscript intake. Prepared for future DOI lookup without inventing metadata.';

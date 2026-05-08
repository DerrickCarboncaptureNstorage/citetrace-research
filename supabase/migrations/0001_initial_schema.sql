-- CiteTrace Research initial schema.
-- RLS-ready: enable policies after connecting the app auth flow. Policies below scope user-owned rows to auth.uid().

create extension if not exists "pgcrypto";

create table if not exists public.manuscript_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  title text not null,
  research_field text not null,
  article_type text not null,
  abstract_or_idea text,
  target_journal text not null,
  journal_profile_id uuid,
  keywords text[] not null default '{}',
  status text not null default 'Planning',
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.journal_profiles (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid,
  name text not null,
  publisher_style text not null,
  recommended_structure jsonb not null default '[]',
  abstract_requirements text,
  highlights_required boolean not null default false,
  graphical_abstract_required boolean not null default false,
  competing_interests_required boolean not null default true,
  funding_statement_required boolean not null default true,
  data_availability_required boolean not null default true,
  ai_use_disclosure_required boolean not null default true,
  reference_style_notes text,
  figure_table_rules text,
  ethics_statement_required boolean not null default false,
  supplementary_material_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.manuscript_projects
  add constraint manuscript_projects_journal_profile_fk
  foreign key (journal_profile_id) references public.journal_profiles(id) on delete set null;

create table if not exists public.evidence_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  project_id uuid not null references public.manuscript_projects(id) on delete cascade,
  claim text not null default '',
  source_title text not null default '',
  authors text not null default '',
  year text,
  doi_or_url text,
  evidence_excerpt text,
  evidence_strength text not null default 'Unsupported',
  claim_type text not null default 'Direct evidence',
  needs_author_review boolean not null default true,
  notes text,
  extraction_metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.manuscript_sections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  project_id uuid not null references public.manuscript_projects(id) on delete cascade,
  section_name text not null,
  draft_text text not null default '',
  linked_evidence_count integer not null default 0,
  unsupported_claim_count integer not null default 0,
  author_review_status text not null default 'Not started',
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, section_name)
);

create table if not exists public.integrity_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  project_id uuid not null references public.manuscript_projects(id) on delete cascade,
  review_type text not null default 'MVP deterministic review',
  status text not null default 'Completed',
  issues jsonb not null default '[]',
  summary jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  project_id uuid references public.manuscript_projects(id) on delete cascade,
  action text not null,
  actor text not null default 'system',
  details text,
  payload jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create index if not exists manuscript_projects_user_id_idx on public.manuscript_projects(user_id);
create index if not exists manuscript_projects_status_idx on public.manuscript_projects(status);
create index if not exists evidence_items_project_id_idx on public.evidence_items(project_id);
create index if not exists evidence_items_strength_idx on public.evidence_items(evidence_strength);
create index if not exists manuscript_sections_project_id_idx on public.manuscript_sections(project_id);
create index if not exists integrity_reviews_project_id_idx on public.integrity_reviews(project_id);
create index if not exists audit_logs_project_id_created_at_idx on public.audit_logs(project_id, created_at desc);

alter table public.manuscript_projects enable row level security;
alter table public.journal_profiles enable row level security;
alter table public.evidence_items enable row level security;
alter table public.manuscript_sections enable row level security;
alter table public.integrity_reviews enable row level security;
alter table public.audit_logs enable row level security;

create policy "Users can manage own manuscript projects"
  on public.manuscript_projects for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can read global or own journal profiles"
  on public.journal_profiles for select
  using (owner_user_id is null or auth.uid() = owner_user_id);

create policy "Users can manage own journal profiles"
  on public.journal_profiles for all
  using (auth.uid() = owner_user_id)
  with check (auth.uid() = owner_user_id);

create policy "Users can manage own evidence items"
  on public.evidence_items for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can manage own manuscript sections"
  on public.manuscript_sections for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can manage own integrity reviews"
  on public.integrity_reviews for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can read own audit logs"
  on public.audit_logs for select
  using (auth.uid() = user_id);

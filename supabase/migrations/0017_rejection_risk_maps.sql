-- Phase 19: Journal Rejection Risk Map persistence for ScholaSeal.
-- Stores deterministic pre-submission risk maps; it does not predict acceptance or generate reviewer comments.

create table if not exists public.rejection_risk_maps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  project_id uuid not null references public.manuscript_projects(id) on delete cascade,
  review_type text not null default 'MVP deterministic journal rejection risk map',
  rejection_risk_score integer not null default 0 check (rejection_risk_score >= 0 and rejection_risk_score <= 100),
  score_explanation text not null default '',
  items jsonb not null default '[]',
  severity_summary jsonb not null default '{}',
  category_summary jsonb not null default '{}',
  status_summary jsonb not null default '{}',
  review jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists rejection_risk_maps_project_idx on public.rejection_risk_maps(project_id, created_at desc);
create index if not exists rejection_risk_maps_user_idx on public.rejection_risk_maps(user_id);
create index if not exists rejection_risk_maps_score_idx on public.rejection_risk_maps(project_id, rejection_risk_score);

alter table public.rejection_risk_maps enable row level security;

drop policy if exists "Users can read own rejection risk maps" on public.rejection_risk_maps;
create policy "Users can read own rejection risk maps"
  on public.rejection_risk_maps
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own rejection risk maps" on public.rejection_risk_maps;
create policy "Users can insert own rejection risk maps"
  on public.rejection_risk_maps
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own rejection risk maps" on public.rejection_risk_maps;
create policy "Users can update own rejection risk maps"
  on public.rejection_risk_maps
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own rejection risk maps" on public.rejection_risk_maps;
create policy "Users can delete own rejection risk maps"
  on public.rejection_risk_maps
  for delete
  using (auth.uid() = user_id);

drop trigger if exists set_rejection_risk_maps_updated_at on public.rejection_risk_maps;
create trigger set_rejection_risk_maps_updated_at
  before update on public.rejection_risk_maps
  for each row execute function public.set_updated_at();

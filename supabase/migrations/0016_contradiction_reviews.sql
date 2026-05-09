-- Phase 18: Contradictory Evidence Finder persistence for ScholaSeal.
-- Stores deterministic contradiction-risk reviews; it does not store generated opposing evidence.

create table if not exists public.contradiction_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  project_id uuid not null references public.manuscript_projects(id) on delete cascade,
  review_type text not null default 'MVP deterministic contradiction-risk review',
  contradiction_score integer not null default 0 check (contradiction_score >= 0 and contradiction_score <= 100),
  score_explanation text not null default '',
  items jsonb not null default '[]',
  status_summary jsonb not null default '{}',
  severity_summary jsonb not null default '{}',
  review jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists contradiction_reviews_project_idx on public.contradiction_reviews(project_id, created_at desc);
create index if not exists contradiction_reviews_user_idx on public.contradiction_reviews(user_id);
create index if not exists contradiction_reviews_score_idx on public.contradiction_reviews(project_id, contradiction_score);

alter table public.contradiction_reviews enable row level security;

drop policy if exists "Users can read own contradiction reviews" on public.contradiction_reviews;
create policy "Users can read own contradiction reviews"
  on public.contradiction_reviews
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own contradiction reviews" on public.contradiction_reviews;
create policy "Users can insert own contradiction reviews"
  on public.contradiction_reviews
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own contradiction reviews" on public.contradiction_reviews;
create policy "Users can update own contradiction reviews"
  on public.contradiction_reviews
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own contradiction reviews" on public.contradiction_reviews;
create policy "Users can delete own contradiction reviews"
  on public.contradiction_reviews
  for delete
  using (auth.uid() = user_id);

drop trigger if exists set_contradiction_reviews_updated_at on public.contradiction_reviews;
create trigger set_contradiction_reviews_updated_at
  before update on public.contradiction_reviews
  for each row execute function public.set_updated_at();

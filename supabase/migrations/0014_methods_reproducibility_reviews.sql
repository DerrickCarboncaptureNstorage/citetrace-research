-- Phase 16: Methods Reproducibility Checker persistence for ScholaSeal.
-- Stores deterministic, project-scoped reproducibility review results.

create table if not exists public.methods_reproducibility_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  project_id uuid not null references public.manuscript_projects(id) on delete cascade,
  review_type text not null default 'MVP deterministic methods reproducibility review',
  status text not null default 'Needs Review' check (status in ('Complete', 'Needs Review', 'Missing Critical Detail', 'Not Applicable')),
  reproducibility_score integer not null default 0 check (reproducibility_score >= 0 and reproducibility_score <= 100),
  score_explanation text not null default '',
  issues jsonb not null default '[]',
  checklist jsonb not null default '[]',
  field_profile_checks jsonb not null default '[]',
  severity_summary jsonb not null default '{}',
  category_summary jsonb not null default '{}',
  review jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists methods_reproducibility_reviews_project_idx on public.methods_reproducibility_reviews(project_id, created_at desc);
create index if not exists methods_reproducibility_reviews_user_idx on public.methods_reproducibility_reviews(user_id);
create index if not exists methods_reproducibility_reviews_status_idx on public.methods_reproducibility_reviews(project_id, status);

alter table public.methods_reproducibility_reviews enable row level security;

drop policy if exists "Users can read own reproducibility reviews" on public.methods_reproducibility_reviews;
create policy "Users can read own reproducibility reviews"
  on public.methods_reproducibility_reviews
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own reproducibility reviews" on public.methods_reproducibility_reviews;
create policy "Users can insert own reproducibility reviews"
  on public.methods_reproducibility_reviews
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own reproducibility reviews" on public.methods_reproducibility_reviews;
create policy "Users can update own reproducibility reviews"
  on public.methods_reproducibility_reviews
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own reproducibility reviews" on public.methods_reproducibility_reviews;
create policy "Users can delete own reproducibility reviews"
  on public.methods_reproducibility_reviews
  for delete
  using (auth.uid() = user_id);

drop trigger if exists set_methods_reproducibility_reviews_updated_at on public.methods_reproducibility_reviews;
create trigger set_methods_reproducibility_reviews_updated_at
  before update on public.methods_reproducibility_reviews
  for each row execute function public.set_updated_at();

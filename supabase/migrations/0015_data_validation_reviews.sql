-- Phase 17: Data-to-Claim Validator persistence for ScholaSeal.
-- Stores deterministic validation results that link manuscript claims to existing evidence/data metadata.

create table if not exists public.data_validation_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  project_id uuid not null references public.manuscript_projects(id) on delete cascade,
  review_type text not null default 'MVP deterministic data-to-claim validation',
  validation_score integer not null default 0 check (validation_score >= 0 and validation_score <= 100),
  score_explanation text not null default '',
  items jsonb not null default '[]',
  status_summary jsonb not null default '{}',
  severity_summary jsonb not null default '{}',
  review jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists data_validation_reviews_project_idx on public.data_validation_reviews(project_id, created_at desc);
create index if not exists data_validation_reviews_user_idx on public.data_validation_reviews(user_id);
create index if not exists data_validation_reviews_score_idx on public.data_validation_reviews(project_id, validation_score);

alter table public.data_validation_reviews enable row level security;

drop policy if exists "Users can read own data validation reviews" on public.data_validation_reviews;
create policy "Users can read own data validation reviews"
  on public.data_validation_reviews
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own data validation reviews" on public.data_validation_reviews;
create policy "Users can insert own data validation reviews"
  on public.data_validation_reviews
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own data validation reviews" on public.data_validation_reviews;
create policy "Users can update own data validation reviews"
  on public.data_validation_reviews
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own data validation reviews" on public.data_validation_reviews;
create policy "Users can delete own data validation reviews"
  on public.data_validation_reviews
  for delete
  using (auth.uid() = user_id);

drop trigger if exists set_data_validation_reviews_updated_at on public.data_validation_reviews;
create trigger set_data_validation_reviews_updated_at
  before update on public.data_validation_reviews
  for each row execute function public.set_updated_at();

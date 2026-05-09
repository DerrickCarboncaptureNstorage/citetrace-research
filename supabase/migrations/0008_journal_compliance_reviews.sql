-- Phase 9 journal compliance review foundation.
-- Reviews are deterministic and based only on selected starter journal profiles.
-- This does not invent journal rules, research content, citations, DOIs, papers, or sources.

create table if not exists public.journal_compliance_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  project_id uuid not null references public.manuscript_projects(id) on delete cascade,
  journal_profile_key text not null,
  journal_profile_name text not null,
  status text not null default 'Needs Review',
  summary text not null default '',
  issue_count integer not null default 0,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.journal_compliance_issues (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  project_id uuid not null references public.manuscript_projects(id) on delete cascade,
  review_id uuid not null references public.journal_compliance_reviews(id) on delete cascade,
  requirement_key text not null,
  requirement_name text not null,
  status text not null,
  severity text not null,
  explanation text not null,
  recommended_action text not null,
  profile_source text not null,
  resolved boolean not null default false,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists journal_compliance_reviews_project_created_idx
  on public.journal_compliance_reviews(project_id, created_at desc);

create index if not exists journal_compliance_reviews_user_idx
  on public.journal_compliance_reviews(user_id);

create index if not exists journal_compliance_issues_review_idx
  on public.journal_compliance_issues(review_id);

create index if not exists journal_compliance_issues_project_status_idx
  on public.journal_compliance_issues(project_id, status);

alter table public.journal_compliance_reviews enable row level security;
alter table public.journal_compliance_issues enable row level security;

create policy "Users can manage own journal compliance reviews"
  on public.journal_compliance_reviews for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can manage own journal compliance issues"
  on public.journal_compliance_issues for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop trigger if exists set_journal_compliance_reviews_updated_at on public.journal_compliance_reviews;
create trigger set_journal_compliance_reviews_updated_at
before update on public.journal_compliance_reviews
for each row execute function public.set_updated_at();

drop trigger if exists set_journal_compliance_issues_updated_at on public.journal_compliance_issues;
create trigger set_journal_compliance_issues_updated_at
before update on public.journal_compliance_issues
for each row execute function public.set_updated_at();

comment on table public.journal_compliance_reviews is 'Deterministic journal compliance review results based on selected starter journal profiles.';
comment on table public.journal_compliance_issues is 'Individual journal compliance findings. Status is Complete, Missing, Needs Review, or Not Applicable.';

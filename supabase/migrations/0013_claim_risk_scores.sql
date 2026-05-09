-- Phase 15: Claim Risk Score persistence for ScholaSeal.
-- Deterministic claim-level risk scoring results are project/user scoped.

create table if not exists public.claim_risk_scores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  project_id uuid not null references public.manuscript_projects(id) on delete cascade,
  evidence_item_id text not null,
  claim_text text not null default '',
  risk_score integer not null default 0 check (risk_score >= 0 and risk_score <= 100),
  risk_level text not null default 'Low' check (risk_level in ('Low', 'Medium', 'High', 'Critical')),
  risk_categories text[] not null default '{}',
  risk_explanation text not null default '',
  evidence_basis text not null default '',
  recommended_author_action text not null default '',
  author_verification_status text not null default 'Needs Review' check (author_verification_status in ('Author verified', 'Needs Review')),
  linked_source_metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists claim_risk_scores_project_idx on public.claim_risk_scores(project_id, risk_score desc);
create index if not exists claim_risk_scores_user_idx on public.claim_risk_scores(user_id);
create index if not exists claim_risk_scores_evidence_item_idx on public.claim_risk_scores(project_id, evidence_item_id);
create index if not exists claim_risk_scores_level_idx on public.claim_risk_scores(project_id, risk_level);

alter table public.claim_risk_scores enable row level security;

drop policy if exists "Users can read own claim risk scores" on public.claim_risk_scores;
create policy "Users can read own claim risk scores"
  on public.claim_risk_scores
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own claim risk scores" on public.claim_risk_scores;
create policy "Users can insert own claim risk scores"
  on public.claim_risk_scores
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own claim risk scores" on public.claim_risk_scores;
create policy "Users can update own claim risk scores"
  on public.claim_risk_scores
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own claim risk scores" on public.claim_risk_scores;
create policy "Users can delete own claim risk scores"
  on public.claim_risk_scores
  for delete
  using (auth.uid() = user_id);

drop trigger if exists set_claim_risk_scores_updated_at on public.claim_risk_scores;
create trigger set_claim_risk_scores_updated_at
  before update on public.claim_risk_scores
  for each row execute function public.set_updated_at();

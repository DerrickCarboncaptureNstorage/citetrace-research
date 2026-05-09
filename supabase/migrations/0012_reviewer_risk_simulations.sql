-- Phase 14 Reviewer Risk Simulation.
-- Stores deterministic MVP reviewer-risk observations generated from existing project data.
-- This does not call LLMs, invent reviewer comments, citations, sources, journal rules, or research content.

create table if not exists public.reviewer_risk_simulations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  project_id uuid not null references public.manuscript_projects(id) on delete cascade,
  review_type text not null default 'MVP deterministic reviewer risk simulation',
  reviewer_readiness_score integer not null default 0,
  score_explanation text not null default '',
  risks jsonb not null default '[]',
  severity_summary jsonb not null default '{}',
  category_summary jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create index if not exists reviewer_risk_simulations_project_created_idx
  on public.reviewer_risk_simulations(project_id, created_at desc);

create index if not exists reviewer_risk_simulations_user_idx
  on public.reviewer_risk_simulations(user_id);

create index if not exists reviewer_risk_simulations_score_idx
  on public.reviewer_risk_simulations(reviewer_readiness_score);

alter table public.reviewer_risk_simulations enable row level security;

create policy "Users can manage own reviewer risk simulations"
  on public.reviewer_risk_simulations for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

comment on table public.reviewer_risk_simulations is 'Deterministic MVP reviewer-risk simulations. Scores are not peer-review predictions or publication guarantees.';
comment on column public.reviewer_risk_simulations.risks is 'Structured reviewer-risk observations generated only from existing project data.';
comment on column public.reviewer_risk_simulations.reviewer_readiness_score is 'Deterministic 0-100 guidance score, not an acceptance estimate.';

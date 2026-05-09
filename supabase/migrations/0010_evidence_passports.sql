-- Phase 11 Evidence Passport foundation.
-- Stores deterministic evidence audit reports generated from existing project data.
-- Scores are MVP traceability indicators only; they are not peer-review, acceptance, or publication predictions.
-- This does not generate manuscript text or invent citations, DOIs, papers, sources, journal rules, or research content.

create table if not exists public.evidence_passports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  project_id uuid not null references public.manuscript_projects(id) on delete cascade,
  status text not null default 'Needs Review',
  export_audience text not null default 'Research integrity audit',
  scores jsonb not null default '{}',
  report jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists evidence_passports_project_created_idx
  on public.evidence_passports(project_id, created_at desc);

create index if not exists evidence_passports_user_idx
  on public.evidence_passports(user_id);

create index if not exists evidence_passports_status_idx
  on public.evidence_passports(status);

alter table public.evidence_passports enable row level security;

create policy "Users can manage own evidence passports"
  on public.evidence_passports for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop trigger if exists set_evidence_passports_updated_at on public.evidence_passports;
create trigger set_evidence_passports_updated_at
before update on public.evidence_passports
for each row execute function public.set_updated_at();

comment on table public.evidence_passports is 'Evidence Passport audit reports for claim-to-source traceability, deterministic scoring, review status, and audit readiness.';
comment on column public.evidence_passports.scores is 'Deterministic MVP indicators for citation coverage, author verification, unsupported-claim safety, journal compliance, and source traceability.';
comment on column public.evidence_passports.report is 'Structured Evidence Passport JSON generated from project, sources, evidence, retrieval, compliance, integrity, and audit data.';

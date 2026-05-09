-- Phase 12 AI-Use Disclosure Engine.
-- Stores author-completed AI-use questionnaire answers and draft disclosure statements.
-- Statements are generated only from user-selected answers and must be author reviewed.
-- This does not invent journal rules, citations, sources, research claims, or manuscript content.

create table if not exists public.ai_use_disclosures (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  project_id uuid not null references public.manuscript_projects(id) on delete cascade,
  status text not null default 'Not Started',
  answers jsonb not null default '{}',
  draft_statement text not null default '',
  warnings text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(project_id, user_id)
);

create index if not exists ai_use_disclosures_project_idx
  on public.ai_use_disclosures(project_id);

create index if not exists ai_use_disclosures_user_idx
  on public.ai_use_disclosures(user_id);

create index if not exists ai_use_disclosures_status_idx
  on public.ai_use_disclosures(status);

alter table public.ai_use_disclosures enable row level security;

create policy "Users can manage own AI-use disclosures"
  on public.ai_use_disclosures for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop trigger if exists set_ai_use_disclosures_updated_at on public.ai_use_disclosures;
create trigger set_ai_use_disclosures_updated_at
before update on public.ai_use_disclosures
for each row execute function public.set_updated_at();

comment on table public.ai_use_disclosures is 'Author-completed AI-use disclosure questionnaire and draft statement for a manuscript project.';
comment on column public.ai_use_disclosures.answers is 'Structured user-selected answers. Disclosure generation must use only these answers.';
comment on column public.ai_use_disclosures.draft_statement is 'Draft disclosure text requiring author and journal-policy review before submission.';

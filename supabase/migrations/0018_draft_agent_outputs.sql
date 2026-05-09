-- Phase 20: Evidence-Grounded Manuscript Drafting Agent persistence for ScholaSeal.
-- Stores author-review draft outputs and refusals. Drafts are not submission-ready and require author review.

create table if not exists public.draft_agent_outputs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  project_id uuid not null references public.manuscript_projects(id) on delete cascade,
  section text not null,
  status text not null default 'Needs Review',
  label text not null default 'Draft text — author review required.',
  draft_text text not null default '',
  warnings jsonb not null default '[]',
  readiness_checklist jsonb not null default '[]',
  evidence_ids text[] not null default '{}',
  source_references jsonb not null default '[]',
  provider_status text not null default 'Not configured',
  provider_message text not null default '',
  output jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists draft_agent_outputs_project_idx on public.draft_agent_outputs(project_id, created_at desc);
create index if not exists draft_agent_outputs_user_idx on public.draft_agent_outputs(user_id);
create index if not exists draft_agent_outputs_project_section_idx on public.draft_agent_outputs(project_id, section, created_at desc);

alter table public.draft_agent_outputs enable row level security;

drop policy if exists "Users can read own draft agent outputs" on public.draft_agent_outputs;
create policy "Users can read own draft agent outputs"
  on public.draft_agent_outputs
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own draft agent outputs" on public.draft_agent_outputs;
create policy "Users can insert own draft agent outputs"
  on public.draft_agent_outputs
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own draft agent outputs" on public.draft_agent_outputs;
create policy "Users can update own draft agent outputs"
  on public.draft_agent_outputs
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own draft agent outputs" on public.draft_agent_outputs;
create policy "Users can delete own draft agent outputs"
  on public.draft_agent_outputs
  for delete
  using (auth.uid() = user_id);

drop trigger if exists set_draft_agent_outputs_updated_at on public.draft_agent_outputs;
create trigger set_draft_agent_outputs_updated_at
  before update on public.draft_agent_outputs
  for each row execute function public.set_updated_at();

-- Phase 3 Supabase Auth and user ownership policy refinements.
-- Assumption: application writes user-owned rows with user_id = auth.uid().
-- Dashboard and project routes require an authenticated Supabase user when env vars are configured.

drop policy if exists "Users can read own audit logs" on public.audit_logs;

create policy "Users can read own audit logs"
  on public.audit_logs for select
  using (auth.uid() = user_id);

create policy "Users can insert own audit logs"
  on public.audit_logs for insert
  with check (auth.uid() = user_id);

create policy "Users can update own audit logs"
  on public.audit_logs for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

comment on table public.manuscript_projects is 'User-owned manuscript project records. RLS requires user_id = auth.uid().';
comment on table public.evidence_items is 'User-owned evidence rows scoped to manuscript projects. RLS requires user_id = auth.uid().';
comment on table public.manuscript_sections is 'User-owned manuscript section drafts scoped to projects. RLS requires user_id = auth.uid().';
comment on table public.audit_logs is 'User-owned audit events scoped to projects where applicable. RLS requires user_id = auth.uid().';

-- Phase 2 persistence foundation.
-- Keeps UUID relationships for future normalized journal profiles while adding
-- a stable profile key for the MVP TypeScript starter profiles.

alter table public.manuscript_projects
  add column if not exists journal_profile_key text;

create index if not exists manuscript_projects_journal_profile_key_idx
  on public.manuscript_projects(journal_profile_key);

-- Keep updated_at current for mutable MVP tables.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_manuscript_projects_updated_at on public.manuscript_projects;
create trigger set_manuscript_projects_updated_at
before update on public.manuscript_projects
for each row execute function public.set_updated_at();

drop trigger if exists set_journal_profiles_updated_at on public.journal_profiles;
create trigger set_journal_profiles_updated_at
before update on public.journal_profiles
for each row execute function public.set_updated_at();

drop trigger if exists set_evidence_items_updated_at on public.evidence_items;
create trigger set_evidence_items_updated_at
before update on public.evidence_items
for each row execute function public.set_updated_at();

drop trigger if exists set_manuscript_sections_updated_at on public.manuscript_sections;
create trigger set_manuscript_sections_updated_at
before update on public.manuscript_sections
for each row execute function public.set_updated_at();

drop trigger if exists set_integrity_reviews_updated_at on public.integrity_reviews;
create trigger set_integrity_reviews_updated_at
before update on public.integrity_reviews
for each row execute function public.set_updated_at();

comment on column public.manuscript_projects.user_id is 'Prepared for Supabase Auth ownership. RLS policies scope this to auth.uid().';
comment on column public.evidence_items.user_id is 'Prepared for Supabase Auth ownership. RLS policies scope this to auth.uid().';
comment on column public.manuscript_sections.user_id is 'Prepared for Supabase Auth ownership. RLS policies scope this to auth.uid().';
comment on column public.audit_logs.user_id is 'Prepared for Supabase Auth ownership. RLS policies scope this to auth.uid() where present.';
comment on column public.manuscript_projects.journal_profile_key is 'Stable MVP profile key such as elsevier-style, springer-nature-style, or generic-academic.';

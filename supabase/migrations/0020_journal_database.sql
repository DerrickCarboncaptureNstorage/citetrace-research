-- Phase 25 journal database and Journal Finder foundation.
-- Publisher-level starter metadata only. Every rule requires author confirmation before submission.

create table if not exists public.publishers (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  website_url text not null,
  notes text not null default '',
  verification_status text not null default 'Needs Author Confirmation',
  confidence_level text not null default 'Medium',
  last_verified_date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.journals (
  id uuid primary key default gen_random_uuid(),
  publisher_id uuid not null references public.publishers(id) on delete cascade,
  journal_name text not null,
  issn text,
  eissn text,
  discipline text not null default 'Multidisciplinary',
  category text not null default 'Publisher-level starter profile',
  author_guidelines_url text not null,
  ai_policy_url text not null,
  reference_style_note text not null default '',
  last_verified_date date not null,
  verification_status text not null default 'Needs Author Confirmation',
  confidence_level text not null default 'Medium',
  needs_author_confirmation boolean not null default true,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (publisher_id, journal_name)
);

create table if not exists public.journal_article_types (
  id uuid primary key default gen_random_uuid(),
  journal_id uuid not null references public.journals(id) on delete cascade,
  article_type text not null,
  notes text not null default '',
  source_url text not null,
  last_checked_date date not null,
  verification_status text not null default 'Needs Author Confirmation',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (journal_id, article_type)
);

create table if not exists public.journal_requirements (
  id uuid primary key default gen_random_uuid(),
  journal_id uuid not null references public.journals(id) on delete cascade,
  requirement_key text not null,
  requirement_name text not null,
  applicability text not null default 'Unknown',
  details text not null,
  source_url text not null,
  last_checked_date date not null,
  verification_status text not null default 'Needs Author Confirmation',
  confidence_level text not null default 'Medium',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (journal_id, requirement_key)
);

create table if not exists public.journal_ai_policies (
  id uuid primary key default gen_random_uuid(),
  journal_id uuid not null references public.journals(id) on delete cascade unique,
  policy_url text not null,
  policy_summary text not null,
  disclosure_required text not null default 'Recommended',
  last_checked_date date not null,
  verification_status text not null default 'Needs Author Confirmation',
  confidence_level text not null default 'Medium',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.journal_author_guideline_sources (
  id uuid primary key default gen_random_uuid(),
  journal_id uuid not null references public.journals(id) on delete cascade,
  source_type text not null,
  title text not null,
  url text not null,
  last_checked_date date not null,
  verification_status text not null default 'Needs Author Confirmation',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (journal_id, source_type, url)
);

create table if not exists public.journal_verification_logs (
  id uuid primary key default gen_random_uuid(),
  journal_id uuid not null references public.journals(id) on delete cascade,
  checked_at date not null,
  checked_by text not null,
  status text not null default 'Needs Author Confirmation',
  source_url text not null,
  notes text not null default '',
  created_at timestamptz not null default now()
);

alter table public.manuscript_projects
  add column if not exists selected_journal_id uuid references public.journals(id) on delete set null;

create index if not exists journals_publisher_idx on public.journals(publisher_id);
create index if not exists journals_search_idx on public.journals using gin (to_tsvector('simple', journal_name || ' ' || discipline || ' ' || category));
create index if not exists journal_requirements_journal_idx on public.journal_requirements(journal_id);
create index if not exists journal_sources_journal_idx on public.journal_author_guideline_sources(journal_id);
create index if not exists journal_verification_logs_journal_idx on public.journal_verification_logs(journal_id);
create index if not exists manuscript_projects_selected_journal_idx on public.manuscript_projects(selected_journal_id);

alter table public.publishers enable row level security;
alter table public.journals enable row level security;
alter table public.journal_article_types enable row level security;
alter table public.journal_requirements enable row level security;
alter table public.journal_ai_policies enable row level security;
alter table public.journal_author_guideline_sources enable row level security;
alter table public.journal_verification_logs enable row level security;

drop policy if exists "Journal metadata readable" on public.publishers;
create policy "Journal metadata readable" on public.publishers for select using (true);
drop policy if exists "Journal records readable" on public.journals;
create policy "Journal records readable" on public.journals for select using (true);
drop policy if exists "Journal article types readable" on public.journal_article_types;
create policy "Journal article types readable" on public.journal_article_types for select using (true);
drop policy if exists "Journal requirements readable" on public.journal_requirements;
create policy "Journal requirements readable" on public.journal_requirements for select using (true);
drop policy if exists "Journal AI policies readable" on public.journal_ai_policies;
create policy "Journal AI policies readable" on public.journal_ai_policies for select using (true);
drop policy if exists "Journal guideline sources readable" on public.journal_author_guideline_sources;
create policy "Journal guideline sources readable" on public.journal_author_guideline_sources for select using (true);
drop policy if exists "Journal verification logs readable" on public.journal_verification_logs;
create policy "Journal verification logs readable" on public.journal_verification_logs for select using (true);

drop trigger if exists set_publishers_updated_at on public.publishers;
create trigger set_publishers_updated_at before update on public.publishers for each row execute function public.set_updated_at();
drop trigger if exists set_journals_updated_at on public.journals;
create trigger set_journals_updated_at before update on public.journals for each row execute function public.set_updated_at();
drop trigger if exists set_journal_article_types_updated_at on public.journal_article_types;
create trigger set_journal_article_types_updated_at before update on public.journal_article_types for each row execute function public.set_updated_at();
drop trigger if exists set_journal_requirements_updated_at on public.journal_requirements;
create trigger set_journal_requirements_updated_at before update on public.journal_requirements for each row execute function public.set_updated_at();
drop trigger if exists set_journal_ai_policies_updated_at on public.journal_ai_policies;
create trigger set_journal_ai_policies_updated_at before update on public.journal_ai_policies for each row execute function public.set_updated_at();
drop trigger if exists set_journal_author_guideline_sources_updated_at on public.journal_author_guideline_sources;
create trigger set_journal_author_guideline_sources_updated_at before update on public.journal_author_guideline_sources for each row execute function public.set_updated_at();

with publisher_seed(id, journal_id, name, website_url, author_guidelines_url, ai_policy_url, discipline, reference_style_note, confidence_level, notes) as (
  values
    ('0f9a57af-6d65-4f71-a6c5-ef5d58a4e001'::uuid, '1f9a57af-6d65-4f71-a6c5-ef5d58a4e001'::uuid, 'Elsevier', 'https://www.elsevier.com', 'https://www.elsevier.com/researcher/author/policies-and-guidelines', 'https://www.elsevier.com/about/policies-and-standards/the-use-of-generative-ai-and-ai-assisted-technologies-in-writing-for-elsevier', 'Multidisciplinary', 'Reference style varies by Elsevier journal. Confirm the selected journal guide before formatting.', 'Medium', 'Publisher-level starter metadata only; individual Elsevier journals may differ.'),
    ('0f9a57af-6d65-4f71-a6c5-ef5d58a4e002'::uuid, '1f9a57af-6d65-4f71-a6c5-ef5d58a4e002'::uuid, 'Springer Nature', 'https://www.springernature.com', 'https://www.springernature.com/gp/authors', 'https://www.springernature.com/gp/editorial-policies/artificial-intelligence--ai-/25428500', 'Multidisciplinary', 'Reference style varies by Springer Nature journal and article type.', 'Medium', 'Publisher-level starter metadata only; verify the specific journal submission guidelines.'),
    ('0f9a57af-6d65-4f71-a6c5-ef5d58a4e003'::uuid, '1f9a57af-6d65-4f71-a6c5-ef5d58a4e003'::uuid, 'Wiley', 'https://www.wiley.com', 'https://authorservices.wiley.com/author-resources/Journal-Authors/Prepare/index.html', 'https://authorservices.wiley.com/ethics-guidelines/index.html', 'Multidisciplinary', 'Reference style varies by Wiley journal. Check the author guidelines for the selected title.', 'Medium', 'Publisher-level starter metadata only; journal pages remain authoritative.'),
    ('0f9a57af-6d65-4f71-a6c5-ef5d58a4e004'::uuid, '1f9a57af-6d65-4f71-a6c5-ef5d58a4e004'::uuid, 'Taylor & Francis', 'https://www.tandfonline.com', 'https://authorservices.taylorandfrancis.com/publishing-your-research/writing-your-paper/', 'https://authorservices.taylorandfrancis.com/editorial-policies/defining-authorship-research-paper/', 'Multidisciplinary', 'Reference style varies by Taylor & Francis journal.', 'Medium', 'Publisher-level starter metadata only; journal-specific instructions must be checked.'),
    ('0f9a57af-6d65-4f71-a6c5-ef5d58a4e005'::uuid, '1f9a57af-6d65-4f71-a6c5-ef5d58a4e005'::uuid, 'MDPI', 'https://www.mdpi.com', 'https://www.mdpi.com/authors/instructions', 'https://www.mdpi.com/ethics', 'Multidisciplinary', 'MDPI reference guidance should be confirmed against the target journal instructions.', 'Medium', 'Publisher-level starter metadata only; verify the selected MDPI journal page.'),
    ('0f9a57af-6d65-4f71-a6c5-ef5d58a4e006'::uuid, '1f9a57af-6d65-4f71-a6c5-ef5d58a4e006'::uuid, 'IEEE', 'https://www.ieee.org', 'https://journals.ieeeauthorcenter.ieee.org/', 'https://journals.ieeeauthorcenter.ieee.org/become-an-ieee-journal-author/publishing-ethics/guidelines-and-policies/', 'Engineering, computer science, technology', 'IEEE journals usually use IEEE reference conventions, but journal-specific instructions remain authoritative.', 'Medium', 'Publisher-level starter metadata only; verify publication-specific requirements.'),
    ('0f9a57af-6d65-4f71-a6c5-ef5d58a4e007'::uuid, '1f9a57af-6d65-4f71-a6c5-ef5d58a4e007'::uuid, 'ACM', 'https://www.acm.org', 'https://www.acm.org/publications/authors/submissions', 'https://www.acm.org/publications/policies/frequently-asked-questions', 'Computer science', 'ACM publications use ACM templates and reference requirements; verify the venue instructions.', 'Medium', 'Publisher-level starter metadata only; conference and journal requirements can differ.'),
    ('0f9a57af-6d65-4f71-a6c5-ef5d58a4e008'::uuid, '1f9a57af-6d65-4f71-a6c5-ef5d58a4e008'::uuid, 'Sage', 'https://sagepub.com', 'https://us.sagepub.com/en-us/nam/journal-author-gateway', 'https://us.sagepub.com/en-us/nam/publishing-policies', 'Multidisciplinary', 'Sage reference style varies by journal.', 'Medium', 'Publisher-level starter metadata only; journal author gateway pages should be checked.'),
    ('0f9a57af-6d65-4f71-a6c5-ef5d58a4e009'::uuid, '1f9a57af-6d65-4f71-a6c5-ef5d58a4e009'::uuid, 'Frontiers', 'https://www.frontiersin.org', 'https://www.frontiersin.org/guidelines/author-guidelines', 'https://www.frontiersin.org/guidelines/policies-and-publication-ethics', 'Multidisciplinary', 'Frontiers article guidelines and reference requirements should be checked for the target journal.', 'Medium', 'Publisher-level starter metadata only; verify the article type and specialty section.'),
    ('0f9a57af-6d65-4f71-a6c5-ef5d58a4e010'::uuid, '1f9a57af-6d65-4f71-a6c5-ef5d58a4e010'::uuid, 'PLOS', 'https://plos.org', 'https://journals.plos.org/plosone/s/submission-guidelines', 'https://journals.plos.org/plosone/s/ai-tools-and-technologies', 'Multidisciplinary open science', 'PLOS journal requirements vary by title; confirm the target journal submission guidelines.', 'Medium', 'PLOS ONE URLs are used as starter examples; verify the selected PLOS journal.'),
    ('0f9a57af-6d65-4f71-a6c5-ef5d58a4e011'::uuid, '1f9a57af-6d65-4f71-a6c5-ef5d58a4e011'::uuid, 'Nature Portfolio', 'https://www.nature.com', 'https://www.nature.com/nature-portfolio/for-authors', 'https://www.nature.com/nature-portfolio/editorial-policies/ai', 'Multidisciplinary research', 'Nature Portfolio reference and reporting requirements vary by journal and article type.', 'Medium', 'Publisher-level starter metadata only; individual Nature Portfolio journals remain authoritative.')
),
upsert_publishers as (
  insert into public.publishers(id, name, website_url, notes, verification_status, confidence_level, last_verified_date)
  select id, name, website_url, notes, 'Needs Author Confirmation', confidence_level, '2026-05-10'::date
  from publisher_seed
  on conflict (name) do update set website_url = excluded.website_url, notes = excluded.notes, verification_status = excluded.verification_status, confidence_level = excluded.confidence_level, last_verified_date = excluded.last_verified_date
  returning id, name
),
upsert_journals as (
  insert into public.journals(id, publisher_id, journal_name, discipline, category, author_guidelines_url, ai_policy_url, reference_style_note, last_verified_date, verification_status, confidence_level, needs_author_confirmation)
  select ps.journal_id, ps.id, ps.name || ' publisher-level journal requirements', ps.discipline, 'Publisher-level starter profile', ps.author_guidelines_url, ps.ai_policy_url, ps.reference_style_note, '2026-05-10'::date, 'Needs Author Confirmation', ps.confidence_level, true
  from publisher_seed ps
  on conflict (publisher_id, journal_name) do update set author_guidelines_url = excluded.author_guidelines_url, ai_policy_url = excluded.ai_policy_url, reference_style_note = excluded.reference_style_note, last_verified_date = excluded.last_verified_date, verification_status = excluded.verification_status, confidence_level = excluded.confidence_level, needs_author_confirmation = true
  returning id, journal_name, author_guidelines_url, ai_policy_url, confidence_level
)
insert into public.journal_ai_policies(journal_id, policy_url, policy_summary, disclosure_required, last_checked_date, verification_status, confidence_level)
select id, ai_policy_url, 'Publisher-level AI policy source captured for author review. Needs author confirmation before submission.', 'Recommended', '2026-05-10'::date, 'Needs Author Confirmation', confidence_level
from upsert_journals
on conflict (journal_id) do update set policy_url = excluded.policy_url, policy_summary = excluded.policy_summary, disclosure_required = excluded.disclosure_required, last_checked_date = excluded.last_checked_date, verification_status = excluded.verification_status, confidence_level = excluded.confidence_level;

insert into public.journal_article_types(journal_id, article_type, notes, source_url, last_checked_date, verification_status)
select j.id, article_type, 'Common publisher-level article type family. Verify availability and naming in the selected journal guide.', j.author_guidelines_url, '2026-05-10'::date, 'Needs Author Confirmation'
from public.journals j
cross join (values ('Research article'), ('Review article'), ('Short communication / brief report')) as types(article_type)
where j.category = 'Publisher-level starter profile'
on conflict (journal_id, article_type) do update set notes = excluded.notes, source_url = excluded.source_url, last_checked_date = excluded.last_checked_date, verification_status = excluded.verification_status;

insert into public.journal_requirements(journal_id, requirement_key, requirement_name, applicability, details, source_url, last_checked_date, verification_status, confidence_level)
select j.id, req.requirement_key, req.requirement_name, req.applicability, req.details, case when req.requirement_key = 'ai-use-disclosure' then j.ai_policy_url else j.author_guidelines_url end, '2026-05-10'::date, 'Needs Author Confirmation', j.confidence_level
from public.journals j
cross join (values
  ('abstract', 'Abstract requirements', 'Varies by Journal', 'Abstract structure, headings, and word limits vary by journal and article type.'),
  ('highlights', 'Highlights', 'Varies by Journal', 'Highlights may be required, optional, or unavailable depending on the journal.'),
  ('graphical-abstract', 'Graphical abstract', 'Varies by Journal', 'Graphical abstract requirements vary by journal and article type.'),
  ('competing-interests', 'Declaration of competing interests', 'Recommended', 'Competing-interest or conflict-of-interest declarations are commonly handled by publisher or journal policy.'),
  ('funding', 'Funding statement', 'Recommended', 'Funding statements commonly need author verification, funder names, and grant details when applicable.'),
  ('data-availability', 'Data availability statement', 'Recommended', 'Data availability expectations vary by journal, discipline, and article type.'),
  ('ai-use-disclosure', 'AI-use disclosure statement', 'Recommended', 'AI-use disclosure must follow the publisher and selected journal current AI policy.'),
  ('references', 'References section', 'Required', 'Reference formatting and metadata requirements vary by journal.'),
  ('figure-table-captions', 'Figure and table captions', 'Recommended', 'Artwork, caption, permission, and file-format requirements vary by journal.'),
  ('ethics', 'Ethics statement', 'Varies by Journal', 'Ethics approval, consent, and reporting requirements depend on field, study design, and journal policy.'),
  ('supplementary-material', 'Supplementary material', 'Varies by Journal', 'Supplementary material rules and file requirements vary by journal.')
) as req(requirement_key, requirement_name, applicability, details)
where j.category = 'Publisher-level starter profile'
on conflict (journal_id, requirement_key) do update set requirement_name = excluded.requirement_name, applicability = excluded.applicability, details = excluded.details, source_url = excluded.source_url, last_checked_date = excluded.last_checked_date, verification_status = excluded.verification_status, confidence_level = excluded.confidence_level;

insert into public.journal_author_guideline_sources(journal_id, source_type, title, url, last_checked_date, verification_status, notes)
select j.id, source.source_type, j.journal_name || ' ' || source.source_type, case when source.source_type = 'AI Policy' then j.ai_policy_url else j.author_guidelines_url end, '2026-05-10'::date, 'Needs Author Confirmation', 'Needs author confirmation before submission. Verify the current journal-specific guide and policy pages.'
from public.journals j
cross join (values ('Author Guidelines'), ('AI Policy')) as source(source_type)
where j.category = 'Publisher-level starter profile'
on conflict (journal_id, source_type, url) do update set title = excluded.title, last_checked_date = excluded.last_checked_date, verification_status = excluded.verification_status, notes = excluded.notes;

insert into public.journal_verification_logs(journal_id, checked_at, checked_by, status, source_url, notes)
select j.id, '2026-05-10'::date, 'ScholaSeal starter seed', 'Needs Author Confirmation', j.author_guidelines_url, 'Starter publisher-level metadata loaded. Author must verify journal-specific rules before submission.'
from public.journals j
where j.category = 'Publisher-level starter profile'
  and not exists (
    select 1 from public.journal_verification_logs existing
    where existing.journal_id = j.id and existing.checked_at = '2026-05-10'::date and existing.checked_by = 'ScholaSeal starter seed'
  );

comment on table public.publishers is 'Publisher metadata for Journal Finder. Starter records require author confirmation.';
comment on table public.journals is 'Journal or publisher-level journal requirement records. Do not treat as current without source verification.';
comment on table public.journal_requirements is 'Journal requirement signals with source URL, last checked date, verification status, and author-confirmation requirement.';
comment on table public.journal_ai_policies is 'AI-use policy metadata for journal compliance. Requires author confirmation against current policy pages.';

-- Phase 10 Integrity Agent upgrade.
-- Stores deterministic MVP integrity score metadata and categorized issue JSON.
-- This does not call drafting LLMs or invent citations, sources, journal rules, or research content.

alter table public.integrity_reviews
  add column if not exists integrity_score integer,
  add column if not exists score_explanation text,
  add column if not exists severity_summary jsonb not null default '{}',
  add column if not exists category_summary jsonb not null default '{}';

create index if not exists integrity_reviews_score_idx
  on public.integrity_reviews(integrity_score);

comment on table public.integrity_reviews is 'Deterministic MVP integrity reviews. Scores are not peer-review predictions or publication guarantees.';
comment on column public.integrity_reviews.integrity_score is 'Deterministic MVP score from 0 to 100 based on rule penalties.';
comment on column public.integrity_reviews.issues is 'Integrity issue JSON with severity, category, explanation, and recommended fix.';

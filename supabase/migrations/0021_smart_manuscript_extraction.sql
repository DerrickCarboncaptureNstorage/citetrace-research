-- Phase 26 smart manuscript extraction metadata.
-- Stores deterministic extraction run details only. No manuscript text, claims, citations, or journal rules are generated.

alter table public.manuscript_uploads
  add column if not exists detected_sections jsonb not null default '[]'::jsonb,
  add column if not exists confidence_summary jsonb not null default '{}'::jsonb,
  add column if not exists citation_metadata jsonb not null default '{}'::jsonb,
  add column if not exists expected_missing_sections jsonb not null default '[]'::jsonb,
  add column if not exists extraction_mode text not null default 'deterministic_smart';

alter table public.raw_reference_blocks
  add column if not exists citation_patterns jsonb not null default '[]'::jsonb;

comment on column public.manuscript_uploads.detected_sections is 'Detected manuscript section metadata, including original heading, normalized section type, confidence, order, and author-review status.';
comment on column public.manuscript_uploads.confidence_summary is 'High/Medium/Low deterministic confidence counts for smart manuscript extraction.';
comment on column public.manuscript_uploads.citation_metadata is 'In-text citation pattern metadata only. Citations require verification and are not converted into sources automatically.';
comment on column public.manuscript_uploads.expected_missing_sections is 'Expected section flags based on article type or field. Missing sections are not generated.';
comment on column public.manuscript_uploads.extraction_mode is 'Extraction provider mode. MVP default is deterministic_smart.';
comment on column public.raw_reference_blocks.citation_patterns is 'Detected raw reference-list pattern families for future DOI lookup preparation.';

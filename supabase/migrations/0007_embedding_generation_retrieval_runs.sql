-- Phase 7 embedding generation and retrieval query foundation.
-- This normalizes chunk embedding lifecycle states and documents retrieval run storage.
-- It does not generate manuscript claims, citations, or drafting text.

alter table public.document_chunks
  alter column embedding_status set default 'Not started';

update public.document_chunks
set embedding_status = 'Not started'
where embedding_status = 'Not embedded';

create index if not exists rag_runs_run_type_idx
  on public.rag_runs(run_type);

comment on column public.document_chunks.embedding_status is 'Embedding lifecycle: Not started, Pending, Embedded, Failed, or Needs Review.';
comment on table public.rag_runs is 'Ingestion, embedding, retrieval, and context packet run records. Retrieval results are not manuscript claims.';

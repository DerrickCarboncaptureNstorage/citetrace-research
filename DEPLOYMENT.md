# ScholaSeal Deployment Guide

ScholaSeal is a Next.js SaaS application designed for Vercel deployment with Supabase Auth, Postgres, Storage, RLS policies, and optional OpenAI-compatible embedding/drafting providers.

This guide covers production readiness only. It does not change product behavior, add research logic, call LLMs, or generate research content.

## Deployment Summary

- Recommended host: Vercel
- Framework preset: Next.js
- Install command: `npm install`
- Build command: `npm run build`
- Output directory: Vercel default for Next.js (`.next`)
- Required production services: Supabase project with migrations applied
- Optional provider: OpenAI-compatible API for embeddings and provider-backed drafting

ScholaSeal works in two modes:

- Demo mode: if `NEXT_PUBLIC_SUPABASE_URL` or `NEXT_PUBLIC_SUPABASE_ANON_KEY` is missing, the app remains usable with safe mock/demo data and visible fallback notices.
- Production mode: if Supabase env vars are configured, dashboard and project workspace routes use Supabase Auth and user-scoped persistence.

## Vercel Setup

1. Import the GitHub repository into Vercel.
2. Select the Next.js framework preset.
3. Keep the default build settings unless Vercel does not auto-detect them:
   - Install Command: `npm install`
   - Build Command: `npm run build`
   - Output Directory: leave blank/default
4. Add environment variables under Vercel Project Settings for Production and Preview as appropriate.
5. Deploy a preview branch first, then production after Supabase configuration is verified.

Vercel automatically supports Next.js projects and can manage separate environment variables for Development, Preview, and Production.

## Environment Variables

Required for production persistence/auth:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

Optional:

```bash
SUPABASE_SERVICE_ROLE_KEY=
NEXT_PUBLIC_SITE_URL=
NEXT_PUBLIC_VERCEL_URL=
OPENAI_API_KEY=
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_EMBEDDING_MODEL=text-embedding-3-small
OPENAI_DRAFTING_MODEL=
```

Notes:

- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are browser-visible by design and required for Supabase client auth.
- `SUPABASE_SERVICE_ROLE_KEY` is not required by the current MVP runtime. If added later, keep it server-only and never expose it with a `NEXT_PUBLIC_` prefix.
- `OPENAI_API_KEY` is optional. Without it, embedding and drafting provider paths remain safely unavailable or demo/mock-backed where explicitly implemented.
- `OPENAI_DRAFTING_MODEL` must be set alongside `OPENAI_API_KEY` before provider-backed drafting can run. Demo mode does not fake manuscript text.
- `NEXT_PUBLIC_SITE_URL` is useful for documenting/auth redirect setup and future redirect helpers. Configure Supabase Auth Site URL directly in the Supabase Dashboard.

## Supabase Setup

Create a Supabase project for production and apply migrations in order.

### Required Extensions

Enable the `vector` extension before or during migration execution. The migrations include `create extension if not exists vector;`, but production operators should verify that pgvector is available in the Supabase project.

In the Supabase Dashboard:

1. Open Database.
2. Open Extensions.
3. Search for `vector`.
4. Enable the extension.

### Migration Order

Apply these migrations in order:

```text
supabase/migrations/0001_initial_schema.sql
supabase/migrations/0002_persistence_foundation.sql
supabase/migrations/0003_auth_and_audit_policies.sql
supabase/migrations/0004_source_library_rag_foundation.sql
supabase/migrations/0005_embeddings_pgvector_retrieval.sql
supabase/migrations/0006_source_ingestion_upload_chunking.sql
supabase/migrations/0007_embedding_generation_retrieval_runs.sql
supabase/migrations/0008_journal_compliance_reviews.sql
supabase/migrations/0009_integrity_agent_upgrade.sql
supabase/migrations/0010_evidence_passports.sql
supabase/migrations/0011_ai_use_disclosures.sql
supabase/migrations/0012_reviewer_risk_simulations.sql
supabase/migrations/0013_claim_risk_scores.sql
supabase/migrations/0014_methods_reproducibility_reviews.sql
supabase/migrations/0015_data_validation_reviews.sql
supabase/migrations/0016_contradiction_reviews.sql
supabase/migrations/0017_rejection_risk_maps.sql
supabase/migrations/0018_draft_agent_outputs.sql
supabase/migrations/0019_manuscript_intake.sql
supabase/migrations/0020_journal_database.sql
supabase/migrations/0021_smart_manuscript_extraction.sql
```

The schema is RLS-ready. User-owned tables include `user_id` and policies that scope access to `auth.uid()` where appropriate.

### Auth Configuration

In Supabase Dashboard, open Authentication > URL Configuration.

Set Site URL:

```text
https://your-production-domain.example
```

Add Redirect URLs:

```text
http://localhost:3000/**
https://your-production-domain.example/**
https://*-your-vercel-team-or-account-slug.vercel.app/**
```

Use exact production redirect URLs where possible. Wildcards are useful for Vercel preview deployments, but production should be pinned to the real production domain.

If email confirmation, password reset, magic link, or OAuth flows are enabled later, verify email templates and redirect behavior against these configured URLs before production launch.

### Storage Bucket

ScholaSeal uses one private Supabase Storage bucket:

```text
source-documents
```

Migration `0006_source_ingestion_upload_chunking.sql` creates the bucket if it does not exist and adds user-folder-scoped policies for upload/read/update/delete operations. Confirm in Supabase Dashboard that:

- bucket `source-documents` exists
- bucket is private (`public = false`)
- storage policies are present on `storage.objects`
- uploaded object paths follow the app convention: `{userId}/{projectId}/{sourceId}/{fileName}`

Supported MVP upload/registration types:

- PDF registration/upload boundary
- TXT
- CSV
- Markdown/notes
- Dataset-like source metadata

PDF text extraction is intentionally not configured yet; the app must not fake extracted PDF text.

## Production Mode Checklist

Before production launch:

- Vercel build passes with `npm run build`.
- Vercel env vars include `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- Supabase migrations are applied in order.
- Supabase Auth Site URL points to the production domain.
- Supabase Auth Redirect URLs include local development, production, and preview domains as needed.
- `source-documents` Storage bucket exists and remains private.
- `vector` extension is enabled.
- RLS policies are enabled and verified with a non-admin test user.
- Sign up, sign in, sign out, project creation, evidence saving, section saving, source upload/registration, and audit log reads are tested with a normal authenticated account.
- Manuscript Intake upload/paste flow is tested with TXT/Markdown and with DOCX/PDF not-configured handling.
- Smart Manuscript Extraction stores deterministic confidence summaries, citation metadata, raw reference patterns, and missing expected section flags without generating text.
- Journal Finder starter publisher records are available, and every journal rule is shown with source URL, last checked date, verification status, and author-confirmation-required language.
- Responsible AI and no-publication-guarantee notices remain visible.

## Demo Mode Checklist

Demo mode is expected when Supabase env vars are missing.

Confirm:

- Landing page loads.
- Dashboard loads safe demo data.
- Project workspace loads safe demo data.
- Source/evidence/manuscript edits remain local to the session where fallback is used.
- Visible notices communicate demo fallback behavior.
- Drafting Agent does not fake manuscript text without a configured provider.
- No citations, sources, journal rules, datasets, or research claims are invented.

## Security Notes

- Never commit `.env`, `.env.local`, or real secrets.
- Keep `SUPABASE_SERVICE_ROLE_KEY` server-only if ever used.
- Do not place secrets in client components.
- Use Supabase anon key with RLS policies for browser-accessible operations.
- Verify Storage policies before allowing production uploads.
- Treat all deterministic scores as guidance only, not peer-review prediction or publication guarantee.

## References

- Vercel Next.js deployment and build defaults: https://vercel.com/docs/frameworks/nextjs
- Vercel environment variables: https://vercel.com/docs/environment-variables
- Supabase Auth redirect URLs: https://supabase.com/docs/guides/auth/redirect-urls
- Supabase pgvector extension: https://supabase.com/docs/guides/database/extensions/pgvector
- Supabase Storage buckets: https://supabase.com/docs/guides/storage/buckets/creating-buckets

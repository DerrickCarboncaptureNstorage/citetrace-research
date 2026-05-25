# ScholaSeal

ScholaSeal is a standalone SaaS MVP for evidence-traceable, journal-specific research integrity and manuscript assurance workflows for researchers across all disciplines.

Positioning: **Research integrity, evidence traceability, and journal compliance for every discipline.**

This is not an academic cheating tool, AI detector bypass tool, or automated paper submission system. The product emphasizes author responsibility, citation traceability, source verification, disclosure, and journal compliance.

## Brand Architecture

- **ScholaSeal** is the main universal research integrity and manuscript assurance platform.
- **CiteTrace** is the internal evidence traceability engine.
- **Claim Audit** is the manuscript claim-checking workflow for unsupported claims, weak evidence, and missing source metadata.
- **JournalFit** is the journal compliance and fit checker.
- **Seal Report** is the exportable manuscript readiness report foundation.

ScholaSeal supports universal category-level workflows from the start. Specialist discipline packs can be expanded later without narrowing the platform to one field.

## Tech Stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- React Hook Form
- Zod validation
- Supabase client setup, SQL migrations, and RLS-ready schema
- Vitest for focused service tests
- Modular monolith structure designed for later service extraction
- Universal research category profiles for manuscript assurance workflows

## Local Setup

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

On Windows, if local Supabase calls fail with a Node TLS error such as `UNABLE_TO_VERIFY_LEAF_SIGNATURE`, run the Supabase-aware helper instead:

```powershell
npm run dev:supabase
```

The helper in `scripts/dev-supabase.ps1` reads `NEXT_PUBLIC_SUPABASE_URL`, creates a local certificate-chain bundle at `.cache/supabase-ca-chain.pem`, sets `NODE_EXTRA_CA_CERTS` for the Next.js process, and starts the app on `http://localhost:3000`. This keeps TLS verification enabled. Do not use `NODE_TLS_REJECT_UNAUTHORIZED=0`.

The helper is intended to be run from a normal Windows PowerShell terminal. In the Codex shell, long-running `next dev` sessions may appear to hang because the shell command runner captures the process and times out; that is a tooling/runtime behavior, not an application code path. Use a normal terminal for interactive development, or run the verification commands below for non-interactive checks.

Build and verification commands:

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

## Environment Variables

Copy `.env.example` to `.env.local` and fill in local Supabase values when ready.

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_VERCEL_URL=
OPENAI_API_KEY=
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_EMBEDDING_MODEL=text-embedding-3-small
OPENAI_DRAFTING_MODEL=
```

Do not commit real secrets. `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are required for production Supabase Auth and persistence. If either value is missing, ScholaSeal intentionally runs in safe demo fallback mode with visible notices. `OPENAI_API_KEY` and `OPENAI_DRAFTING_MODEL` are optional; without them, provider-backed drafting is not enabled and the app does not fake manuscript text.

## Universal Research Categories

The MVP includes structured starter profiles for:

- Health & Medical Sciences
- Engineering & Technology
- Environmental & Earth Sciences
- Energy & Climate Research
- Computer Science & AI
- Life Sciences
- Physical Sciences
- Social Sciences
- Business & Management
- Education
- Law, Policy & Governance
- Humanities

Each category stores generic guidance for article types, typical manuscript sections, evidence types, integrity risks, journal compliance concerns, reviewer-style checks, and author warnings. These are category-level workflow prompts only; they do not create scientific facts, journal rules, sources, citations, or manuscript claims.

## Pricing-Ready Structure

The codebase includes placeholder plan constants for future billing:

- Free
- Researcher Pro
- Team
- Institution

No Stripe or payment integration is implemented yet. Feature gate constants are prepared for future limits on project count, evidence rows, Claim Audits, Seal Report export, RAG runs, and team collaboration.

### Local Supabase TLS Troubleshooting

Some Windows Node runtimes do not automatically trust the same certificate chain that Windows PowerShell trusts. When that happens, direct Supabase checks from PowerShell can succeed while server-side Next.js or Supabase JavaScript client calls fail with `fetch failed` and `UNABLE_TO_VERIFY_LEAF_SIGNATURE`.

Use:

```powershell
npm run dev:supabase
```

The script does not store secrets, does not modify `.env.local`, and does not disable TLS verification. It only writes an ignored local CA bundle under `.cache/` and exposes that bundle to Node through `NODE_EXTRA_CA_CERTS`.

If Supabase still fails locally:

- confirm `.env.local` contains `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- confirm the Supabase project is active and migrations have been applied
- confirm the `source-documents` Storage bucket and policies exist for upload workflows
- delete `.cache/supabase-ca-chain.pem` and rerun `npm run dev:supabase` to refresh the certificate chain
- avoid using an outdated global Node install; the helper prefers the bundled Node runtime under `.tools` when present

## Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for the production deployment checklist.

Vercel settings:

```text
Framework preset: Next.js
Install command: npm install
Build command: npm run build
Output directory: default / blank
```

Production Supabase requirements:

- apply migrations in the documented order
- enable the `vector` extension for pgvector retrieval support
- configure Supabase Auth Site URL and Redirect URLs for local, preview, and production domains
- verify the private `source-documents` Storage bucket and policies
- verify RLS policies with a normal authenticated user

Demo mode remains safe when Supabase env vars are absent. Production mode requires Supabase env vars and an authenticated user for persisted project workspaces.

## Supabase Persistence

Phase 2 adds a typed Supabase persistence foundation for:

- manuscript projects
- evidence items
- manuscript sections
- audit log events

The app uses Supabase when environment variables and an authenticated user are available. If Supabase environment variables are not configured, the app remains usable with safe demo fallback data and visible notices. If Supabase is configured, dashboard and project workspace routes require sign in.

Apply migrations in order:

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

The schema is RLS-ready. User-owned tables include `user_id` fields and policies that scope access to `auth.uid()`.

## Supabase Auth

Phase 3 adds Supabase Auth support:

- sign up at `/auth/sign-up`
- sign in at `/auth/sign-in`
- sign out from the app header
- server-side session detection for dashboard and project workspace routes
- authenticated ownership for projects, evidence items, manuscript sections, and audit logs

RLS assumptions:

- `manuscript_projects.user_id = auth.uid()`
- `evidence_items.user_id = auth.uid()`
- `manuscript_sections.user_id = auth.uid()`
- `audit_logs.user_id = auth.uid()`
- `source_documents.user_id = auth.uid()`
- `document_chunks.user_id = auth.uid()`
- `rag_runs.user_id = auth.uid()`
- `evidence_passports.user_id = auth.uid()`
- `ai_use_disclosures.user_id = auth.uid()`
- `reviewer_risk_simulations.user_id = auth.uid()`
- `claim_risk_scores.user_id = auth.uid()`
- `methods_reproducibility_reviews.user_id = auth.uid()`
- `data_validation_reviews.user_id = auth.uid()`
- `contradiction_reviews.user_id = auth.uid()`
- `rejection_risk_maps.user_id = auth.uid()`
- `draft_agent_outputs.user_id = auth.uid()`
- project route handlers and server actions always use the authenticated user from the Supabase session

## Source Library And RAG Foundation

Phase 4 adds the source library and RAG data model foundation:

- Source Library tab in the project workspace
- manual source metadata capture for title, authors, year, DOI, URL, venue, source type, verification status, author verification, and notes
- placeholder upload UI for PDFs, CSVs, notes, and datasets
- Supabase persistence for source metadata when authenticated
- `source_documents`, `document_chunks`, and `rag_runs` schema
- typed ingestion service interfaces for text extraction, metadata extraction, and chunking
- typed retrieval service interfaces for embeddings, vector search, hybrid search, and context packet generation

RAG generation is not configured yet. The MVP does not call LLMs, generate claims, or invent citations. Generation-facing service implementations return explicit not-configured messages until real retrieval and drafting integrations are added.

## Embeddings And Retrieval Foundation

Phase 5 adds an embeddings and pgvector retrieval foundation:

- embedding provider interface
- OpenAI-compatible embedding adapter using environment variables only
- deterministic mock embedding provider for demo/development utilities
- document chunk embedding status fields
- pgvector similarity search RPC: `match_document_chunks`
- keyword fallback search RPC: `keyword_document_chunks`
- hybrid retrieval-ready result format
- source-grounded context packet structure
- RAG Pipeline workspace panel

This phase does not call drafting LLMs, generate manuscript claims, or invent citations. Context packets are retrieval inputs only and must be author-verified against original sources before any manuscript use.

## Source Ingestion And Chunking

Phase 6 adds a real ingestion foundation:

- source upload workflow for TXT, CSV, Markdown/notes, and PDF registration
- Supabase Storage upload to the private `source-documents` bucket when Supabase and authentication are available
- safe demo fallback that extracts/chunks locally for the current browser session when Supabase is not configured
- deterministic text extraction for plain text and Markdown/notes
- CSV row/header rendering as plain text without inferring scientific conclusions
- PDF extraction boundary: PDFs can be registered/uploaded, but text extraction returns a clear parser-not-configured message
- configurable chunk size and overlap
- persisted `document_chunks` with source id, chunk index, page number when available, section heading when detected, estimated token count, and embedding status
- source ingestion status tracking: Registered, Uploaded, Extracted, Chunked, Failed, and Needs Review
- chunk viewer inside the Source Library
- RAG Pipeline status derived from source and chunk progress

Phase 6 prepares chunks for Phase 7 embedding generation. It does not call drafting LLMs, generate manuscript claims, infer findings from uploaded data, or invent citations.

## Embedding Generation And Retrieval Queries

Phase 7 connects stored chunks to the embedding and retrieval foundation:

- batch embedding generation for one source document or all project chunks
- OpenAI-compatible embeddings when `OPENAI_API_KEY` is configured
- deterministic mock embeddings in demo/development mode when OpenAI is not configured
- per-chunk embedding lifecycle: Not started, Pending, Embedded, Failed, and Needs Review
- pgvector-ready embedding storage on `document_chunks.embedding`
- retrieval query UI in the RAG Pipeline panel
- vector, keyword, and hybrid retrieval modes
- retrieval results with source metadata, DOI/URL, evidence excerpt, score, method, and author-review notice
- visible source-grounded context packet generated from retrieval results
- audit log events and `rag_runs` records for embedding and retrieval attempts

Retrieval results are not manuscript claims. ScholaSeal does not generate manuscript text, source claims, citations, DOIs, papers, or research conclusions in this phase.

## Evidence Agent And Claim-To-Source Review

Phase 8 adds a deterministic Evidence Agent workflow:

- creates draft evidence proposals from retrieved chunks and source-grounded context packets
- rejects candidates with missing source metadata or missing evidence excerpts
- marks proposals as draft, unverified, and requiring author review by default
- marks evidence as Weak when excerpts are short, DOI/URL is missing, or retrieval confidence is low
- lets authors accept, edit, or reject proposed evidence items before they enter the Evidence Matrix
- records audit events for Evidence Agent runs, proposal creation, edits, acceptances, and rejections

Evidence Agent suggestions are not manuscript claims until reviewed and approved by the author. Phase 8 does not generate manuscript sections, unsupported claims, citations, DOIs, papers, sources, or research content.

## Journal Compliance Agent

Phase 9 adds a deterministic Journal Compliance Agent:

- evaluates manuscript projects against the selected starter journal profile
- checks recommended sections, abstract presence/structure, highlights, graphical abstract, declarations, funding, data availability, AI-use disclosure, references, figure/table captions, ethics, and supplementary material notes
- returns status values: Complete, Missing, Needs Review, and Not Applicable
- returns severity values: High, Medium, and Low
- provides recommended action for each finding
- saves and loads latest compliance review results through Supabase when authenticated
- supports demo fallback when Supabase is not configured
- records audit events for review runs, issue creation, issue resolution, and compliance review profile changes

The agent uses only the existing ScholaSeal starter journal profiles. It does not invent journal rules, citations, DOIs, papers, sources, or research content.

## Integrity Agent Upgrade

Phase 10 upgrades the Integrity Agent into a stronger deterministic review system:

- checks evidence strength, missing DOI/URL fields, author-review status, unsupported claims, manuscript completeness, required declarations, unresolved journal compliance issues, retrieval review status, and auditability gaps
- categorizes issues as Evidence, Citation, Journal Compliance, Responsible AI, Manuscript Completeness, Auditability, or Author Review
- uses severity levels: Critical, High, Medium, and Low
- produces a deterministic 0-100 MVP integrity score with an explanation of rule penalties
- saves and loads latest integrity review results through Supabase when authenticated
- keeps demo fallback when Supabase is not configured
- improves the Integrity Review panel with score cards, severity summaries, filters, recommended actions, author-review warnings, and a clear not-publication-guarantee notice

The integrity score is not a peer-review prediction, journal acceptance estimate, or publication guarantee.

## Evidence Passport

Phase 11 adds an Evidence Passport for each manuscript project:

- generates a structured evidence audit report from project details, journal profile, research field profile, source library, evidence matrix, retrieval context packets, Evidence Agent proposal status, journal compliance results, integrity review results, and audit log events
- shows every evidence row with claim, source metadata, DOI/URL, excerpt, evidence strength, claim type, retrieval source, author verification status, review status, and notes
- supports export-ready views for supervisor review, co-author review, journal preparation, and research integrity audit
- computes deterministic MVP indicators for citation coverage, author verification coverage, unsupported-claim safety, journal compliance completeness, and source traceability completeness
- saves and loads latest passport records through Supabase when authenticated, with safe demo fallback when Supabase is not configured
- records an audit log event when a passport is generated

Evidence Passport scores are deterministic traceability indicators only. They are not peer-review predictions, acceptance estimates, publication guarantees, or substitutes for author/source/journal verification.

## AI-Use Disclosure Engine

Phase 12 adds a structured AI-use disclosure workflow:

- AI Disclosure workspace tab with a questionnaire for literature search, source summarisation, evidence extraction, manuscript drafting, language editing, data analysis, figures/tables, human review, and author verification
- draft disclosure statement generated only from user-selected answers
- disclosure status values: Not Started, Drafted, Needs Review, and Approved
- Responsible AI warnings that require author review, current journal-policy review, and author responsibility
- Supabase persistence through `ai_use_disclosures` when authenticated, with safe demo fallback when Supabase is not configured
- audit events for questionnaire completion, draft generation, approval, and updates
- linkage into the Journal Compliance Agent and Evidence Passport summary

The engine does not infer journal-specific legal requirements, generate manuscript sections, invent citations, or create research claims.

## Research Integrity Export Pack

Phase 13 adds a project-level Research Integrity Export Pack:

- Export Pack workspace tab with preview, browser print/save-as-PDF, and copy-summary actions
- export-ready HTML/print view combining project summary, journal profile, research field profile, source library summary, evidence matrix, Evidence Passport, AI-use disclosure, journal compliance review, integrity review, audit log summary, unresolved risks, and recommended actions
- clear label: "Research integrity support document, not a guarantee of publication or peer-review acceptance."
- deterministic risk generation from existing project data only
- audit events when the export pack is previewed, generated for browser print, or copied

The export pack does not generate manuscript claims, invent citations, infer journal rules, or create research content. Browser print is used for PDF output; complex DOCX/PDF generation is intentionally deferred.

## Reviewer Risk Simulation

Phase 14 adds deterministic reviewer-risk guidance:

- Reviewer Risk workspace tab with summary cards, category/severity filters, reviewer-readiness score, and recommended action list
- rule-based observations across novelty, evidence support, citation coverage, methods/reproducibility, journal fit, ethics/compliance, AI disclosure, data availability, overclaiming, discussion/limitations, and Reviewer 2 challenge risk
- each risk includes severity, explanation, evidence basis from existing project data, recommended author action, and related section/evidence id where available
- Supabase persistence through `reviewer_risk_simulations` when authenticated, with safe demo fallback when Supabase is not configured
- audit event when reviewer-risk simulation is generated

Reviewer-risk results are deterministic MVP guidance only. They are not invented reviewer comments, peer-review predictions, journal acceptance estimates, or publication guarantees.

## Claim Risk Score

Phase 15 adds deterministic claim-level risk scoring across the Evidence Matrix and Evidence Passport:

- scores each evidence row from 0-100 using existing project data only
- risk levels: Low, Medium, High, and Critical
- risk categories include unsupported claim, weak evidence, missing citation, missing DOI/URL, unverified by author, overclaiming risk, inference risk, source traceability gap, journal compliance dependency, and Responsible AI review gap
- Evidence Matrix badges, filters, sorting, explanations, evidence basis, and recommended author actions
- Evidence Passport claim risk summary with level counts, average score, and highest-risk claims
- Supabase persistence through `claim_risk_scores` when authenticated, with safe demo fallback when Supabase is not configured
- audit event when claim risk scoring is generated or refreshed

Claim Risk Score is deterministic guidance, not peer-review prediction. It does not generate manuscript claims, invent citations, evaluate scientific truth, or replace author verification.

## Methods Reproducibility Checker

Phase 16 adds deterministic methods reproducibility guidance:

- Reproducibility workspace tab with score summary, missing-details checklist, field-profile-specific checks, filters, issue cards, and recommended author actions
- checks methods presence, study design, data sources, sample/dataset size, software/tools, parameters/settings, models/assumptions, experimental protocol, statistical methods, code/data availability, limitations, and ethics/approval signals where applicable
- uses existing manuscript sections, source library, evidence matrix, research field profiles, journal profile, Evidence Passport, integrity review, and audit events only
- Supabase persistence through `methods_reproducibility_reviews` when authenticated, with safe demo fallback when Supabase is not configured
- audit event when reproducibility review is generated or refreshed

The reproducibility score is deterministic guidance only. It is not a peer-review prediction, publication guarantee, or substitute for expert methods/statistical review.

## Data-To-Claim Validator

Phase 17 adds deterministic data-to-claim validation:

- Data Validator workspace tab with validation score, severity grouped issue cards, claim-to-data traceability table, filters, and recommended author actions
- checks whether claims have linked evidence, source excerpts, dataset-like sources, author verification, and data availability support
- flags strong or measurable claim language without linked data support, unlinked CSV/dataset sources, and result/discussion statements without evidence matrix support
- validation statuses: Supported, Needs Review, Unsupported, Not Assessable, and Contradiction Risk
- Supabase persistence through `data_validation_reviews` when authenticated, with safe demo fallback when Supabase is not configured
- audit event when data validation is generated or refreshed

The Data-to-Claim Validator does not perform advanced statistical inference, generate scientific conclusions, invent datasets, or replace statistical review, expert judgement, or peer review.

## Contradictory Evidence Finder

Phase 18 adds deterministic contradiction-risk guidance:

- Contradictions workspace tab with contradiction-risk score, severity/status summaries, filters, issue cards, a claims-needing-balance table, and recommended author actions
- checks weak or unsupported evidence, strong wording without strong evidence, inference claims with limited source diversity, single-source support, missing DOI/URL or source metadata, cautionary evidence excerpt language, unlinked sources, strong conclusion/discussion wording, and missing limitations language where evidence risk is high
- contradiction statuses: No Issue Detected, Needs Balance, Potential Contradiction, Weak Support, and Not Assessable
- uses existing evidence matrix rows, source library records, document chunks/context packets, evidence proposals, claim risk scores, data validation results, and manuscript sections only
- Supabase persistence through `contradiction_reviews` when authenticated, with safe demo fallback when Supabase is not configured
- audit event when contradiction review is generated or refreshed

The Contradictory Evidence Finder provides deterministic contradiction-risk guidance only. It does not perform semantic contradiction detection, invent opposing evidence, generate new claims, or replace expert literature review or peer review.

## Journal Rejection Risk Map

Phase 19 adds deterministic pre-submission rejection-risk mapping:

- Rejection Risk workspace tab with a risk score, score explanation, severity/status summaries, category/status/severity filters, issue cards grouped by category, module labels, and recommended author actions
- checks journal scope signals, weak novelty framing, missing required sections and declarations, weak/unsupported evidence, claim-risk concentration, source traceability, reproducibility gaps, data-to-claim validation gaps, contradiction-risk findings, reviewer-risk findings, Evidence Passport completeness, Export Pack readiness, and audit trail presence
- risk categories include journal scope mismatch, weak novelty statement, missing AI-use disclosure, weak reproducibility, contradictory evidence not addressed, incomplete Evidence Passport, and incomplete Export Pack
- statuses: Open, Needs Review, Resolved, and Not Applicable
- Supabase persistence through `rejection_risk_maps` when authenticated, with safe demo fallback when Supabase is not configured
- audit event when the rejection risk map is generated or refreshed

The Rejection Risk score is deterministic pre-submission guidance only. ScholaSeal does not predict acceptance, guarantee publication, invent journal rules, create reviewer comments, or generate manuscript content.

## Evidence-Grounded Manuscript Drafting Agent

Phase 20 adds a guarded Drafting Agent workflow:

- Drafting Agent workspace tab with section selector, evidence readiness checklist, author notes, draft preview, warnings panel, and accept/edit/reject controls
- allowed sections: title suggestions, abstract, introduction, literature review/background, methods, results, discussion, conclusion, and limitations
- refuses to draft when no approved evidence exists, or when section-specific prerequisites are missing
- excludes unsupported and unverified evidence, warns on weak evidence, missing DOI/URL locators, high/critical claim risk, data-validation gaps, and contradiction-risk findings
- all draft outputs are labelled: "Draft text — author review required."
- provider-backed draft outputs are saved as Needs Review, never Approved
- AI-use disclosure remains handled by the AI-Use Disclosure Engine, not the Drafting Agent
- Supabase persistence through `draft_agent_outputs` when authenticated, with safe demo fallback when Supabase is not configured
- audit events for draft generated, accepted, edited, and rejected

When no LLM drafting provider is configured, the Drafting Agent does not fake manuscript text. It returns a safe readiness/refusal output listing missing requirements and approved evidence available for future provider-backed drafting. ScholaSeal does not claim draft output is submission-ready.

## Enterprise UI/UX Design System

Phase 22 upgrades the ScholaSeal interface into a more scalable enterprise SaaS workspace:

- grouped project workspace navigation for Project, Sources & Retrieval, Evidence & Claims, Compliance & Review, and Export & Assurance workflows
- project-level readiness header for evidence coverage, claim risk, compliance status, reproducibility status, and export readiness
- right-side readiness summary for sources, evidence rows, integrity issues, checklist gaps, AI disclosure, section approval, claim-risk mix, and Evidence Passport status
- reusable UI primitives for brand mark, workspace visual placeholders, page headers, section cards, metric cards, score cards, action toolbars, notices, empty states, and risk issue cards
- dashboard hierarchy improvements with project status metrics, clearer call to action, and stronger demo/Supabase state messaging
- landing page sections for evidence traceability, journal compliance, Responsible AI, Evidence Passport/Export Pack readiness, all-discipline field profiles, and ScholaSeal differentiation

This phase is UI/UX-only. It does not add research logic, call LLMs, generate manuscript text, or invent citations, sources, journal rules, datasets, or research content.

## Research Field Profiles

ScholaSeal is designed for researchers across disciplines, including STEM, medicine, social sciences, humanities, business, engineering, environmental research, computer science, and earth sciences. CCUS, geoscience, and energy-transition projects remain useful examples, but the product is not limited to those domains.

The MVP includes starter field profiles for:

- Generic Academic Research
- STEM / Engineering
- Medical / Health Sciences
- Social Sciences
- Environmental Science
- Business / Management
- Computer Science / AI
- Humanities
- Geoscience / Earth Sciences

Each profile defines expected evidence types, common manuscript risks, reproducibility checks, ethics/compliance considerations, recommended manuscript structure notes, and field-specific integrity checks. These profiles are structured data only in the MVP; they do not add complex field-specific AI logic or generate research content.

## Project Structure

```text
src/app                     Next.js routes
src/components              Reusable layout, brand, and UI components
src/components/ui           Design-system primitives for cards, badges, notices, metrics, and enterprise shell elements
src/lib                     Shared utilities and Supabase clients
src/modules/agents          Future multi-agent skeleton
src/modules/core            Shared product/domain types
src/modules/integrity       Deterministic MVP integrity checker
src/modules/journals        Journal profile data and checklist builder
src/modules/fields          Research field profile data
src/modules/disclosure      AI-use disclosure questionnaire and statement generation
src/modules/export-pack     Research Integrity Export Pack generation logic
src/modules/claim-risk      Deterministic claim-level risk scoring
src/modules/data-validator  Deterministic data-to-claim validation
src/modules/contradictions  Deterministic contradiction-risk guidance
src/modules/rejection-risk  Deterministic pre-submission rejection-risk map
src/modules/drafting        Evidence-grounded Drafting Agent readiness and provider boundary
src/modules/reproducibility Deterministic methods reproducibility checks
src/modules/passport        Evidence Passport generation logic
src/modules/reviewer-risk   Deterministic reviewer-risk rule evaluation
src/modules/persistence     Typed Supabase repositories, mappers, and server actions
src/modules/projects        Mock fallback project data and form schemas
src/modules/rag             Typed ingestion and retrieval interfaces
supabase/migrations         Database migration files
```

This is a modular monolith first. Ingestion, retrieval, agents, evaluation, and monitoring are kept as internal module boundaries so they can later become services without overbuilding distributed infrastructure in the MVP.

## MVP Features

- Enterprise-grade landing page with research integrity language
- Dashboard with Supabase-backed project loading and demo fallback
- Validated new project form with required Research Category selection and authenticated Supabase persistence
- Journal profile templates for Elsevier-style, Springer Nature-style, and generic academic journals
- Project workspace with grouped enterprise navigation across Overview, Manuscript Sections, Source Library, RAG Pipeline, Evidence Agent, Drafting Agent, AI Disclosure, Journal Compliance, Journal Checklist, Evidence Matrix, Claim Audit, Data Validator, Contradictions, Reproducibility, Integrity Review, Reviewer Risk, Rejection Risk, Evidence Passport, Export Pack, Seal Report, and Audit Log
- Editable evidence matrix with authenticated Supabase save action and local fallback when env vars are absent
- Editable section-based manuscript editor with authenticated Supabase save action and local fallback when env vars are absent
- Source Library tab with manual source metadata, real text/CSV/Markdown ingestion, PDF registration boundary, and chunk viewer
- RAG Pipeline tab with ingestion, chunking, embedding, retrieval, and last-run status
- Batch embedding and retrieval query workflow with visible source-grounded context packets
- Evidence Agent review workflow that converts retrieved excerpts into draft, unverified evidence proposals
- Drafting Agent workflow that checks evidence readiness and only produces provider-backed, author-review draft text from approved evidence
- Smart Manuscript Intake workflow that uploads or pastes existing manuscript text, preserves original structure, classifies article-type-aware sections, stores raw reference blocks/citation metadata for future DOI lookup, and saves accepted sections as Needs Review
- Journal Finder with publisher-level starter metadata, source URLs, verification status, Crossref/OpenAlex/DOAJ lookup interfaces, and author-confirmation-required journal compliance mapping
- Journal Compliance Agent workflow with deterministic profile-based findings and Supabase persistence
- AI-Use Disclosure Engine with structured questionnaire, draft statement generation, approval status, compliance linkage, and Supabase persistence
- Integrity Agent review with deterministic score, categorized findings, filters, and Supabase persistence
- Evidence Passport panel with claim-to-source traceability, deterministic audit indicators, review-audience views, and Supabase persistence
- Research Integrity Export Pack with print-ready HTML, browser print/save-as-PDF support, clipboard summary, and deterministic unresolved risk summary
- Reviewer Risk Simulation with deterministic reviewer-readiness score, filters, risk observations, and Supabase persistence
- Claim Risk Score with deterministic evidence-row risk badges, filters, explanations, Evidence Passport summary, and Supabase persistence
- Methods Reproducibility Checker with deterministic methods/detail checks and Supabase persistence
- Data-to-Claim Validator with deterministic claim/data traceability checks and Supabase persistence
- Contradictory Evidence Finder with deterministic weak-support, overclaiming, cautionary-language, source-diversity, and limitations-balance checks
- Journal Rejection Risk Map with deterministic pre-submission risk scoring, module labels, and recommended author actions
- Universal research category profiles for field-aware evidence and manuscript review setup
- Manuscript Risk Score, Claim Audit workflow, and Seal Report foundation for business-critical manuscript assurance
- Deterministic integrity review that flags unsupported evidence, missing identifiers, weak evidence, empty sections, missing required statements, missing checklist items, and unapproved sections
- Multi-agent TypeScript skeleton for LiteratureAgent, EvidenceAgent, DraftingAgent, IntegrityAgent, and JournalComplianceAgent

## Current MVP Limitations

- Full organization/team membership is not implemented yet.
- Email confirmation behavior depends on the Supabase Auth project settings.
- PDF text extraction is not configured yet; uploaded PDFs are registered and clearly marked for review.
- DOI lookup, drafting LLM, citation verification, and export pipeline are not implemented yet.
- Drafting LLMs are not enabled; retrieval results and context packets remain author-reviewed inputs only.
- Evidence Agent proposals are deterministic, excerpt-derived drafts and still require author verification before use.
- Journal compliance findings are based on starter profiles and must be verified against current journal author instructions.
- Drafting Agent demo mode does not generate manuscript text; provider-backed drafting requires configured LLM environment variables and author review.
- AI-use disclosure drafts are generated only from questionnaire answers and must be checked against the target journal's current AI policy.
- Integrity scores are deterministic rule outputs only and must not be treated as publication-readiness guarantees.
- Evidence Passport scores are deterministic audit indicators only and must not be treated as peer-review or acceptance predictions.
- Export Packs are research integrity support documents only and must not be treated as publication or peer-review guarantees.
- Reviewer-risk scores are deterministic guidance only and must not be treated as reviewer comments, peer-review predictions, or acceptance guarantees.
- Claim Risk Scores are deterministic guidance only and must not be treated as scientific validity checks, peer-review predictions, or acceptance guarantees.
- Methods reproducibility, data-to-claim validation, contradiction-risk, and rejection-risk scores are deterministic guidance only and must not be treated as statistical review, semantic contradiction detection, expert judgement, peer-review predictions, acceptance predictions, or publication guarantees.
- Research field profiles are starter guidance only; they do not replace discipline-specific methods, ethics, reporting standards, or expert review.
- Agent classes intentionally return: `Not implemented in MVP. Requires RAG/LLM integration.`
- Journal profiles are starter templates and must be verified against each journal's current author instructions.
- The integrity review is deterministic and should not be treated as a full AI review.

## Research Integrity Notes

- Author verification required.
- AI-assisted draft support, not authorship replacement.
- Every claim should be checked against its source.
- Do not submit without human review and journal-specific disclosure.
- ScholaSeal does not guarantee publication or peer-review acceptance.

## Future Roadmap

- Supabase Auth and protected user workspaces
- PDF ingestion
- DOI lookup
- Crossref, OpenAlex, DOAJ, and Semantic Scholar integration
- Embeddings
- RAG pipeline
- Source passage extraction
- LLM drafting with citation constraints
- Citation verification
- Semantic contradiction and opposing-evidence review with author verification
- Zotero and Mendeley integration
- Export to DOCX, PDF, and LaTeX
- Journal template expansion
- Reviewer response generator
- Evaluation harness for retrieval and citation grounding
- Monitoring for ingestion, retrieval, agent, and compliance workflows

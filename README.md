# CiteTrace Research

CiteTrace Research is a standalone SaaS MVP for evidence-traceable, journal-specific manuscript drafting workflows in CCUS, geoscience, environmental science, and energy-transition research.

Positioning: **Journal-ready manuscripts backed by traceable evidence.**

This is not an academic cheating tool, AI detector bypass tool, or automated paper submission system. The product emphasizes author responsibility, citation traceability, source verification, disclosure, and journal compliance.

## Tech Stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- React Hook Form
- Zod validation
- Supabase client setup, SQL migrations, and RLS-ready schema
- Vitest for focused service tests
- Modular monolith structure designed for later service extraction

## Local Setup

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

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
```

Do not commit real secrets.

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
- project route handlers and server actions always use the authenticated user from the Supabase session

## Project Structure

```text
src/app                     Next.js routes
src/components              Reusable layout and UI components
src/lib                     Shared utilities and Supabase clients
src/modules/agents          Future multi-agent skeleton
src/modules/core            Shared product/domain types
src/modules/integrity       Deterministic MVP integrity checker
src/modules/journals        Journal profile data and checklist builder
src/modules/persistence     Typed Supabase repositories, mappers, and server actions
src/modules/projects        Mock fallback project data and form schemas
supabase/migrations         Database migration files
```

This is a modular monolith first. Ingestion, retrieval, agents, evaluation, and monitoring are kept as internal module boundaries so they can later become services without overbuilding distributed infrastructure in the MVP.

## MVP Features

- Enterprise-grade landing page with research integrity language
- Dashboard with Supabase-backed project loading and demo fallback
- Validated new project form with authenticated Supabase persistence
- Journal profile templates for Elsevier-style, Springer Nature-style, and generic academic journals
- Project workspace with Overview, Journal Checklist, Evidence Matrix, Manuscript Sections, Integrity Review, and Audit Log
- Editable evidence matrix with authenticated Supabase save action and local fallback when env vars are absent
- Editable section-based manuscript editor with authenticated Supabase save action and local fallback when env vars are absent
- Deterministic integrity review that flags unsupported evidence, missing identifiers, weak evidence, empty sections, missing required statements, missing checklist items, and unapproved sections
- Multi-agent TypeScript skeleton for LiteratureAgent, EvidenceAgent, DraftingAgent, IntegrityAgent, and JournalComplianceAgent

## Current MVP Limitations

- Full organization/team membership is not implemented yet.
- Email confirmation behavior depends on the Supabase Auth project settings.
- No PDF ingestion, DOI lookup, RAG, LLM drafting, citation verification, or export pipeline is implemented yet.
- Agent classes intentionally return: `Not implemented in MVP. Requires RAG/LLM integration.`
- Journal profiles are starter templates and must be verified against each journal's current author instructions.
- The integrity review is deterministic and should not be treated as a full AI review.

## Research Integrity Notes

- Author verification required.
- AI-assisted draft support, not authorship replacement.
- Every claim should be checked against its source.
- Do not submit without human review and journal-specific disclosure.
- CiteTrace does not guarantee publication or peer-review acceptance.

## Future Roadmap

- Supabase Auth and protected user workspaces
- PDF ingestion
- DOI lookup
- Crossref, OpenAlex, and Semantic Scholar integration
- Embeddings
- RAG pipeline
- Source passage extraction
- LLM drafting with citation constraints
- Citation verification
- Zotero and Mendeley integration
- Export to DOCX, PDF, and LaTeX
- Journal template expansion
- Reviewer response generator
- Evaluation harness for retrieval and citation grounding
- Monitoring for ingestion, retrieval, agent, and compliance workflows

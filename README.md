<<<<<<< HEAD
# citetrace-research
CiteTrace Research is an evidence-traceable, journal-specific research manuscript co-pilot for CCUS, geoscience, environmental science, and energy-transition researchers.  It helps authors turn verified literature, uploaded papers, research notes, datasets, and journal requirements into a structured, author-reviewed manuscript
=======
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
- Supabase client setup, SQL migration, and RLS-ready schema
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

## Supabase Setup

1. Create a Supabase project.
2. Apply `supabase/migrations/0001_initial_schema.sql`.
3. Configure auth providers.
4. Set environment variables in `.env.local`.
5. Replace MVP mock persistence with repository functions using `src/lib/supabase/client.ts`.

The schema includes:

- `manuscript_projects`
- `journal_profiles`
- `evidence_items`
- `manuscript_sections`
- `integrity_reviews`
- `audit_logs`

Tables include timestamps, status fields, useful JSONB fields, indexes, and RLS policies/comments for user-scoped access.

## Project Structure

```text
src/app                     Next.js routes
src/components              Reusable layout and UI components
src/lib                     Shared utilities and Supabase client setup
src/modules/agents          Future multi-agent skeleton
src/modules/core            Shared product/domain types
src/modules/integrity       Deterministic MVP integrity checker
src/modules/journals        Journal profile data and checklist builder
src/modules/projects        Mock project data and form schemas
supabase/migrations         Database migration files
```

This is a modular monolith first. Ingestion, retrieval, agents, evaluation, and monitoring are kept as internal module boundaries so they can later become services without overbuilding distributed infrastructure in the MVP.

## MVP Features

- Enterprise-grade landing page with research integrity language
- Dashboard with manuscript project cards
- Validated new project form
- Journal profile templates for Elsevier-style, Springer Nature-style, and generic academic journals
- Project workspace with Overview, Journal Checklist, Evidence Matrix, Manuscript Sections, Integrity Review, and Audit Log
- Editable local-state evidence matrix
- Editable section-based manuscript editor
- Deterministic integrity review that flags unsupported evidence, missing identifiers, weak evidence, empty sections, missing required statements, missing checklist items, and unapproved sections
- Multi-agent TypeScript skeleton for LiteratureAgent, EvidenceAgent, DraftingAgent, IntegrityAgent, and JournalComplianceAgent

## Current MVP Limitations

- Mock data is used for project persistence.
- Evidence rows are manually entered and stored in local component state.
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
>>>>>>> 6144549 (Build CiteTrace Research MVP)

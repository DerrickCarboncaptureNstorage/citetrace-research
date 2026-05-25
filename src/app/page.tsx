import { ArrowRight, CheckCircle2, ClipboardCheck, Database, FileArchive, FileCheck2, FileSearch, Landmark, Layers3, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { SafetyBanner } from "@/components/safety-banner";
import { BrandMark, HeroWorkspaceVisual } from "@/components/brand";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { MetricCard, PageHeader, SectionCard } from "@/components/ui/enterprise";
import { Notice } from "@/components/ui/notice";
import { researchCategoryProfiles } from "@/modules/categories/profiles";

const platformPillars = [
  {
    title: "Evidence traceability",
    body: "CiteTrace maps major claims to source metadata, evidence excerpts, DOI or URL fields, retrieval context, and author verification status.",
    icon: FileSearch
  },
  {
    title: "JournalFit compliance",
    body: "Track disclosure, data availability, declaration, reference, figure, table, ethics, and supplementary material requirements from structured profiles.",
    icon: Landmark
  },
  {
    title: "Responsible AI workflow",
    body: "Keep AI-assisted work visible, author-reviewed, and disclosure-aware without replacing scholarly judgement.",
    icon: ShieldCheck
  },
  {
    title: "Seal Report readiness",
    body: "Prepare an export-ready manuscript assurance report for supervisors, co-authors, journal preparation, and integrity review.",
    icon: FileArchive
  }
] as const;

const differentiators = [
  "Deterministic guidance is clearly labelled.",
  "No fake citations, sources, DOIs, journal rules, or research claims.",
  "Universal research categories support broad manuscript workflows from the start.",
  "Claim Audit, JournalFit, CiteTrace, and Seal Report preserve audit context."
] as const;

export default function HomePage() {
  return (
    <AppShell>
      <main>
        <section className="bg-white">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
            <div>
              <Badge tone="info">All-discipline research integrity platform</Badge>
              <div className="mt-6 flex items-center gap-4">
                <BrandMark className="h-12 w-12" />
                <h1 className="text-4xl font-semibold leading-tight tracking-normal text-ink sm:text-5xl md:text-6xl">ScholaSeal</h1>
              </div>
              <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-700">
                Research integrity, evidence traceability, and journal compliance for every discipline.
              </p>
              <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-600">
                Submit stronger research with evidence you can defend. Check unsupported claims, weak citations, missing journal requirements, AI-use disclosure gaps, and evidence traceability before submission.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <ButtonLink href="/dashboard/new" className="w-full sm:w-auto">
                  Run a Free Manuscript Risk Check <ArrowRight className="h-4 w-4" />
                </ButtonLink>
                <ButtonLink href="/dashboard" variant="secondary" className="w-full sm:w-auto">
                  Build an Evidence Matrix
                </ButtonLink>
              </div>
              <div className="mt-8 grid max-w-3xl gap-3 sm:grid-cols-3">
                <MetricCard label="Trace" value="Claims" detail="Every claim should be checked against its source." icon={FileSearch} tone="info" />
                <MetricCard label="Review" value="Human" detail="Author verification required before submission." icon={ShieldCheck} tone="good" />
                <MetricCard label="Report" value="Seal" detail="Export-ready readiness report foundation." icon={FileArchive} tone="neutral" />
              </div>
            </div>
            <HeroWorkspaceVisual />
          </div>
        </section>
        <SafetyBanner />
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16">
          <PageHeader
            eyebrow="Enterprise manuscript assurance"
              title="One workspace for evidence, compliance, and responsible AI review"
              description="ScholaSeal organizes manuscript assurance around traceability instead of automation. It helps authors see what is supported, what needs review, and what must be disclosed."
          />
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {platformPillars.map((pillar) => (
              <SectionCard key={pillar.title} title={pillar.title} description={pillar.body} icon={pillar.icon} />
            ))}
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-[0.75fr_1.25fr]">
            <SectionCard
              title="Why ScholaSeal is different"
              description="The product is designed for authors, advisors, research teams, and technical consultants who need audit-ready research preparation."
              icon={Layers3}
            >
              <div className="grid gap-3">
                {differentiators.map((item) => (
                  <div key={item} className="flex gap-3 rounded-md border border-slate-200 bg-slate-50 p-3">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-mineral" />
                    <p className="text-sm leading-6 text-slate-700">{item}</p>
                  </div>
                ))}
              </div>
            </SectionCard>
            <SectionCard
              title="Category-aware, not field-limited"
              description="Universal starter categories help frame evidence types, reviewer-style checks, compliance concerns, author warnings, and manuscript risks across disciplines. Specialist discipline packs can expand later."
              icon={Database}
            >
              <div className="flex flex-wrap gap-2">
                {researchCategoryProfiles.map((profile) => <Badge key={profile.id} tone="neutral">{profile.name}</Badge>)}
              </div>
              <Notice title="Research integrity boundary" tone="safety" className="mt-5">
                ScholaSeal supports research workflows, but authors remain responsible for source verification, disclosure, journal compliance, and final submission decisions.
              </Notice>
            </SectionCard>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {[
              ["Claim Audit", "Highlight unsupported claims, weak evidence, missing source metadata, and recommended fixes.", FileCheck2],
              ["JournalFit", "Evaluate structured starter journal profiles without inventing journal rules.", ClipboardCheck],
              ["Responsible AI", "Require author verification and disclosure-aware workflows without authorship replacement.", ShieldCheck]
            ].map(([title, body, Icon]) => (
              <SectionCard key={String(title)} title={String(title)} description={String(body)} icon={Icon as typeof ShieldCheck} />
            ))}
          </div>
        </section>
      </main>
    </AppShell>
  );
}

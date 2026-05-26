import { ArrowRight, CheckCircle2, ClipboardCheck, Database, FileArchive, FileCheck2, FileSearch, Landmark, Layers3, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { SafetyBanner } from "@/components/safety-banner";
import { BrandMark, HeroWorkspaceVisual } from "@/components/brand";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { MetricCard, PageHeader, SectionCard } from "@/components/ui/enterprise";
import { Notice } from "@/components/ui/notice";
import { researchCategoryProfiles } from "@/modules/categories/profiles";
import { saasPlans } from "@/modules/billing/plans";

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

const trustSignals = [
  "Author verification required",
  "No fake citations",
  "No unsupported claims",
  "AI-assisted support, not authorship replacement",
  "No publication guarantee"
] as const;

const riskCheckSteps = [
  ["1", "Paste title and abstract", "Run a public deterministic check before account creation or project setup."],
  ["2", "Review top risks", "Surface missing objective, method, disclosure, reference, and JournalFit signals."],
  ["3", "Open the demo workspace", "Inspect Claim Audit, Evidence Matrix, JournalFit checklist, Integrity Review, and Seal Report."],
  ["4", "Create a saved workspace", "Sign up when you are ready to persist evidence rows, projects, reports, and audit history."]
] as const;

export default function HomePage() {
  return (
    <AppShell>
      <main>
        <section className="bg-white">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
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
                <ButtonLink href="/risk-check" className="w-full sm:w-auto">
                  Run a Free Manuscript Risk Check <ArrowRight className="h-4 w-4" />
                </ButtonLink>
                <ButtonLink href="/demo" variant="secondary" className="w-full sm:w-auto">
                  View Demo Seal Report
                </ButtonLink>
                <ButtonLink href="/dashboard/new" variant="subtle" className="w-full sm:w-auto">
                  Create Research Workspace
                </ButtonLink>
              </div>
              <div className="mt-6 flex flex-wrap gap-2">
                {trustSignals.map((signal) => <Badge key={signal} tone="neutral">{signal}</Badge>)}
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
        <section className="border-y border-slate-200 bg-slate-50">
          <div className="mx-auto grid max-w-7xl gap-4 px-4 py-10 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
            <div>
              <Badge tone="warn">Free Manuscript Risk Check</Badge>
              <h2 className="mt-3 text-2xl font-semibold text-ink">A cleaner path from draft risk to defensible evidence</h2>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                ScholaSeal does not submit manuscripts or promise acceptance. It gives authors, students, supervisors, and research teams a structured way to see what needs verification before submission.
              </p>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {riskCheckSteps.map(([number, title, body]) => (
                <div key={title} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="flex items-start gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink text-sm font-semibold text-white">{number}</span>
                    <div>
                      <h3 className="font-semibold text-ink">{title}</h3>
                      <p className="mt-1 text-sm leading-6 text-slate-600">{body}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
        <section id="product" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16">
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

          <div id="pricing" className="mt-12 scroll-mt-24">
            <PageHeader
              eyebrow="Pricing-ready SaaS structure"
              title="Start free, then scale to teams and institutions"
              description="Plan gates are placeholders for future billing. The MVP keeps all responsible research safeguards visible across every plan."
            />
            <div className="mt-6 grid gap-4 lg:grid-cols-4">
              {saasPlans.map((plan) => (
                <SectionCard
                  key={plan.id}
                  title={plan.name}
                  description={plan.description}
                  icon={ShieldCheck}
                  className={plan.id === "researcher-pro" ? "border-mineral/40" : undefined}
                  actions={plan.id === "researcher-pro" ? <Badge tone="info">Popular path</Badge> : undefined}
                >
                  <PlanLimit label="Projects" value={formatPlanLimit(plan.limits.projects)} />
                  <PlanLimit label="Evidence rows/project" value={formatPlanLimit(plan.limits.evidenceRowsPerProject)} />
                  <PlanLimit label="Claim Audits/month" value={formatPlanLimit(plan.limits.claimAuditsPerMonth)} />
                  <PlanLimit label="Seal Report export" value={plan.limits.sealReportExport ? "Included" : "Preview only"} />
                  <PlanLimit label="Team collaboration" value={plan.limits.teamCollaboration ? "Prepared" : "Individual"} />
                </SectionCard>
              ))}
            </div>
          </div>
        </section>
      </main>
    </AppShell>
  );
}

function PlanLimit({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-slate-100 py-2 text-sm last:border-b-0">
      <span className="text-slate-600">{label}</span>
      <span className="font-semibold text-ink">{value}</span>
    </div>
  );
}

function formatPlanLimit(value: number) {
  return Number.isFinite(value) ? String(value) : "Custom";
}

import { ArrowRight, CheckCircle2, Database, FileCheck2, FileSearch, Landmark, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { SafetyBanner } from "@/components/safety-banner";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { researchFieldProfiles } from "@/modules/fields/profiles";

const valueCards = [
  ["Evidence traceability", "Connect major claims to uploaded literature, source passages, datasets, DOI or URL fields, and author review status."],
  ["Journal-specific compliance", "Use structured journal profiles to track disclosure, data availability, declarations, references, figures, and supplementary material."],
  ["Research integrity workflow", "Expose unsupported claims and missing statements before a manuscript is treated as submission-ready."]
] as const;

const valueIcons = [FileSearch, Landmark, ShieldCheck] as const;

export default function HomePage() {
  return (
    <AppShell>
      <main>
        <section className="bg-white">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
            <div>
              <Badge tone="info">Evidence-backed, journal-compliant manuscripts for every research field</Badge>
              <h1 className="mt-6 max-w-4xl text-4xl font-semibold leading-tight tracking-normal text-ink sm:text-5xl md:text-6xl">
                CiteTrace Research
              </h1>
              <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-700">
                An evidence-traceable, journal-specific research integrity and manuscript preparation platform for researchers across all disciplines.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <ButtonLink href="/dashboard" className="w-full sm:w-auto">
                  Open dashboard <ArrowRight className="h-4 w-4" />
                </ButtonLink>
                <ButtonLink href="/dashboard/new" variant="secondary" className="w-full sm:w-auto">
                  Create manuscript project
                </ButtonLink>
              </div>
              <div className="mt-8 grid max-w-2xl gap-3 sm:grid-cols-3">
                {[
                  ["Trace", "Claim-to-source review"],
                  ["Check", "Journal requirements"],
                  ["Approve", "Human sign-off"]
                ].map(([label, value]) => (
                  <div key={label} className="rounded-lg border border-slate-200 bg-paper p-4">
                    <div className="text-sm font-semibold text-mineral">{label}</div>
                    <div className="mt-1 text-sm text-slate-700">{value}</div>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-paper p-6 shadow-panel">
              <div className="mb-5 flex items-center justify-between gap-3 border-b border-slate-200 pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">MVP workspace preview</p>
                  <h2 className="mt-1 text-xl font-semibold text-ink">Author-reviewed manuscript flow</h2>
                </div>
                <FileCheck2 className="h-8 w-8 text-mineral" />
              </div>
              <div className="grid gap-4">
                {[
                  ["Unsupported claim visibility", "Claims marked weak or unsupported are surfaced for author review."],
                  ["Human-in-the-loop drafting", "Author verification remains required at every stage."],
                  ["Disclosure-first workflow", "AI-use, data availability, funding, and competing interest statements are tracked explicitly."]
                ].map(([title, body]) => (
                  <div key={title} className="flex gap-3 rounded-md bg-white p-4">
                    <CheckCircle2 className="mt-1 h-5 w-5 text-mineral" />
                    <div>
                      <h2 className="font-semibold text-ink">{title}</h2>
                      <p className="mt-1 text-sm leading-6 text-slate-600">{body}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
        <SafetyBanner />
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16">
          <div className="grid gap-5 md:grid-cols-3">
            {valueCards.map(([title, body], index) => {
              const Icon = valueIcons[index];
              return (
                <Card key={title}>
                  <CardBody>
                    <Icon className="h-7 w-7 text-mineral" />
                    <h2 className="mt-5 text-xl font-semibold">{title}</h2>
                    <p className="mt-3 text-sm leading-6 text-slate-600">{body}</p>
                  </CardBody>
                </Card>
              );
            })}
          </div>
          <div className="mt-12 grid gap-8 rounded-lg border border-slate-200 bg-white p-6 shadow-panel sm:p-8 md:grid-cols-[0.7fr_1.3fr]">
            <div>
              <Database className="h-8 w-8 text-mineral" />
              <h2 className="mt-4 text-2xl font-semibold">Built for research across disciplines</h2>
            </div>
            <p className="text-base leading-8 text-slate-700">
              CiteTrace supports field-aware workflows for STEM, medicine, social sciences, humanities, business, engineering, environmental research, computer science, and earth sciences. CCUS, geoscience, and energy-transition projects remain strong examples, but the platform is not limited to those fields. The MVP does not invent sources, citations, DOIs, datasets, journal rules, or claims.
            </p>
          </div>
          <div className="mt-8">
            <h2 className="text-2xl font-semibold text-ink">Starter research field profiles</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {researchFieldProfiles.map((profile) => <Badge key={profile.id} tone="neutral">{profile.name}</Badge>)}
            </div>
          </div>
          <Notice title="Responsible AI boundary" tone="safety" className="mt-6">
            CiteTrace supports research writing workflows, but authors remain responsible for source verification, disclosure, journal compliance, and final submission decisions.
          </Notice>
        </section>
      </main>
    </AppShell>
  );
}

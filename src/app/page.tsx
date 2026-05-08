import { ArrowRight, CheckCircle2, Database, FileSearch, Landmark, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { SafetyBanner } from "@/components/safety-banner";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";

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
          <div className="mx-auto grid max-w-7xl gap-10 px-6 py-20 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
            <div>
              <Badge tone="info">Journal-ready manuscripts backed by traceable evidence</Badge>
              <h1 className="mt-6 max-w-4xl text-5xl font-semibold leading-tight tracking-normal text-ink md:text-6xl">
                CiteTrace Research
              </h1>
              <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-650">
                An evidence-traceable, journal-specific manuscript co-pilot for CCUS, geoscience, environmental science, and energy-transition researchers.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <ButtonLink href="/dashboard">
                  Open dashboard <ArrowRight className="ml-2 h-4 w-4" />
                </ButtonLink>
                <ButtonLink href="/dashboard/new" variant="secondary">
                  Create manuscript project
                </ButtonLink>
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-paper p-6 shadow-panel">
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
        <section className="mx-auto max-w-7xl px-6 py-16">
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
          <div className="mt-12 grid gap-8 rounded-lg border border-slate-200 bg-white p-8 md:grid-cols-[0.7fr_1.3fr]">
            <div>
              <Database className="h-8 w-8 text-mineral" />
              <h2 className="mt-4 text-2xl font-semibold">Built for technical research domains</h2>
            </div>
            <p className="text-base leading-8 text-slate-650">
              CiteTrace focuses on workflows where source fidelity matters: CCUS, geoscience, environmental science, and energy-transition research. The MVP does not invent sources, citations, DOIs, datasets, journal rules, or claims. It gives authors structured places to verify evidence, disclose AI assistance, and check journal requirements before submission.
            </p>
          </div>
        </section>
      </main>
    </AppShell>
  );
}

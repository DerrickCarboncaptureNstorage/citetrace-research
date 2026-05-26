"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, ArrowRight, ClipboardCheck, FileCheck2, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { MetricCard, PageHeader, RiskIssueCard } from "@/components/ui/enterprise";
import { researchCategoryProfiles } from "@/modules/categories/profiles";
import { journalProfiles } from "@/modules/journals/profiles";
import { runFreeManuscriptRiskCheck, type FreeRiskCheckResult } from "@/modules/risk-check/free-risk-check";
import type { IssueSeverity } from "@/modules/core/types";

const trustSignals = [
  "Author verification required",
  "No fake citations",
  "No unsupported claims",
  "AI-assisted support, not authorship replacement",
  "No publication guarantee"
] as const;

export function RiskCheckClient() {
  const [title, setTitle] = useState("");
  const [abstractText, setAbstractText] = useState("");
  const [manuscriptExcerpt, setManuscriptExcerpt] = useState("");
  const [researchCategory, setResearchCategory] = useState(researchCategoryProfiles[0]?.name ?? "Health & Medical Sciences");
  const [targetJournalStyle, setTargetJournalStyle] = useState(journalProfiles[2]?.id ?? "generic-academic");
  const [result, setResult] = useState<FreeRiskCheckResult | null>(null);

  const canRun = title.trim().length > 2 && abstractText.trim().length > 30;
  const topIssues = useMemo(() => result?.issues.slice().sort((left, right) => severityRank(right.severity) - severityRank(left.severity)).slice(0, 6) ?? [], [result]);

  function runCheck(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canRun) return;
    setResult(runFreeManuscriptRiskCheck({ title, abstractText, manuscriptExcerpt, researchCategory, targetJournalStyle }));
  }

  return (
    <>
      <PageHeader
        eyebrow="Free Manuscript Risk Check"
        title="See manuscript risks before you create an account"
        description="Paste a title, abstract, and optional excerpt. ScholaSeal runs deterministic checks for missing objectives, methods, disclosure gaps, strong unsupported language, reference signals, and JournalFit checklist gaps."
        actions={(
          <ButtonLink href="/demo" variant="secondary">
            View Demo Seal Report
            <ArrowRight className="h-4 w-4" />
          </ButtonLink>
        )}
      />

      <div className="mt-5 flex flex-wrap gap-2">
        {trustSignals.map((signal) => <Badge key={signal} tone={signal === "No publication guarantee" ? "warn" : "neutral"}>{signal}</Badge>)}
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
        <Card>
          <CardHeader>
            <h2 className="flex items-center gap-2 text-xl font-semibold text-ink">
              <FileCheck2 className="h-5 w-5 text-mineral" />
              Manuscript details
            </h2>
            <p className="mt-1 text-sm text-slate-600">This public check does not save data to Supabase and does not call LLMs.</p>
          </CardHeader>
          <CardBody>
            <form className="grid gap-4" onSubmit={runCheck}>
              <label className="grid gap-1.5 text-sm font-medium text-ink">
                Manuscript title
                <input
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  className="rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-mineral focus:ring-2 focus:ring-mineral/20"
                  placeholder="Paste your working title"
                />
              </label>
              <label className="grid gap-1.5 text-sm font-medium text-ink">
                Abstract
                <textarea
                  value={abstractText}
                  onChange={(event) => setAbstractText(event.target.value)}
                  rows={7}
                  className="rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-mineral focus:ring-2 focus:ring-mineral/20"
                  placeholder="Paste your abstract. ScholaSeal checks structure signals, not scientific truth."
                />
              </label>
              <label className="grid gap-1.5 text-sm font-medium text-ink">
                Optional manuscript excerpt
                <textarea
                  value={manuscriptExcerpt}
                  onChange={(event) => setManuscriptExcerpt(event.target.value)}
                  rows={6}
                  className="rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-mineral focus:ring-2 focus:ring-mineral/20"
                  placeholder="Paste methods, results, discussion, references, or declarations if available."
                />
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="grid gap-1.5 text-sm font-medium text-ink">
                  Research category
                  <select
                    value={researchCategory}
                    onChange={(event) => setResearchCategory(event.target.value)}
                    className="rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-mineral focus:ring-2 focus:ring-mineral/20"
                  >
                    {researchCategoryProfiles.map((profile) => <option key={profile.id} value={profile.name}>{profile.name}</option>)}
                  </select>
                </label>
                <label className="grid gap-1.5 text-sm font-medium text-ink">
                  Target journal/publisher style
                  <select
                    value={targetJournalStyle}
                    onChange={(event) => setTargetJournalStyle(event.target.value)}
                    className="rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-mineral focus:ring-2 focus:ring-mineral/20"
                  >
                    {journalProfiles.map((profile) => <option key={profile.id} value={profile.id}>{profile.name}</option>)}
                  </select>
                </label>
              </div>
              <Notice title="Deterministic public check" tone="warning">
                This check does not predict acceptance, verify scientific truth, or create citations. It only surfaces preparation gaps from the text you paste.
              </Notice>
              <Button type="submit" disabled={!canRun} className="w-full">
                Run Free Manuscript Risk Check
              </Button>
            </form>
          </CardBody>
        </Card>

        <section aria-live="polite">
          {!result ? (
            <Card>
              <CardBody>
                <EmptyState
                  title="Your risk check results will appear here"
                  description="Enter a title and abstract to see a deterministic manuscript risk score, top issues, recommended fixes, and a save-workspace CTA."
                />
              </CardBody>
            </Card>
          ) : (
            <div className="grid gap-5">
              <div className="grid gap-3 sm:grid-cols-3">
                <MetricCard label="Risk score" value={`${result.score}/100`} detail={result.level} icon={AlertTriangle} tone={result.level === "Low" ? "good" : result.level === "Medium" ? "warn" : "danger"} />
                <MetricCard label="Top issues" value={result.issues.length} detail="Deterministic checks only." icon={ClipboardCheck} tone="info" />
                <MetricCard label="JournalFit gaps" value={result.checklistGaps.length} detail="Needs author confirmation." icon={ShieldCheck} tone={result.checklistGaps.length > 0 ? "warn" : "good"} />
              </div>
              <Notice title="Result boundary" tone="safety">
                {result.explanation} Sign up to save a full workspace, build an Evidence Matrix, and prepare a Seal Report.
              </Notice>
              <Card>
                <CardHeader>
                  <h2 className="text-xl font-semibold text-ink">Top issues and recommended fixes</h2>
                </CardHeader>
                <CardBody>
                  {topIssues.length === 0 ? (
                    <EmptyState title="No major deterministic issues detected" description="Author verification, source checking, and journal policy confirmation are still required." />
                  ) : (
                    <div className="grid gap-3">
                      {topIssues.map((item) => (
                        <RiskIssueCard
                          key={item.id}
                          title={item.title}
                          severity={<Badge tone={severityTone(item.severity)}>{item.severity}</Badge>}
                          explanation={item.explanation}
                          action={item.recommendedFix}
                        />
                      ))}
                    </div>
                  )}
                </CardBody>
              </Card>
              <Card className="border-mineral/30">
                <CardBody>
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <Badge tone="info">Next step</Badge>
                      <h2 className="mt-2 text-xl font-semibold text-ink">Save this as a full ScholaSeal workspace</h2>
                      <p className="mt-1 text-sm leading-6 text-slate-600">Create an account to persist projects, edit evidence rows, run workspace modules, and prepare export-ready Seal Reports.</p>
                    </div>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <ButtonLink href="/auth/sign-up">Sign up and save</ButtonLink>
                      <ButtonLink href="/demo" variant="secondary">View demo</ButtonLink>
                    </div>
                  </div>
                </CardBody>
              </Card>
            </div>
          )}
        </section>
      </div>
    </>
  );
}

function severityRank(severity: IssueSeverity) {
  return severity === "Critical" ? 4 : severity === "High" ? 3 : severity === "Medium" ? 2 : 1;
}

function severityTone(severity: IssueSeverity): "neutral" | "warn" | "danger" {
  return severity === "Critical" || severity === "High" ? "danger" : severity === "Medium" ? "warn" : "neutral";
}

"use client";

import { useMemo, useState } from "react";
import { ClipboardCheck, History, ListChecks, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";
import type { AuditLogEvent, ChecklistItem, EvidenceItem, ManuscriptProject, ManuscriptSection, ReviewStatus } from "@/modules/core/types";
import { runDeterministicIntegrityReview } from "@/modules/integrity/integrity-checker";
import { buildJournalChecklist } from "@/modules/journals/checklist";
import type { JournalProfile } from "@/modules/core/types";
import { initialEvidenceItems, initialManuscriptSections, mockAuditEvents } from "@/modules/projects/mock-data";

const tabs = ["Overview", "Journal Checklist", "Evidence Matrix", "Manuscript Sections", "Integrity Review", "Audit Log"] as const;
type Tab = (typeof tabs)[number];

const inputClass = "w-full rounded-md border border-slate-300 bg-white px-2 py-2 text-sm outline-none focus:border-mineral focus:ring-2 focus:ring-cyan-100";

export function WorkspaceClient({ project, profile }: { project: ManuscriptProject; profile: JournalProfile }) {
  const [activeTab, setActiveTab] = useState<Tab>("Overview");
  const [evidenceItems, setEvidenceItems] = useState<EvidenceItem[]>(initialEvidenceItems);
  const [sections, setSections] = useState<ManuscriptSection[]>(initialManuscriptSections);
  const [auditEvents, setAuditEvents] = useState<AuditLogEvent[]>(mockAuditEvents);

  const checklistItems = useMemo(() => buildJournalChecklist(profile, sections), [profile, sections]);
  const integrityIssues = useMemo(() => runDeterministicIntegrityReview({ evidenceItems, sections, checklistItems }), [evidenceItems, sections, checklistItems]);

  const addAudit = (action: string, details: string) => {
    setAuditEvents((events) => [
      { id: `audit-${Date.now()}`, action, actor: "Author", details, createdAt: new Date().toISOString() },
      ...events
    ]);
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2 border-b border-slate-200">
        {tabs.map((tab) => (
          <button key={tab} className={`rounded-t-md px-4 py-3 text-sm font-semibold ${activeTab === tab ? "bg-white text-mineral shadow-sm" : "text-slate-600 hover:text-ink"}`} onClick={() => setActiveTab(tab)}>
            {tab}
          </button>
        ))}
      </div>
      <div className="mt-6">
        {activeTab === "Overview" ? <Overview project={project} profile={profile} checklistItems={checklistItems} issueCount={integrityIssues.length} /> : null}
        {activeTab === "Journal Checklist" ? <JournalChecklist items={checklistItems} /> : null}
        {activeTab === "Evidence Matrix" ? <EvidenceMatrix items={evidenceItems} setItems={setEvidenceItems} onAudit={addAudit} /> : null}
        {activeTab === "Manuscript Sections" ? <SectionEditor sections={sections} setSections={setSections} onAudit={addAudit} /> : null}
        {activeTab === "Integrity Review" ? <IntegrityReview issues={integrityIssues} /> : null}
        {activeTab === "Audit Log" ? <AuditLog events={auditEvents} /> : null}
      </div>
    </div>
  );
}

function Overview({ project, profile, checklistItems, issueCount }: { project: ManuscriptProject; profile: JournalProfile; checklistItems: ChecklistItem[]; issueCount: number }) {
  return (
    <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold">{project.title}</h2>
          <p className="mt-2 text-sm text-slate-600">{project.abstractOrIdea}</p>
        </CardHeader>
        <CardBody>
          <div className="grid gap-3 text-sm">
            <div><strong>Research field:</strong> {project.researchField}</div>
            <div><strong>Article type:</strong> {project.articleType}</div>
            <div><strong>Target journal:</strong> {project.targetJournal}</div>
            <div><strong>Updated:</strong> {formatDate(project.updatedAt)}</div>
            <div className="flex flex-wrap gap-2">{project.keywords.map((keyword) => <Badge key={keyword}>{keyword}</Badge>)}</div>
          </div>
        </CardBody>
      </Card>
      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold">MVP readiness</h2>
        </CardHeader>
        <CardBody>
          <div className="grid gap-4">
            <Metric icon={<ListChecks />} label="Checklist items" value={String(checklistItems.length)} />
            <Metric icon={<ShieldCheck />} label="Deterministic issues" value={String(issueCount)} />
            <Metric icon={<ClipboardCheck />} label="Journal profile" value={profile.publisherStyle} />
          </div>
          <p className="mt-5 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">Do not submit without human review and journal-specific disclosure.</p>
        </CardBody>
      </Card>
    </div>
  );
}

function Metric({ icon, label, value }: { icon: React.ReactElement; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-md border border-slate-200 p-3">
      <span className="flex items-center gap-2 text-sm text-slate-600">{icon}{label}</span>
      <span className="font-semibold">{value}</span>
    </div>
  );
}

function JournalChecklist({ items }: { items: ChecklistItem[] }) {
  return (
    <Card>
      <CardHeader><h2 className="text-xl font-semibold">Journal checklist</h2></CardHeader>
      <CardBody>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b text-slate-500">
              <tr><th className="py-2">Requirement</th><th>Status</th><th>Notes</th><th>Recommended action</th></tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className="border-b border-slate-100 align-top">
                  <td className="py-3 font-medium">{item.requirementName}</td>
                  <td className="py-3"><Badge tone={item.status === "Complete" ? "good" : item.status === "Missing" ? "danger" : "warn"}>{item.status}</Badge></td>
                  <td className="py-3 text-slate-600">{item.notes}</td>
                  <td className="py-3 text-slate-600">{item.recommendedAction}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardBody>
    </Card>
  );
}

function EvidenceMatrix({ items, setItems, onAudit }: { items: EvidenceItem[]; setItems: (items: EvidenceItem[]) => void; onAudit: (action: string, details: string) => void }) {
  const update = (id: string, patch: Partial<EvidenceItem>) => setItems(items.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  const addRow = () => {
    setItems([...items, { id: `evidence-${Date.now()}`, claim: "", sourceTitle: "", authors: "", year: "", doiOrUrl: "", evidenceExcerpt: "", evidenceStrength: "Unsupported", claimType: "Direct evidence", needsAuthorReview: true, notes: "" }]);
    onAudit("evidence item added", "Blank evidence row added for author verification.");
  };
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">Evidence matrix</h2>
          <Button type="button" onClick={addRow}>Add row</Button>
        </div>
      </CardHeader>
      <CardBody>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1400px] text-left text-sm">
            <thead className="border-b text-slate-500">
              <tr>{["Claim", "Source title", "Authors", "Year", "DOI or URL", "Evidence excerpt", "Strength", "Claim type", "Review", "Notes", ""].map((header) => <th key={header} className="px-2 py-2">{header}</th>)}</tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className="border-b border-slate-100 align-top">
                  <td className="p-2"><textarea className={inputClass} rows={2} value={item.claim} onChange={(event) => update(item.id, { claim: event.target.value })} /></td>
                  <td className="p-2"><input className={inputClass} value={item.sourceTitle} onChange={(event) => update(item.id, { sourceTitle: event.target.value })} /></td>
                  <td className="p-2"><input className={inputClass} value={item.authors} onChange={(event) => update(item.id, { authors: event.target.value })} /></td>
                  <td className="p-2"><input className={inputClass} value={item.year} onChange={(event) => update(item.id, { year: event.target.value })} /></td>
                  <td className="p-2"><input className={inputClass} value={item.doiOrUrl} onChange={(event) => update(item.id, { doiOrUrl: event.target.value })} /></td>
                  <td className="p-2"><textarea className={inputClass} rows={2} value={item.evidenceExcerpt} onChange={(event) => update(item.id, { evidenceExcerpt: event.target.value })} /></td>
                  <td className="p-2"><select className={inputClass} value={item.evidenceStrength} onChange={(event) => update(item.id, { evidenceStrength: event.target.value as EvidenceItem["evidenceStrength"] })}>{["Strong", "Moderate", "Weak", "Unsupported"].map((v) => <option key={v}>{v}</option>)}</select></td>
                  <td className="p-2"><select className={inputClass} value={item.claimType} onChange={(event) => update(item.id, { claimType: event.target.value as EvidenceItem["claimType"] })}>{["Direct evidence", "Inference", "Background", "Author's own result"].map((v) => <option key={v}>{v}</option>)}</select></td>
                  <td className="p-2"><select className={inputClass} value={item.needsAuthorReview ? "Yes" : "No"} onChange={(event) => update(item.id, { needsAuthorReview: event.target.value === "Yes" })}><option>Yes</option><option>No</option></select></td>
                  <td className="p-2"><input className={inputClass} value={item.notes} onChange={(event) => update(item.id, { notes: event.target.value })} /></td>
                  <td className="p-2"><Button type="button" variant="subtle" onClick={() => setItems(items.filter((row) => row.id !== item.id))}>Delete</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardBody>
    </Card>
  );
}

function SectionEditor({ sections, setSections, onAudit }: { sections: ManuscriptSection[]; setSections: (sections: ManuscriptSection[]) => void; onAudit: (action: string, details: string) => void }) {
  const update = (id: string, patch: Partial<ManuscriptSection>) => {
    setSections(sections.map((section) => (section.id === id ? { ...section, ...patch, lastUpdated: new Date().toISOString() } : section)));
  };
  return (
    <div className="grid gap-5">
      {sections.map((section) => (
        <Card key={section.id}>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">{section.name}</h2>
              <div className="flex flex-wrap gap-2">
                <Badge>{section.linkedEvidenceCount} linked evidence</Badge>
                <Badge tone={section.unsupportedClaimCount > 0 ? "danger" : "good"}>{section.unsupportedClaimCount} unsupported</Badge>
                <select className={inputClass} value={section.authorReviewStatus} onChange={(event) => update(section.id, { authorReviewStatus: event.target.value as ReviewStatus })}>
                  {["Not started", "Drafted", "Needs Review", "Approved"].map((status) => <option key={status}>{status}</option>)}
                </select>
              </div>
            </div>
          </CardHeader>
          <CardBody>
            <textarea
              className={`${inputClass} min-h-32`}
              value={section.draftText}
              onBlur={() => onAudit("section updated", `${section.name} edited in MVP workspace.`)}
              onChange={(event) => update(section.id, { draftText: event.target.value, authorReviewStatus: section.authorReviewStatus === "Not started" ? "Drafted" : section.authorReviewStatus })}
              placeholder="Add author-reviewed draft text. Link major claims to verified evidence before approval."
            />
            <p className="mt-2 text-xs text-slate-500">Last updated {formatDate(section.lastUpdated)}</p>
          </CardBody>
        </Card>
      ))}
    </div>
  );
}

function IntegrityReview({ issues }: { issues: ReturnType<typeof runDeterministicIntegrityReview> }) {
  return (
    <Card>
      <CardHeader>
        <h2 className="text-xl font-semibold">MVP deterministic review</h2>
        <p className="mt-1 text-sm text-slate-600">Rule-based checks only. This is not a full AI review.</p>
      </CardHeader>
      <CardBody>
        <div className="grid gap-3">
          {issues.map((issue) => (
            <div key={issue.id} className="rounded-md border border-slate-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold">{issue.issueTitle}</h3>
                <Badge tone={issue.severity === "High" ? "danger" : issue.severity === "Medium" ? "warn" : "neutral"}>{issue.severity}</Badge>
              </div>
              <p className="mt-2 text-sm text-slate-600">{issue.explanation}</p>
              <p className="mt-2 text-sm font-medium text-ink">{issue.recommendedFix}</p>
            </div>
          ))}
        </div>
      </CardBody>
    </Card>
  );
}

function AuditLog({ events }: { events: AuditLogEvent[] }) {
  return (
    <Card>
      <CardHeader><h2 className="text-xl font-semibold">Audit log</h2></CardHeader>
      <CardBody>
        <div className="grid gap-3">
          {events.map((event) => (
            <div key={event.id} className="flex gap-3 rounded-md border border-slate-200 p-4">
              <History className="mt-1 h-5 w-5 text-mineral" />
              <div>
                <div className="font-semibold">{event.action}</div>
                <p className="text-sm text-slate-600">{event.details}</p>
                <p className="mt-1 text-xs text-slate-500">{event.actor} · {formatDate(event.createdAt)}</p>
              </div>
            </div>
          ))}
        </div>
      </CardBody>
    </Card>
  );
}

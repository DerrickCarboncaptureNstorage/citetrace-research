import type { AuditLogEvent, EvidenceItem, ManuscriptProject, ManuscriptSection, SourceDocument } from "@/modules/core/types";

const now = "2026-05-08T09:00:00.000Z";

export const mockProjects: ManuscriptProject[] = [
  {
    id: "project-ccus-basalt",
    title: "Mineral trapping considerations for basalt-hosted CO₂ storage",
    researchCategory: "Environmental & Earth Sciences",
    researchField: "Environmental & Earth Sciences",
    articleType: "Review article",
    abstractOrIdea: "Author-supplied concept for a traceable review of monitoring and mineral trapping evidence.",
    targetJournal: "Elsevier-style journal",
    journalProfileId: "elsevier-style",
    keywords: ["CCUS", "basalt", "mineral trapping", "monitoring"],
    status: "Drafting",
    createdAt: "2026-05-01T10:00:00.000Z",
    updatedAt: now
  },
  {
    id: "project-health-intervention",
    title: "Evidence requirements for community health intervention manuscripts",
    researchCategory: "Health & Medical Sciences",
    researchField: "Health & Medical Sciences",
    articleType: "Research article",
    abstractOrIdea: "Initial project shell awaiting author-uploaded study notes, datasets, and verified literature.",
    targetJournal: "Generic academic journal",
    journalProfileId: "generic-academic",
    keywords: ["health research", "intervention", "methods"],
    status: "Planning",
    createdAt: "2026-05-03T14:30:00.000Z",
    updatedAt: "2026-05-04T08:45:00.000Z"
  }
];

export const initialEvidenceItems: EvidenceItem[] = [
  {
    id: "evidence-empty-row",
    claim: "",
    sourceTitle: "",
    authors: "",
    year: "",
    doiOrUrl: "",
    evidenceExcerpt: "",
    evidenceStrength: "Unsupported",
    claimType: "Direct evidence",
    needsAuthorReview: true,
    notes: "Add author-verified source details before using this claim."
  }
];

export const initialManuscriptSections: ManuscriptSection[] = [
  "Title",
  "Abstract",
  "Introduction",
  "Literature Review / Background",
  "Methods",
  "Results",
  "Discussion",
  "Conclusion",
  "References",
  "AI-use disclosure",
  "Data availability statement",
  "Declaration of competing interests",
  "Funding statement"
].map((name, index) => ({
  id: `section-${index}`,
  name,
  draftText: "",
  linkedEvidenceCount: 0,
  unsupportedClaimCount: 0,
  authorReviewStatus: "Not started",
  lastUpdated: now
}));

export const mockAuditEvents: AuditLogEvent[] = [
  {
    id: "audit-1",
    action: "project created",
    actor: "Author",
    details: "Project shell created with selected journal profile.",
    createdAt: "2026-05-01T10:00:00.000Z"
  },
  {
    id: "audit-2",
    action: "journal checklist updated",
    actor: "ScholaSeal MVP",
    details: "Checklist generated from structured journal profile.",
    createdAt: "2026-05-01T10:02:00.000Z"
  },
  {
    id: "audit-3",
    action: "integrity review run",
    actor: "ScholaSeal MVP",
    details: "Deterministic review flagged missing author-reviewed content.",
    createdAt: now
  }
];

export const mockSourceDocuments: SourceDocument[] = [];

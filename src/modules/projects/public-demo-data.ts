import type { AuditLogEvent, EvidenceItem, ManuscriptProject, ManuscriptSection, SourceDocument } from "@/modules/core/types";

const demoNow = "2026-05-26T09:00:00.000Z";

export const publicDemoProject: ManuscriptProject = {
  id: "public-demo-workspace",
  title: "Demo manuscript assurance workspace",
  researchCategory: "Health & Medical Sciences",
  researchField: "Health & Medical Sciences",
  articleType: "Research article",
  abstractOrIdea: "Demo content only: this sample workspace shows how ScholaSeal surfaces traceability, compliance, and author-review gaps before submission.",
  targetJournal: "Generic academic journal",
  journalProfileId: "generic-academic",
  keywords: ["demo content", "claim audit", "journal compliance", "author review"],
  status: "Integrity Review",
  createdAt: "2026-05-20T10:00:00.000Z",
  updatedAt: demoNow
};

export const publicDemoEvidenceItems: EvidenceItem[] = [
  {
    id: "demo-evidence-1",
    projectId: publicDemoProject.id,
    claim: "Demo content: this manuscript claim has a source placeholder but still needs author verification.",
    sourceTitle: "Demo source placeholder - not real research evidence",
    authors: "Demo author metadata",
    year: "Demo year",
    doiOrUrl: "",
    evidenceExcerpt: "Demo excerpt placeholder. This is not real source evidence and must not be cited.",
    evidenceStrength: "Weak",
    claimType: "Background",
    needsAuthorReview: true,
    notes: "Demo content only. Replace with verified source metadata and an author-checked excerpt."
  },
  {
    id: "demo-evidence-2",
    projectId: publicDemoProject.id,
    claim: "Demo content: this claim is intentionally unsupported to show Claim Audit behavior.",
    sourceTitle: "",
    authors: "",
    year: "",
    doiOrUrl: "",
    evidenceExcerpt: "",
    evidenceStrength: "Unsupported",
    claimType: "Inference",
    needsAuthorReview: true,
    notes: "Demo content only. Unsupported claims should be removed or linked to verified evidence."
  }
];

export const publicDemoSections: ManuscriptSection[] = [
  section("Title", "Demo manuscript assurance workspace"),
  section("Abstract", "Demo content only. This abstract placeholder exists to show how ScholaSeal checks required sections without generating research claims."),
  section("Introduction", "Demo content only. Authors should replace this with their own verified manuscript text."),
  section("Methods", ""),
  section("Results", ""),
  section("Discussion", ""),
  section("Conclusion", ""),
  section("References", ""),
  section("AI-use disclosure", ""),
  section("Data availability statement", ""),
  section("Declaration of competing interests", ""),
  section("Funding statement", "")
];

export const publicDemoAuditEvents: AuditLogEvent[] = [
  {
    id: "demo-audit-1",
    projectId: publicDemoProject.id,
    action: "demo workspace opened",
    actor: "ScholaSeal public demo",
    details: "Demo content loaded for product evaluation. No manuscript was submitted or saved.",
    createdAt: "2026-05-26T08:55:00.000Z"
  },
  {
    id: "demo-audit-2",
    projectId: publicDemoProject.id,
    action: "claim audit previewed",
    actor: "ScholaSeal public demo",
    details: "Deterministic demo issues shown for unsupported, weak, and unverified claim rows.",
    createdAt: demoNow
  }
];

export const publicDemoSourceDocuments: SourceDocument[] = [
  {
    id: "demo-source-1",
    projectId: publicDemoProject.id,
    title: "Demo source placeholder - not real research evidence",
    authors: "Demo author metadata",
    year: "Demo year",
    doi: "",
    url: "",
    venue: "Demo content",
    sourceType: "Manual",
    verificationStatus: "Needs Review",
    authorVerified: false,
    notes: "Demo content only. Do not cite or treat as real evidence.",
    ingestionStatus: "Needs Review",
    chunkCount: 0,
    createdAt: demoNow,
    updatedAt: demoNow
  }
];

function section(name: string, draftText: string): ManuscriptSection {
  return {
    id: `demo-section-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    projectId: publicDemoProject.id,
    name,
    draftText,
    linkedEvidenceCount: draftText ? 1 : 0,
    unsupportedClaimCount: name === "Introduction" ? 1 : 0,
    authorReviewStatus: "Needs Review",
    lastUpdated: demoNow
  };
}

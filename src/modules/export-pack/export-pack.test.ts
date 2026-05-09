import { describe, expect, it } from "vitest";
import { journalProfiles } from "@/modules/journals/profiles";
import { researchFieldProfiles } from "@/modules/fields/profiles";
import type { EvidenceItem, ManuscriptProject } from "@/modules/core/types";
import { generateResearchIntegrityExportPack } from "./export-pack";

const project: ManuscriptProject = {
  id: "project-export",
  title: "Traceable manuscript export",
  researchField: "Generic Academic Research",
  articleType: "Research article",
  abstractOrIdea: "Author-owned project concept.",
  targetJournal: "Generic academic journal",
  journalProfileId: "generic-academic",
  keywords: ["integrity"],
  status: "Integrity Review",
  createdAt: "2026-05-09T00:00:00.000Z",
  updatedAt: "2026-05-09T00:00:00.000Z"
};

describe("generateResearchIntegrityExportPack", () => {
  it("builds a support document without inventing content", () => {
    const pack = generateResearchIntegrityExportPack({
      project,
      journalProfile: journalProfiles[2],
      researchFieldProfile: researchFieldProfiles[0],
      sourceDocuments: [],
      documentChunks: [],
      evidenceItems: [],
      auditEvents: []
    });

    expect(pack.label).toContain("not a guarantee of publication");
    expect(pack.sourceSummary.totalSources).toBe(0);
    expect(pack.evidenceSummary.totalEvidenceRows).toBe(0);
    expect(pack.unresolvedRisks.some((risk) => risk.title === "No source library records")).toBe(true);
    expect(pack.summaryText).toContain("Evidence Passport: Not generated");
  });

  it("summarizes evidence risks and review status", () => {
    const evidenceItems: EvidenceItem[] = [{
      id: "evidence-1",
      claim: "Author-entered claim.",
      sourceTitle: "Source title",
      authors: "Author",
      year: "2026",
      doiOrUrl: "",
      evidenceExcerpt: "A source excerpt entered by the author.",
      evidenceStrength: "Unsupported",
      claimType: "Direct evidence",
      needsAuthorReview: true,
      notes: ""
    }];

    const pack = generateResearchIntegrityExportPack({
      project,
      journalProfile: journalProfiles[2],
      researchFieldProfile: researchFieldProfiles[0],
      sourceDocuments: [],
      documentChunks: [],
      evidenceItems,
      auditEvents: []
    });

    expect(pack.evidenceSummary.unsupportedRows).toBe(1);
    expect(pack.evidenceSummary.rowsMissingCitationLocator).toBe(1);
    expect(pack.unresolvedRisks.some((risk) => risk.severity === "Critical" && risk.category === "Evidence")).toBe(true);
    expect(pack.summaryText).toContain("Unsupported evidence rows remain");
  });
});

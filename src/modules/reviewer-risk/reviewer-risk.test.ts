import { describe, expect, it } from "vitest";
import { researchFieldProfiles } from "@/modules/fields/profiles";
import { initialManuscriptSections } from "@/modules/projects/mock-data";
import type { EvidenceItem, ManuscriptProject } from "@/modules/core/types";
import { runReviewerRiskSimulation } from "./reviewer-risk";

const project: ManuscriptProject = {
  id: "project-risk",
  title: "Reviewer risk test",
  researchField: "Generic Academic Research",
  articleType: "Research article",
  abstractOrIdea: "",
  targetJournal: "Generic academic journal",
  journalProfileId: "generic-academic",
  keywords: [],
  status: "Integrity Review",
  createdAt: "2026-05-09T00:00:00.000Z",
  updatedAt: "2026-05-09T00:00:00.000Z"
};

describe("runReviewerRiskSimulation", () => {
  it("flags missing evidence, methods, compliance, disclosure, and source data", () => {
    const result = runReviewerRiskSimulation({
      project,
      researchFieldProfile: researchFieldProfiles[0],
      sections: initialManuscriptSections,
      evidenceItems: [],
      sourceDocuments: [],
      auditEvents: []
    });

    expect(result.reviewType).toBe("MVP deterministic reviewer risk simulation");
    expect(result.score).toBeLessThan(100);
    expect(result.risks.some((risk) => risk.category === "Evidence support risk")).toBe(true);
    expect(result.risks.some((risk) => risk.category === "Methods/reproducibility risk")).toBe(true);
    expect(result.risks.some((risk) => risk.category === "AI disclosure risk")).toBe(true);
    expect(result.scoreExplanation).toContain("not a peer-review prediction");
  });

  it("flags unsupported evidence and missing citation locators", () => {
    const evidenceItems: EvidenceItem[] = [{
      id: "evidence-1",
      claim: "Author-entered claim.",
      sourceTitle: "Source title",
      authors: "Author",
      year: "2026",
      doiOrUrl: "",
      evidenceExcerpt: "Source excerpt.",
      evidenceStrength: "Unsupported",
      claimType: "Direct evidence",
      needsAuthorReview: true,
      notes: ""
    }];

    const result = runReviewerRiskSimulation({
      project: { ...project, abstractOrIdea: "This project has a defined author-supplied objective that is long enough for the deterministic novelty rule." },
      researchFieldProfile: researchFieldProfiles[0],
      sections: initialManuscriptSections,
      evidenceItems,
      sourceDocuments: [],
      auditEvents: []
    });

    expect(result.risks.some((risk) => risk.severity === "Critical" && risk.category === "Evidence support risk")).toBe(true);
    expect(result.risks.some((risk) => risk.category === "Citation coverage risk")).toBe(true);
    expect(result.categorySummary["Evidence support risk"]).toBeGreaterThan(0);
  });
});

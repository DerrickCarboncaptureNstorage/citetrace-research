import { describe, expect, it } from "vitest";
import type { EvidenceItem, ManuscriptSection, SourceDocument } from "@/modules/core/types";
import { runDataToClaimValidation } from "./data-to-claim-validator";

const now = "2026-05-09T00:00:00.000Z";

const datasetSource: SourceDocument = {
  id: "dataset-1",
  projectId: "project-1",
  title: "Author uploaded dataset",
  authors: "Researcher A",
  year: "2026",
  doi: "",
  url: "https://example.test/dataset",
  venue: "Repository",
  sourceType: "Dataset",
  verificationStatus: "Verified",
  authorVerified: true,
  notes: "CSV dataset registered by author.",
  fileName: "dataset.csv",
  fileMimeType: "text/csv",
  ingestionStatus: "Chunked",
  chunkCount: 2,
  createdAt: now,
  updatedAt: now
};

const supportedEvidence: EvidenceItem = {
  id: "evidence-1",
  projectId: "project-1",
  claim: "The author-uploaded dataset records an increase in measured values over the study period.",
  sourceTitle: datasetSource.title,
  authors: datasetSource.authors,
  year: datasetSource.year,
  doiOrUrl: datasetSource.url,
  evidenceExcerpt: "Rows in the author-uploaded dataset provide the measured values used for this author-entered claim.",
  evidenceStrength: "Strong",
  claimType: "Author's own result",
  needsAuthorReview: false,
  notes: "Linked to Author uploaded dataset."
};

const sections: ManuscriptSection[] = [
  {
    id: "section-results",
    name: "Results",
    draftText: "",
    linkedEvidenceCount: 0,
    unsupportedClaimCount: 0,
    authorReviewStatus: "Drafted",
    lastUpdated: now
  },
  {
    id: "section-discussion",
    name: "Discussion",
    draftText: "",
    linkedEvidenceCount: 0,
    unsupportedClaimCount: 0,
    authorReviewStatus: "Drafted",
    lastUpdated: now
  },
  {
    id: "section-data",
    name: "Data availability statement",
    draftText: "The dataset is available from the author-designated repository.",
    linkedEvidenceCount: 0,
    unsupportedClaimCount: 0,
    authorReviewStatus: "Approved",
    lastUpdated: now
  }
];

describe("runDataToClaimValidation", () => {
  it("marks a complete dataset-linked evidence claim as supported", () => {
    const result = runDataToClaimValidation({
      projectId: "project-1",
      sourceDocuments: [datasetSource],
      evidenceItems: [supportedEvidence],
      sections,
      claimRiskScores: [],
      auditEvents: []
    });

    expect(result.items.some((item) => item.validationStatus === "Supported")).toBe(true);
    expect(result.statusSummary.Supported).toBeGreaterThan(0);
    expect(result.score).toBeGreaterThan(80);
  });

  it("flags measurable claims without linked dataset support as not assessable", () => {
    const result = runDataToClaimValidation({
      projectId: "project-1",
      sourceDocuments: [],
      evidenceItems: [{
        ...supportedEvidence,
        sourceTitle: "Manual source",
        doiOrUrl: "",
        notes: "",
        needsAuthorReview: true
      }],
      sections: sections.map((section) => section.name === "Data availability statement" ? { ...section, draftText: "" } : section),
      claimRiskScores: [],
      auditEvents: []
    });

    expect(result.items.some((item) => item.validationStatus === "Not Assessable")).toBe(true);
    expect(result.items.some((item) => item.evidenceBasis.includes("no dataset-like source is linked") || item.evidenceBasis.includes("no dataset-like source"))).toBe(true);
  });

  it("flags strong language without sufficient data support as contradiction risk", () => {
    const result = runDataToClaimValidation({
      projectId: "project-1",
      sourceDocuments: [],
      evidenceItems: [{
        ...supportedEvidence,
        claim: "The method proves a significant improvement in performance.",
        sourceTitle: "Manual source",
        doiOrUrl: "",
        evidenceStrength: "Moderate",
        claimType: "Inference",
        notes: ""
      }],
      sections,
      claimRiskScores: [],
      auditEvents: []
    });

    expect(result.items.some((item) => item.validationStatus === "Contradiction Risk" || item.validationStatus === "Not Assessable")).toBe(true);
    expect(result.score).toBeLessThan(100);
  });

  it("flags dataset sources that are not linked to any claim", () => {
    const result = runDataToClaimValidation({
      projectId: "project-1",
      sourceDocuments: [datasetSource],
      evidenceItems: [],
      sections,
      claimRiskScores: [],
      auditEvents: []
    });

    expect(result.items.some((item) => item.claimText.includes("Dataset source not linked"))).toBe(true);
    expect(result.statusSummary["Not Assessable"]).toBeGreaterThan(0);
  });

  it("flags result or discussion claims that are not linked to evidence", () => {
    const result = runDataToClaimValidation({
      projectId: "project-1",
      sourceDocuments: [datasetSource],
      evidenceItems: [],
      sections: sections.map((section) => section.name === "Results" ? {
        ...section,
        draftText: "The measured values increased significantly across the author-selected observation window."
      } : section),
      claimRiskScores: [],
      auditEvents: []
    });

    expect(result.items.some((item) => item.manuscriptSection === "Results")).toBe(true);
    expect(result.items.some((item) => item.recommendedAuthorAction.includes("Evidence Matrix"))).toBe(true);
  });
});

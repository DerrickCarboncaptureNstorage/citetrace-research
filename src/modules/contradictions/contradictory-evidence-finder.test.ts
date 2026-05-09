import { describe, expect, it } from "vitest";
import type { EvidenceItem, ManuscriptSection, SourceDocument } from "@/modules/core/types";
import { runContradictionReview } from "./contradictory-evidence-finder";

const now = "2026-05-09T00:00:00.000Z";

const source: SourceDocument = {
  id: "source-1",
  projectId: "project-1",
  title: "Author supplied source",
  authors: "Researcher A",
  year: "2026",
  doi: "10.0000/example",
  url: "https://example.test/source",
  venue: "Journal of Author Review",
  sourceType: "Manual",
  verificationStatus: "Verified",
  authorVerified: true,
  notes: "Author supplied metadata.",
  ingestionStatus: "Chunked",
  chunkCount: 1,
  createdAt: now,
  updatedAt: now
};

const baseEvidence: EvidenceItem = {
  id: "evidence-1",
  projectId: "project-1",
  claim: "The uploaded evidence supports a measured increase across the author-selected dataset.",
  sourceTitle: source.title,
  authors: source.authors,
  year: source.year,
  doiOrUrl: source.doi,
  evidenceExcerpt: "The author-supplied source reports the measured values used for this claim.",
  evidenceStrength: "Strong",
  claimType: "Direct evidence",
  needsAuthorReview: false,
  notes: ""
};

const sections: ManuscriptSection[] = [
  {
    id: "section-discussion",
    name: "Discussion",
    draftText: "The discussion describes the findings.",
    linkedEvidenceCount: 1,
    unsupportedClaimCount: 0,
    authorReviewStatus: "Drafted",
    lastUpdated: now
  },
  {
    id: "section-conclusion",
    name: "Conclusion",
    draftText: "The conclusion summarizes the work.",
    linkedEvidenceCount: 1,
    unsupportedClaimCount: 0,
    authorReviewStatus: "Drafted",
    lastUpdated: now
  }
];

function runWith(overrides: Partial<Parameters<typeof runContradictionReview>[0]> = {}) {
  return runContradictionReview({
    projectId: "project-1",
    evidenceItems: [baseEvidence],
    sourceDocuments: [source],
    documentChunks: [],
    contextPacket: null,
    evidenceProposals: [],
    claimRiskScores: [],
    sections,
    ...overrides
  });
}

describe("runContradictionReview", () => {
  it("flags unsupported evidence as critical weak support", () => {
    const result = runWith({
      evidenceItems: [{ ...baseEvidence, evidenceStrength: "Unsupported", needsAuthorReview: true }]
    });

    expect(result.items.some((item) => item.status === "Weak Support" && item.severity === "Critical")).toBe(true);
    expect(result.score).toBeLessThan(100);
  });

  it("flags cautionary evidence excerpt language as potential contradiction", () => {
    const result = runWith({
      evidenceItems: [{
        ...baseEvidence,
        evidenceExcerpt: "The study reports mixed evidence; however, the effect may be limited and not significant."
      }]
    });

    expect(result.items.some((item) => item.status === "Potential Contradiction")).toBe(true);
    expect(result.items.some((item) => item.evidenceBasis.includes("Cautionary excerpt terms detected"))).toBe(true);
  });

  it("flags strong claim language when evidence is not strong", () => {
    const result = runWith({
      evidenceItems: [{
        ...baseEvidence,
        claim: "The method proves a significant increase in the measured outcome.",
        evidenceStrength: "Moderate"
      }]
    });

    expect(result.items.some((item) => item.status === "Needs Balance" || item.status === "Weak Support")).toBe(true);
    expect(result.items.some((item) => item.recommendedAuthorAction.includes("Balance or soften"))).toBe(true);
  });

  it("flags inference claims with limited source diversity", () => {
    const result = runWith({
      evidenceItems: [{
        ...baseEvidence,
        claim: "The evidence implies a broader mechanism across settings.",
        claimType: "Inference"
      }]
    });

    expect(result.items.some((item) => item.evidenceBasis.includes("distinct linked source title"))).toBe(true);
    expect(result.items.some((item) => item.recommendedAuthorAction.includes("source diversity"))).toBe(true);
  });

  it("flags unlinked sources as not assessable", () => {
    const unlinkedSource = { ...source, id: "source-2", title: "Unused source", doi: "10.0000/unused" };
    const result = runWith({ sourceDocuments: [source, unlinkedSource] });

    expect(result.items.some((item) => item.status === "Not Assessable" && item.relatedClaim.includes("Source not linked"))).toBe(true);
  });

  it("flags missing limitations discussion when high-risk evidence exists", () => {
    const result = runWith({
      evidenceItems: [{ ...baseEvidence, evidenceStrength: "Weak" }],
      sections: sections.map((section) => ({
        ...section,
        draftText: section.name === "Conclusion" ? "The result confirms a strong increase." : "The discussion presents the result."
      }))
    });

    expect(result.items.some((item) => item.relatedClaim.includes("Missing limitations discussion"))).toBe(true);
    expect(result.items.some((item) => item.relatedClaim.includes("conclusion/discussion strength"))).toBe(true);
  });
});

import { describe, expect, it } from "vitest";
import type { EvidenceItem, JournalComplianceReview, ReviewerRiskSimulationResult, SourceDocument } from "@/modules/core/types";
import { scoreClaims, summarizeClaimRisks } from "./claim-risk";

const source: SourceDocument = {
  id: "source-1",
  projectId: "project-1",
  title: "Author verified source",
  authors: "Researcher A",
  year: "2026",
  doi: "10.0000/example",
  url: "",
  venue: "Journal",
  sourceType: "Manual",
  verificationStatus: "Verified",
  authorVerified: true,
  notes: "",
  ingestionStatus: "Registered",
  chunkCount: 0,
  createdAt: "2026-05-09T00:00:00.000Z",
  updatedAt: "2026-05-09T00:00:00.000Z"
};

const baseEvidence: EvidenceItem = {
  id: "evidence-1",
  projectId: "project-1",
  claim: "Author-entered claim checked against the source.",
  sourceTitle: source.title,
  authors: source.authors,
  year: source.year,
  doiOrUrl: source.doi,
  evidenceExcerpt: "This source excerpt is long enough for the deterministic scoring utility to treat it as complete metadata for the claim-level risk check. It remains author-supplied text.",
  evidenceStrength: "Strong",
  claimType: "Direct evidence",
  needsAuthorReview: false,
  notes: ""
};

describe("scoreClaims", () => {
  it("assigns low risk to complete, verified, strong evidence", () => {
    const [score] = scoreClaims({
      projectId: "project-1",
      evidenceItems: [baseEvidence],
      sourceDocuments: [source]
    });

    expect(score.score).toBeLessThan(35);
    expect(score.level).toBe("Low");
    expect(score.categories).not.toContain("Missing DOI/URL");
    expect(score.authorVerificationStatus).toBe("Author verified");
  });

  it("raises critical risk for unsupported, uncited, unverified evidence", () => {
    const [score] = scoreClaims({
      projectId: "project-1",
      evidenceItems: [{
        ...baseEvidence,
        sourceTitle: "",
        authors: "",
        year: "",
        doiOrUrl: "",
        evidenceExcerpt: "",
        evidenceStrength: "Unsupported",
        needsAuthorReview: true
      }],
      sourceDocuments: []
    });

    expect(score.level).toBe("Critical");
    expect(score.categories).toContain("Unsupported claim");
    expect(score.categories).toContain("Missing DOI/URL");
    expect(score.categories).toContain("Unverified by author");
    expect(score.categories).toContain("Source traceability gap");
  });

  it("captures inference, compliance dependency, responsible AI, and reviewer risk signals", () => {
    const complianceReview: JournalComplianceReview = {
      id: "compliance-1",
      projectId: "project-1",
      journalProfileId: "generic-academic",
      journalProfileName: "Generic academic journal",
      status: "Needs Review",
      summary: "Needs review",
      issueCount: 1,
      createdAt: "2026-05-09T00:00:00.000Z",
      updatedAt: "2026-05-09T00:00:00.000Z",
      issues: [{
        id: "issue-1",
        projectId: "project-1",
        requirementKey: "ai-disclosure",
        requirementName: "AI-use disclosure",
        status: "Missing",
        severity: "High",
        explanation: "",
        recommendedAction: "",
        profileSource: "Generic academic journal",
        resolved: false,
        createdAt: "2026-05-09T00:00:00.000Z",
        updatedAt: "2026-05-09T00:00:00.000Z"
      }]
    };
    const reviewerRiskSimulation: ReviewerRiskSimulationResult = {
      id: "reviewer-risk-1",
      projectId: "project-1",
      reviewType: "MVP deterministic reviewer risk simulation",
      score: 70,
      scoreExplanation: "",
      risks: [{
        id: "risk-1",
        riskTitle: "Overclaiming risk",
        category: "Overclaiming risk",
        severity: "High",
        explanation: "",
        evidenceBasis: "",
        recommendedAuthorAction: "",
        relatedSectionOrEvidenceId: baseEvidence.id
      }],
      severitySummary: { Critical: 0, High: 1, Medium: 0, Low: 0 },
      categorySummary: {
        "Novelty risk": 0,
        "Evidence support risk": 0,
        "Citation coverage risk": 0,
        "Methods/reproducibility risk": 0,
        "Journal fit risk": 0,
        "Ethics/compliance risk": 0,
        "AI disclosure risk": 0,
        "Data availability risk": 0,
        "Overclaiming risk": 1,
        "Weak discussion/limitations risk": 0,
        "Reviewer 2 challenge risk": 0
      },
      createdAt: "2026-05-09T00:00:00.000Z"
    };

    const [score] = scoreClaims({
      projectId: "project-1",
      evidenceItems: [{ ...baseEvidence, claimType: "Inference", notes: "Evidence Agent draft from RAG." }],
      sourceDocuments: [source],
      complianceReview,
      reviewerRiskSimulation
    });

    expect(score.categories).toContain("Inference risk");
    expect(score.categories).toContain("Journal compliance dependency");
    expect(score.categories).toContain("Responsible AI review gap");
    expect(score.categories).toContain("Overclaiming risk");
    expect(score.linkedSourceMetadata.retrievalSource).toBe("RAG");
  });

  it("summarizes level counts and highest-risk claims", () => {
    const scores = scoreClaims({
      projectId: "project-1",
      evidenceItems: [
        baseEvidence,
        { ...baseEvidence, id: "evidence-2", doiOrUrl: "", evidenceStrength: "Unsupported", needsAuthorReview: true }
      ],
      sourceDocuments: [source]
    });
    const summary = summarizeClaimRisks(scores);

    expect(summary.totalClaims).toBe(2);
    expect(summary.highestRiskClaims[0].evidenceItemId).toBe("evidence-2");
    expect(summary.averageScore).toBeGreaterThan(0);
  });
});

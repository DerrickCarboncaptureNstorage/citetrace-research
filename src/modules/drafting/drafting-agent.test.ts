import { describe, expect, it } from "vitest";
import type { ClaimRiskScore, ContradictionReviewResult, DataValidationResult, EvidenceItem, ManuscriptProject, SourceDocument } from "@/modules/core/types";
import { evaluateDraftReadiness, runDraftingAgent } from "./drafting-agent";

const now = "2026-05-09T00:00:00.000Z";

const project: ManuscriptProject = {
  id: "project-1",
  userId: "user-1",
  title: "Author reviewed evidence study",
  researchField: "Generic Academic Research",
  articleType: "Research article",
  abstractOrIdea: "Author-entered objective for an evidence-grounded manuscript.",
  targetJournal: "Generic academic journal",
  journalProfileId: "generic-academic",
  keywords: ["evidence"],
  status: "Drafting",
  createdAt: now,
  updatedAt: now
};

const source: SourceDocument = {
  id: "source-1",
  projectId: project.id,
  userId: project.userId,
  title: "Author verified source",
  authors: "Researcher A",
  year: "2026",
  doi: "10.0000/example",
  url: "https://example.test/source",
  venue: "Journal",
  sourceType: "Manual",
  verificationStatus: "Verified",
  authorVerified: true,
  notes: "Author verified source metadata.",
  ingestionStatus: "Chunked",
  chunkCount: 1,
  createdAt: now,
  updatedAt: now
};

const approvedEvidence: EvidenceItem = {
  id: "evidence-1",
  projectId: project.id,
  userId: project.userId,
  claim: "The author-approved source supports the scoped manuscript claim.",
  sourceTitle: source.title,
  authors: source.authors,
  year: source.year,
  doiOrUrl: source.doi,
  evidenceExcerpt: "The author-approved excerpt supports the scoped claim.",
  evidenceStrength: "Strong",
  claimType: "Direct evidence",
  needsAuthorReview: false,
  notes: ""
};

function input(overrides: Partial<Parameters<typeof runDraftingAgent>[0]> = {}) {
  return {
    project,
    section: "Abstract draft" as const,
    evidenceItems: [approvedEvidence],
    sourceDocuments: [source],
    claimRiskScores: [],
    authorNotes: "",
    ...overrides
  };
}

describe("runDraftingAgent", () => {
  it("refuses to draft when no approved evidence exists", async () => {
    const result = await runDraftingAgent(input({ evidenceItems: [] }));

    expect(result.status).toBe("Refused");
    expect(result.readinessChecklist.some((item) => item.id === "approved-evidence" && item.status === "Blocked")).toBe(true);
    expect(result.draftText).toBe("");
  });

  it("does not use unsupported evidence silently", async () => {
    const result = await runDraftingAgent(input({
      evidenceItems: [{ ...approvedEvidence, id: "unsupported-1", evidenceStrength: "Unsupported" }]
    }));

    expect(result.status).toBe("Refused");
    expect(result.evidenceIds).toEqual([]);
    expect(result.warnings.some((warning) => warning.includes("unsupported evidence"))).toBe(true);
  });

  it("returns a safe not-configured placeholder when approved evidence exists but no provider is configured", async () => {
    const result = await runDraftingAgent(input());

    expect(result.status).toBe("Refused");
    expect(result.providerStatus).toBe("Not configured");
    expect(result.draftText).toContain("Draft text — author review required.");
    expect(result.draftText).toContain("Drafting is not enabled");
    expect(result.draftText).toContain(approvedEvidence.id);
  });

  it("marks provider-backed draft outputs as Needs Review and preserves evidence markers", async () => {
    const result = await runDraftingAgent(input(), {
      name: "test provider",
      isConfigured: () => true,
      generate: async () => ({
        text: `Draft text — author review required.\n\nThis sentence is grounded in evidence ${approvedEvidence.id}.`,
        message: "test generation"
      })
    });

    expect(result.status).toBe("Needs Review");
    expect(result.draftText).toContain("Draft text — author review required.");
    expect(result.draftText).toContain(approvedEvidence.id);
  });

  it("warns about weak evidence, missing DOI/URL, high claim risk, data risk, and contradiction risk", async () => {
    const claimRisk: ClaimRiskScore = {
      id: "risk-1",
      projectId: project.id,
      evidenceItemId: approvedEvidence.id,
      claimText: approvedEvidence.claim,
      score: 88,
      level: "High",
      categories: ["Weak evidence"],
      riskExplanation: "High risk.",
      evidenceBasis: "Weak evidence.",
      recommendedAuthorAction: "Review claim.",
      authorVerificationStatus: "Author verified",
      linkedSourceMetadata: { sourceTitle: source.title, authors: source.authors, year: source.year, doiOrUrl: "", retrievalSource: "Manual" },
      createdAt: now
    };
    const dataValidationResult: DataValidationResult = {
      id: "data-1",
      projectId: project.id,
      reviewType: "MVP deterministic data-to-claim validation",
      score: 50,
      scoreExplanation: "Risk.",
      items: [{
        id: "data-item-1",
        projectId: project.id,
        evidenceItemId: approvedEvidence.id,
        claimText: approvedEvidence.claim,
        validationStatus: "Contradiction Risk",
        severity: "High",
        explanation: "Risk.",
        evidenceBasis: "Risk.",
        recommendedAuthorAction: "Review data.",
        authorVerificationStatus: "Author verified",
        createdAt: now
      }],
      statusSummary: { Supported: 0, "Needs Review": 0, Unsupported: 0, "Not Assessable": 0, "Contradiction Risk": 1 },
      severitySummary: { Critical: 0, High: 1, Medium: 0, Low: 0 },
      createdAt: now
    };
    const contradictionReview: ContradictionReviewResult = {
      id: "contradiction-1",
      projectId: project.id,
      reviewType: "MVP deterministic contradiction-risk review",
      score: 50,
      scoreExplanation: "Risk.",
      items: [{
        id: "contradiction-item-1",
        projectId: project.id,
        evidenceItemId: approvedEvidence.id,
        relatedClaim: approvedEvidence.claim,
        status: "Potential Contradiction",
        severity: "High",
        explanation: "Risk.",
        evidenceBasis: "Risk.",
        recommendedAuthorAction: "Review contradiction.",
        authorVerificationStatus: "Author verified",
        createdAt: now
      }],
      statusSummary: { "No Issue Detected": 0, "Needs Balance": 0, "Potential Contradiction": 1, "Weak Support": 0, "Not Assessable": 0 },
      severitySummary: { Critical: 0, High: 1, Medium: 0, Low: 0 },
      createdAt: now
    };

    const readiness = evaluateDraftReadiness(input({
      evidenceItems: [{ ...approvedEvidence, evidenceStrength: "Weak", doiOrUrl: "" }],
      claimRiskScores: [claimRisk],
      dataValidationResult,
      contradictionReview
    }));

    expect(readiness.filter((item) => item.status === "Warning").length).toBeGreaterThanOrEqual(4);
  });
});

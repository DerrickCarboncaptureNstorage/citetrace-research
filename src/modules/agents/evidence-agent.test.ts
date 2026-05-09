import { describe, expect, it } from "vitest";
import type { RetrievalMatch } from "@/modules/core/types";
import { createEvidenceProposalFromMatch, proposalToEvidenceItem, validateEvidenceProposal } from "./evidence-agent";

function match(overrides: Partial<RetrievalMatch> = {}): RetrievalMatch {
  return {
    chunk: {
      id: "chunk-1",
      sourceDocumentId: "source-1",
      projectId: "project-1",
      chunkIndex: 0,
      content: "Carbon storage monitoring evidence is described with site-specific measurements and author supplied interpretation. The excerpt is used only as a source-grounded proposal.",
      embeddingStatus: "Embedded",
      metadata: {},
      createdAt: "2026-05-09T00:00:00.000Z"
    },
    source: {
      id: "source-1",
      title: "Monitoring study",
      authors: "Author A",
      year: "2025",
      doi: "10.0000/example",
      url: "",
      venue: "Journal",
      sourceType: "Manual",
      verificationStatus: "Needs Review",
      authorVerified: false
    },
    score: 0.7,
    matchType: "hybrid",
    evidenceExcerpt: "Carbon storage monitoring evidence is described with site-specific measurements and author supplied interpretation. The excerpt is used only as a source-grounded proposal with sufficient context for review.",
    ...overrides
  };
}

describe("Evidence Agent proposal safeguards", () => {
  it("creates draft unverified proposals from retrieved chunks", () => {
    const result = createEvidenceProposalFromMatch("project-1", match());

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.proposal.status).toBe("Draft");
      expect(result.proposal.authorVerified).toBe(false);
      expect(result.proposal.needsAuthorReview).toBe(true);
      expect(result.proposal.proposedClaim).toContain("Carbon storage monitoring evidence");
    }
  });

  it("rejects proposals with no source metadata", () => {
    const result = createEvidenceProposalFromMatch("project-1", match({ source: { ...match().source, title: "" } }));

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toContain("no source metadata");
    }
  });

  it("rejects proposals with no evidence excerpt", () => {
    const empty = match({ evidenceExcerpt: "", chunk: { ...match().chunk, content: "" } });
    const result = createEvidenceProposalFromMatch("project-1", empty);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toContain("no evidence excerpt");
    }
  });

  it("marks missing DOI or short excerpts as weak and requiring review", () => {
    const result = createEvidenceProposalFromMatch("project-1", match({
      source: { ...match().source, doi: "", url: "" },
      evidenceExcerpt: "Short excerpt.",
      score: 0.1
    }));

    expect(result.ok).toBe(true);
    if (result.ok) {
      const validation = validateEvidenceProposal(result.proposal);
      expect(validation.normalized.evidenceStrength).toBe("Weak");
      expect(validation.normalized.needsAuthorReview).toBe(true);
      expect(validation.warnings.join(" ")).toContain("DOI/URL is missing");
    }
  });

  it("converts accepted proposals into unapproved evidence matrix rows", () => {
    const result = createEvidenceProposalFromMatch("project-1", match());
    expect(result.ok).toBe(true);
    if (result.ok) {
      const item = proposalToEvidenceItem(result.proposal);
      expect(item.needsAuthorReview).toBe(true);
      expect(item.notes).toContain("not an approved manuscript claim");
      expect(item.sourceTitle).toBe("Monitoring study");
    }
  });
});

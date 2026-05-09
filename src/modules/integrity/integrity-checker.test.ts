import { describe, expect, it } from "vitest";
import { buildJournalChecklist } from "@/modules/journals/checklist";
import { journalProfiles } from "@/modules/journals/profiles";
import { initialEvidenceItems, initialManuscriptSections } from "@/modules/projects/mock-data";
import { runDeterministicIntegrityReview, runIntegrityAgentReview } from "./integrity-checker";

describe("runDeterministicIntegrityReview", () => {
  it("flags unsupported evidence and missing required sections", () => {
    const checklist = buildJournalChecklist(journalProfiles[0], initialManuscriptSections);
    const issues = runDeterministicIntegrityReview({
      evidenceItems: initialEvidenceItems,
      sections: initialManuscriptSections,
      checklistItems: checklist
    });

    expect(issues.some((issue) => issue.issueTitle === "Unsupported evidence row")).toBe(true);
    expect(issues.some((issue) => issue.issueTitle === "Missing AI-use disclosure")).toBe(true);
  });

  it("produces a scored categorized deterministic review", () => {
    const checklist = buildJournalChecklist(journalProfiles[0], initialManuscriptSections);
    const review = runIntegrityAgentReview({
      projectId: "project-1",
      evidenceItems: initialEvidenceItems,
      sections: initialManuscriptSections,
      checklistItems: checklist,
      complianceReview: {
        id: "review-1",
        projectId: "project-1",
        journalProfileId: "elsevier-style",
        journalProfileName: "Elsevier-style journal",
        status: "Missing",
        summary: "Missing items",
        issueCount: 1,
        createdAt: "2026-05-09T00:00:00.000Z",
        updatedAt: "2026-05-09T00:00:00.000Z",
        issues: [{
          id: "compliance-1",
          requirementKey: "ai-use-disclosure",
          requirementName: "AI-use disclosure statement",
          status: "Missing",
          severity: "High",
          explanation: "Missing AI disclosure.",
          recommendedAction: "Add AI-use disclosure.",
          profileSource: "Elsevier-style journal",
          resolved: false,
          createdAt: "2026-05-09T00:00:00.000Z",
          updatedAt: "2026-05-09T00:00:00.000Z"
        }]
      },
      auditEvents: []
    });

    expect(review.score).toBeLessThan(100);
    expect(review.severitySummary.Critical).toBeGreaterThan(0);
    expect(review.categorySummary["Journal Compliance"]).toBeGreaterThan(0);
    expect(review.scoreExplanation).toContain("not a peer-review prediction");
  });

  it("flags agent-assisted evidence that is not marked for author review", () => {
    const checklist = buildJournalChecklist(journalProfiles[2], []);
    const review = runIntegrityAgentReview({
      evidenceItems: [{
        id: "evidence-agent-row",
        claim: "Proposed statement",
        sourceTitle: "Source",
        authors: "Author",
        year: "2025",
        doiOrUrl: "https://example.com",
        evidenceExcerpt: "Excerpt",
        evidenceStrength: "Moderate",
        claimType: "Direct evidence",
        needsAuthorReview: false,
        notes: "Evidence Agent draft from RAG."
      }],
      sections: [],
      checklistItems: checklist
    });

    expect(review.issues.some((issue) => issue.category === "Responsible AI" && issue.severity === "Critical")).toBe(true);
  });
});

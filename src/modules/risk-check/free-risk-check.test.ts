import { describe, expect, it } from "vitest";
import { runFreeManuscriptRiskCheck } from "./free-risk-check";

describe("runFreeManuscriptRiskCheck", () => {
  it("flags missing methods, disclosure, references, and strong unsupported language", () => {
    const result = runFreeManuscriptRiskCheck({
      title: "Demo manuscript",
      abstractText: "This paper proves that the proposed approach significantly improves outcomes.",
      manuscriptExcerpt: "The conclusion confirms broad impact without a reference list.",
      researchCategory: "Social Sciences",
      targetJournalStyle: "generic-academic"
    });

    expect(result.score).toBeLessThan(80);
    expect(result.issues.map((issue) => issue.id)).toContain("missing-method");
    expect(result.issues.map((issue) => issue.id)).toContain("missing-ai-disclosure");
    expect(result.issues.map((issue) => issue.id)).toContain("unsupported-strong-claims");
    expect(result.explanation).toContain("not a peer-review prediction");
  });

  it("does not invent missing citations or claims", () => {
    const result = runFreeManuscriptRiskCheck({
      title: "Plain draft",
      abstractText: "This study aims to evaluate a method using author-provided data and analysis.",
      manuscriptExcerpt: "Data availability: data are available from the author repository. AI-use disclosure: language editing support was reviewed by the author. References\n[1] Raw placeholder reference text supplied by the author.",
      researchCategory: "Engineering & Technology",
      targetJournalStyle: "generic-academic"
    });

    expect(result.issues.every((issue) => !issue.explanation.includes("invented"))).toBe(true);
    expect(result.checklistGaps.every((item) => item.status === "Missing")).toBe(true);
  });
});

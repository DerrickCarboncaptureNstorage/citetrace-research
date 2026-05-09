import { describe, expect, it } from "vitest";
import { defaultAiDisclosureAnswers, deriveAiDisclosureStatus, generateAiUseDisclosureStatement, getAiUseLabels } from "./ai-disclosure";

describe("AI-use disclosure generation", () => {
  it("generates a no-AI statement from negative answers only", () => {
    const result = generateAiUseDisclosureStatement(defaultAiDisclosureAnswers);

    expect(result.statement).toContain("AI tools were not used");
    expect(result.statement).toContain("based only on the completed ScholaSeal questionnaire");
    expect(result.warnings).toContain("This disclosure must be reviewed by the author before submission.");
  });

  it("lists only selected AI uses and marks incomplete review as needs review", () => {
    const answers = {
      ...defaultAiDisclosureAnswers,
      literatureSearch: true,
      evidenceExtraction: true,
      languageEditing: true
    };
    const result = generateAiUseDisclosureStatement(answers);

    expect(getAiUseLabels(answers)).toEqual(["literature search", "evidence extraction", "language editing"]);
    expect(result.statement).toContain("literature search, evidence extraction, and language editing");
    expect(result.statement).not.toContain("manuscript drafting,");
    expect(deriveAiDisclosureStatus(answers)).toBe("Needs Review");
  });

  it("keeps approved status when author explicitly approves", () => {
    const answers = {
      ...defaultAiDisclosureAnswers,
      sourceSummarisation: true,
      humanReviewCompleted: true,
      outputsVerifiedByAuthor: true
    };

    expect(deriveAiDisclosureStatus(answers, "Approved")).toBe("Approved");
  });
});

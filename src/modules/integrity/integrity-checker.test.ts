import { describe, expect, it } from "vitest";
import { buildJournalChecklist } from "@/modules/journals/checklist";
import { journalProfiles } from "@/modules/journals/profiles";
import { initialEvidenceItems, initialManuscriptSections } from "@/modules/projects/mock-data";
import { runDeterministicIntegrityReview } from "./integrity-checker";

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
});

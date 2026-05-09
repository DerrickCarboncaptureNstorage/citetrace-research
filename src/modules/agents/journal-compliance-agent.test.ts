import { describe, expect, it } from "vitest";
import type { ManuscriptSection } from "@/modules/core/types";
import { getJournalProfile } from "@/modules/journals/profiles";
import { runJournalComplianceAgent } from "./journal-compliance-agent";

const now = "2026-05-09T00:00:00.000Z";

function section(name: string, draftText = ""): ManuscriptSection {
  return {
    id: name,
    name,
    draftText,
    linkedEvidenceCount: 0,
    unsupportedClaimCount: 0,
    authorReviewStatus: draftText ? "Needs Review" : "Not started",
    lastUpdated: now
  };
}

describe("Journal Compliance Agent", () => {
  it("flags required declarations and AI-use disclosure when missing", () => {
    const result = runJournalComplianceAgent({
      projectId: "project-1",
      profile: getJournalProfile("elsevier-style"),
      sections: [
        section("Title", "A title"),
        section("Abstract", "An abstract"),
        section("Introduction", "Intro"),
        section("References", "References")
      ]
    });

    expect(result.status).toBe("completed");
    const issues = result.data?.issues ?? [];
    expect(issues.find((issue) => issue.requirementKey === "ai-use-disclosure")?.status).toBe("Missing");
    expect(issues.find((issue) => issue.requirementKey === "competing-interests")?.severity).toBe("High");
    expect(result.data?.status).toBe("Missing");
  });

  it("marks optional starter-profile requirements as not applicable", () => {
    const result = runJournalComplianceAgent({
      projectId: "project-1",
      profile: getJournalProfile("generic-academic"),
      sections: []
    });

    const graphicalAbstract = result.data?.issues.find((issue) => issue.requirementKey === "graphical-abstract");
    expect(graphicalAbstract?.status).toBe("Not Applicable");
    expect(graphicalAbstract?.resolved).toBe(true);
  });

  it("marks present required sections as needs review instead of complete", () => {
    const result = runJournalComplianceAgent({
      projectId: "project-1",
      profile: getJournalProfile("springer-nature-style"),
      sections: [
        section("AI-use disclosure", "AI assistance was used for language support and reviewed by the authors."),
        section("Data availability statement", "Data are available on request."),
        section("Declaration of competing interests", "No competing interests."),
        section("Funding statement", "No external funding."),
        section("Ethics statement", "Not applicable."),
        section("References", "References")
      ]
    });

    const aiUse = result.data?.issues.find((issue) => issue.requirementKey === "ai-use-disclosure");
    const ethics = result.data?.issues.find((issue) => issue.requirementKey === "ethics");
    expect(aiUse?.status).toBe("Needs Review");
    expect(ethics?.status).toBe("Needs Review");
  });
});

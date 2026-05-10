import { describe, expect, it } from "vitest";
import type { AiUseDisclosureRecord, ManuscriptSection } from "@/modules/core/types";
import { journalDatabaseRecords } from "@/modules/journals/database";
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

function approvedDisclosure(): AiUseDisclosureRecord {
  return {
    id: "disclosure-1",
    projectId: "project-1",
    status: "Approved",
    answers: {
      literatureSearch: false,
      sourceSummarisation: true,
      evidenceExtraction: true,
      manuscriptDrafting: false,
      languageEditing: true,
      dataAnalysis: false,
      figuresTables: false,
      humanReviewCompleted: true,
      outputsVerifiedByAuthor: true
    },
    draftStatement: "Author-reviewed AI-use disclosure.",
    warnings: [],
    createdAt: now,
    updatedAt: now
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

  it("links approved AI disclosure records to the AI-use compliance issue", () => {
    const result = runJournalComplianceAgent({
      projectId: "project-1",
      profile: getJournalProfile("elsevier-style"),
      sections: [],
      aiDisclosure: approvedDisclosure()
    });

    const aiUse = result.data?.issues.find((issue) => issue.requirementKey === "ai-use-disclosure");
    expect(aiUse?.status).toBe("Complete");
    expect(aiUse?.resolved).toBe(true);
    expect(aiUse?.recommendedAction).toContain("current AI-use disclosure instructions");
  });

  it("uses selected journal database records with source verification metadata", () => {
    const journalRecord = journalDatabaseRecords.find((record) => record.publisherName === "PLOS") ?? journalDatabaseRecords[0];
    const result = runJournalComplianceAgent({
      projectId: "project-1",
      profile: getJournalProfile("generic-academic"),
      journalRecord,
      sections: []
    });

    const references = result.data?.issues.find((issue) => issue.requirementKey === "references");
    expect(result.data?.journalProfileName).toBe(journalRecord.name);
    expect(result.data?.summary).toContain("author confirmation");
    expect(references?.sourceUrl).toBe(journalRecord.authorGuidelinesUrl);
    expect(references?.verificationStatus).toBe("Needs Author Confirmation");
  });
});

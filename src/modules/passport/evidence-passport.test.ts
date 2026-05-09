import { describe, expect, it } from "vitest";
import { journalProfiles } from "@/modules/journals/profiles";
import { researchFieldProfiles } from "@/modules/fields/profiles";
import type { EvidenceItem, ManuscriptProject } from "@/modules/core/types";
import { generateEvidencePassport } from "./evidence-passport";

const project: ManuscriptProject = {
  id: "project-passport",
  title: "Traceable manuscript",
  researchField: "Generic Academic Research",
  articleType: "Research article",
  abstractOrIdea: "Author-owned project concept.",
  targetJournal: "Generic academic journal",
  journalProfileId: "generic-academic",
  keywords: ["traceability"],
  status: "Integrity Review",
  createdAt: "2026-05-09T00:00:00.000Z",
  updatedAt: "2026-05-09T00:00:00.000Z"
};

describe("generateEvidencePassport", () => {
  it("marks a project with no evidence as missing evidence", () => {
    const passport = generateEvidencePassport({
      project,
      journalProfile: journalProfiles[2],
      researchFieldProfile: researchFieldProfiles[0],
      sourceDocuments: [],
      documentChunks: [],
      evidenceItems: [],
      auditEvents: []
    });

    expect(passport.status).toBe("Missing Evidence");
    expect(passport.scores.citationCoverage).toBe(0);
    expect(passport.warnings).toContain("No evidence rows are available for passport generation.");
  });

  it("summarizes weak, unverified, and uncited evidence for author review", () => {
    const evidenceItems: EvidenceItem[] = [{
      id: "evidence-1",
      claim: "Author-entered claim from a retrieved excerpt.",
      sourceTitle: "Verified source title",
      authors: "Researcher A",
      year: "2026",
      doiOrUrl: "",
      evidenceExcerpt: "A source excerpt entered by the author.",
      evidenceStrength: "Weak",
      claimType: "Background",
      needsAuthorReview: true,
      notes: "Evidence Agent draft from RAG."
    }];

    const passport = generateEvidencePassport({
      project,
      journalProfile: journalProfiles[2],
      researchFieldProfile: researchFieldProfiles[0],
      sourceDocuments: [{
        id: "source-1",
        projectId: project.id,
        title: "Verified source title",
        authors: "Researcher A",
        year: "2026",
        doi: "",
        url: "",
        venue: "",
        sourceType: "Manual",
        verificationStatus: "Needs Review",
        authorVerified: false,
        notes: "",
        ingestionStatus: "Registered",
        chunkCount: 0,
        createdAt: "2026-05-09T00:00:00.000Z",
        updatedAt: "2026-05-09T00:00:00.000Z"
      }],
      documentChunks: [],
      evidenceItems,
      auditEvents: []
    });

    expect(passport.status).toBe("Needs Review");
    expect(passport.evidenceRows[0].retrievalSource).toBe("RAG");
    expect(passport.evidenceRows[0].reviewStatus).toBe("Needs Review");
    expect(passport.scores.citationCoverage).toBe(0);
    expect(passport.scores.authorVerificationCoverage).toBe(0);
    expect(passport.warnings).toContain("One or more evidence rows are missing a DOI or URL.");
  });
});

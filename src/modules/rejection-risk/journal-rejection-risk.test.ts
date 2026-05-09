import { describe, expect, it } from "vitest";
import type {
  AiUseDisclosureRecord,
  ClaimRiskScore,
  ContradictionReviewResult,
  DataValidationResult,
  EvidenceItem,
  EvidencePassport,
  JournalComplianceReview,
  ManuscriptProject,
  ManuscriptSection,
  ReproducibilityReviewResult,
  ReviewerRiskSimulationResult,
  SourceDocument
} from "@/modules/core/types";
import { researchFieldProfiles } from "@/modules/fields/profiles";
import { journalProfiles } from "@/modules/journals/profiles";
import { runJournalRejectionRiskMap } from "./journal-rejection-risk";

const now = "2026-05-09T00:00:00.000Z";
const project: ManuscriptProject = {
  id: "project-1",
  userId: "user-1",
  title: "Author reviewed manuscript",
  researchField: "Generic Academic Research",
  articleType: "Research article",
  abstractOrIdea: "A concise project idea.",
  targetJournal: "Generic academic journal",
  journalProfileId: "generic-academic",
  keywords: ["integrity"],
  status: "Drafting",
  createdAt: now,
  updatedAt: now
};

const sections: ManuscriptSection[] = [
  section("Title", "Author reviewed manuscript"),
  section("Abstract", ""),
  section("Introduction", ""),
  section("Methods", ""),
  section("Results", ""),
  section("Discussion", ""),
  section("Conclusion", ""),
  section("References", ""),
  section("AI-use disclosure", ""),
  section("Data availability statement", ""),
  section("Declaration of competing interests", ""),
  section("Funding statement", "")
];

const source: SourceDocument = {
  id: "source-1",
  projectId: project.id,
  userId: project.userId,
  title: "Author supplied source",
  authors: "Researcher A",
  year: "2026",
  doi: "",
  url: "",
  venue: "Journal",
  sourceType: "Manual",
  verificationStatus: "Needs Review",
  authorVerified: false,
  notes: "",
  ingestionStatus: "Registered",
  chunkCount: 0,
  createdAt: now,
  updatedAt: now
};

const evidence: EvidenceItem = {
  id: "evidence-1",
  projectId: project.id,
  userId: project.userId,
  claim: "The result proves a significant improvement.",
  sourceTitle: source.title,
  authors: source.authors,
  year: source.year,
  doiOrUrl: "",
  evidenceExcerpt: "The source may show limited support.",
  evidenceStrength: "Unsupported",
  claimType: "Inference",
  needsAuthorReview: true,
  notes: ""
};

function section(name: string, draftText: string): ManuscriptSection {
  return {
    id: `section-${name.toLowerCase().replace(/\W+/g, "-")}`,
    projectId: project.id,
    userId: project.userId,
    name,
    draftText,
    linkedEvidenceCount: draftText ? 1 : 0,
    unsupportedClaimCount: 0,
    authorReviewStatus: draftText ? "Drafted" : "Not started",
    lastUpdated: now
  };
}

function run(overrides: Partial<Parameters<typeof runJournalRejectionRiskMap>[0]> = {}) {
  return runJournalRejectionRiskMap({
    project,
    journalProfile: journalProfiles[2],
    researchFieldProfile: researchFieldProfiles[0],
    sections,
    evidenceItems: [evidence],
    sourceDocuments: [source],
    claimRiskScores: [],
    auditEvents: [],
    ...overrides
  });
}

describe("runJournalRejectionRiskMap", () => {
  it("flags missing compliance, declarations, sections, evidence, traceability, and export readiness", () => {
    const result = run();

    expect(result.items.some((item) => item.riskCategory === "Missing required sections")).toBe(true);
    expect(result.items.some((item) => item.riskCategory === "Missing AI-use disclosure")).toBe(true);
    expect(result.items.some((item) => item.riskCategory === "Weak or unsupported evidence" && item.severity === "Critical")).toBe(true);
    expect(result.items.some((item) => item.riskCategory === "Poor source traceability")).toBe(true);
    expect(result.items.some((item) => item.riskCategory === "Incomplete Export Pack")).toBe(true);
    expect(result.score).toBeLessThan(70);
  });

  it("includes high claim-risk concentration, data validation gaps, and contradiction risks", () => {
    const claimRisk: ClaimRiskScore = {
      id: "claim-risk-1",
      projectId: project.id,
      evidenceItemId: evidence.id,
      claimText: evidence.claim,
      score: 92,
      level: "Critical",
      categories: ["Unsupported claim", "Missing DOI/URL"],
      riskExplanation: "Critical deterministic claim risk.",
      evidenceBasis: "Unsupported evidence and missing DOI/URL.",
      recommendedAuthorAction: "Resolve before submission.",
      authorVerificationStatus: "Needs Review",
      linkedSourceMetadata: {
        sourceTitle: evidence.sourceTitle,
        authors: evidence.authors,
        year: evidence.year,
        doiOrUrl: evidence.doiOrUrl,
        retrievalSource: "Manual"
      },
      createdAt: now
    };
    const dataValidation: DataValidationResult = {
      id: "data-validation-1",
      projectId: project.id,
      reviewType: "MVP deterministic data-to-claim validation",
      score: 45,
      scoreExplanation: "Data gaps remain.",
      items: [{
        id: "data-item-1",
        projectId: project.id,
        evidenceItemId: evidence.id,
        claimText: evidence.claim,
        validationStatus: "Contradiction Risk",
        severity: "High",
        explanation: "Strong language without linked data.",
        evidenceBasis: "Existing evidence row only.",
        recommendedAuthorAction: "Review data support.",
        authorVerificationStatus: "Needs Review",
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
      score: 60,
      scoreExplanation: "Contradiction risk remains.",
      items: [{
        id: "contradiction-item-1",
        projectId: project.id,
        evidenceItemId: evidence.id,
        relatedClaim: evidence.claim,
        status: "Potential Contradiction",
        severity: "High",
        explanation: "Cautionary language detected.",
        evidenceBasis: "Existing excerpt contains cautionary terms.",
        recommendedAuthorAction: "Balance the claim.",
        authorVerificationStatus: "Needs Review",
        createdAt: now
      }],
      statusSummary: { "No Issue Detected": 0, "Needs Balance": 0, "Potential Contradiction": 1, "Weak Support": 0, "Not Assessable": 0 },
      severitySummary: { Critical: 0, High: 1, Medium: 0, Low: 0 },
      createdAt: now
    };

    const result = run({ claimRiskScores: [claimRisk], dataValidationResult: dataValidation, contradictionReview });

    expect(result.items.some((item) => item.riskCategory === "High claim-risk concentration")).toBe(true);
    expect(result.items.some((item) => item.riskCategory === "Data-to-claim validation gaps")).toBe(true);
    expect(result.items.some((item) => item.riskCategory === "Contradictory evidence not addressed")).toBe(true);
  });

  it("flags unresolved reproducibility, reviewer risk, passport, and compliance findings", () => {
    const complianceReview: JournalComplianceReview = {
      id: "compliance-1",
      projectId: project.id,
      journalProfileId: "generic-academic",
      journalProfileName: "Generic academic journal",
      status: "Needs Review",
      summary: "Compliance items remain.",
      issueCount: 1,
      createdAt: now,
      updatedAt: now,
      issues: [{
        id: "issue-1",
        projectId: project.id,
        requirementKey: "references",
        requirementName: "References section",
        status: "Missing",
        severity: "High",
        explanation: "References are missing.",
        recommendedAction: "Add references.",
        profileSource: "Generic academic journal",
        resolved: false,
        createdAt: now,
        updatedAt: now
      }]
    };
    const reproducibilityReview: ReproducibilityReviewResult = {
      id: "repro-1",
      projectId: project.id,
      reviewType: "MVP deterministic methods reproducibility review",
      status: "Missing Critical Detail",
      score: 35,
      scoreExplanation: "Methods are incomplete.",
      issues: [],
      checklist: [],
      fieldProfileChecks: [],
      severitySummary: { Critical: 0, High: 0, Medium: 0, Low: 0 },
      categorySummary: {
        Methods: 0,
        "Data Sources": 0,
        "Sample/Data Size": 0,
        "Software/Tools": 0,
        "Parameters/Settings": 0,
        "Models/Assumptions": 0,
        "Experimental Protocol": 0,
        "Statistical Methods": 0,
        "Code Availability": 0,
        "Data Availability": 0,
        "Uncertainty/Limitations": 0,
        "Ethics/Approval": 0,
        "Field Profile": 0
      },
      createdAt: now
    };
    const reviewerRiskSimulation: ReviewerRiskSimulationResult = {
      id: "reviewer-1",
      projectId: project.id,
      reviewType: "MVP deterministic reviewer risk simulation",
      score: 50,
      scoreExplanation: "Reviewer risks remain.",
      risks: [{ id: "risk-1", riskTitle: "Evidence risk", category: "Evidence support risk", severity: "High", explanation: "Risk.", evidenceBasis: "Weak evidence.", recommendedAuthorAction: "Fix evidence." }],
      severitySummary: { Critical: 0, High: 1, Medium: 0, Low: 0 },
      categorySummary: {
        "Novelty risk": 0,
        "Evidence support risk": 1,
        "Citation coverage risk": 0,
        "Methods/reproducibility risk": 0,
        "Journal fit risk": 0,
        "Ethics/compliance risk": 0,
        "AI disclosure risk": 0,
        "Data availability risk": 0,
        "Overclaiming risk": 0,
        "Weak discussion/limitations risk": 0,
        "Reviewer 2 challenge risk": 0
      },
      createdAt: now
    };
    const evidencePassport: EvidencePassport = {
      id: "passport-1",
      projectId: project.id,
      status: "Needs Review",
      exportAudience: "Research integrity audit",
      scores: { citationCoverage: 50, authorVerificationCoverage: 40, unsupportedClaimRisk: 10, journalComplianceCompleteness: 20, sourceTraceabilityCompleteness: 50 },
      scoreExplanation: "Passport needs review.",
      generatedAt: now,
      projectDetails: project,
      journalProfileName: "Generic academic journal",
      researchFieldProfileName: "Generic Academic Research",
      sourceSummary: { totalSources: 1, verifiedSources: 0, sourcesNeedingReview: 1, chunkCount: 0 },
      evidenceRows: [],
      contextPacketSummaries: [],
      proposalSummary: { accepted: 0, rejected: 0, draft: 0 },
      complianceSummary: { status: "Needs Review", issueCount: 1, unresolvedIssueCount: 1 },
      aiDisclosureSummary: { status: "Needs Review", usedFor: [], humanReviewCompleted: false, outputsVerifiedByAuthor: false },
      integritySummary: { issueCount: 1, criticalOrHighIssueCount: 1 },
      auditLogSummary: { eventCount: 0 },
      warnings: [],
      claimRiskSummary: { totalClaims: 0, low: 0, medium: 0, high: 0, critical: 0, averageScore: 0, highestRiskClaims: [] }
    };
    const aiDisclosure: AiUseDisclosureRecord = {
      id: "disclosure-1",
      projectId: project.id,
      status: "Needs Review",
      answers: {
        literatureSearch: false,
        sourceSummarisation: false,
        evidenceExtraction: false,
        manuscriptDrafting: false,
        languageEditing: false,
        dataAnalysis: false,
        figuresTables: false,
        humanReviewCompleted: false,
        outputsVerifiedByAuthor: false
      },
      draftStatement: "",
      warnings: [],
      createdAt: now,
      updatedAt: now
    };

    const result = run({ complianceReview, reproducibilityReview, reviewerRiskSimulation, evidencePassport, aiDisclosure });

    expect(result.items.some((item) => item.riskCategory === "Weak reproducibility")).toBe(true);
    expect(result.items.some((item) => item.riskCategory === "Reviewer risk unresolved")).toBe(true);
    expect(result.items.some((item) => item.riskCategory === "Incomplete Evidence Passport")).toBe(true);
    expect(result.items.some((item) => item.riskCategory === "Missing required sections")).toBe(true);
  });
});

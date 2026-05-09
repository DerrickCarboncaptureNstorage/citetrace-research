import type {
  AuditLogEvent,
  AiUseDisclosureRecord,
  DocumentChunk,
  EvidenceItem,
  EvidencePassport,
  EvidencePassportAudience,
  EvidencePassportEvidenceRow,
  EvidencePassportScores,
  EvidencePassportStatus,
  EvidenceProposal,
  IntegrityReviewResult,
  JournalComplianceReview,
  JournalProfile,
  ManuscriptProject,
  RetrievalSource,
  SourceDocument,
  SourceGroundedContextPacket
} from "@/modules/core/types";
import type { ResearchFieldProfile } from "@/modules/core/types";
import { summarizeClaimRisks } from "@/modules/claim-risk/claim-risk";
import type { ClaimRiskScore } from "@/modules/core/types";

export type EvidencePassportInput = {
  project: ManuscriptProject;
  journalProfile: JournalProfile;
  researchFieldProfile: ResearchFieldProfile;
  sourceDocuments: SourceDocument[];
  documentChunks: DocumentChunk[];
  evidenceItems: EvidenceItem[];
  contextPacket?: SourceGroundedContextPacket | null;
  evidenceProposals?: EvidenceProposal[];
  complianceReview?: JournalComplianceReview;
  aiDisclosure?: AiUseDisclosureRecord;
  integrityReview?: IntegrityReviewResult;
  claimRiskScores?: ClaimRiskScore[];
  auditEvents: AuditLogEvent[];
  exportAudience?: EvidencePassportAudience;
};

export function generateEvidencePassport(input: EvidencePassportInput): EvidencePassport {
  const now = new Date().toISOString();
  const evidenceRows = input.evidenceItems.map(toEvidenceRow);
  const scores = scorePassport(input, evidenceRows);
  const warnings = buildWarnings(input, evidenceRows, scores);
  const status = derivePassportStatus(input, scores, warnings);
  const accepted = input.evidenceProposals?.filter((proposal) => proposal.status === "Accepted").length ?? countAudit(input.auditEvents, "evidence item accepted");
  const rejected = input.evidenceProposals?.filter((proposal) => proposal.status === "Rejected").length ?? countAudit(input.auditEvents, "evidence item rejected");
  const draft = input.evidenceProposals?.filter((proposal) => proposal.status === "Draft").length ?? 0;

  return {
    id: crypto.randomUUID(),
    projectId: input.project.id,
    userId: input.project.userId,
    status,
    exportAudience: input.exportAudience ?? "Research integrity audit",
    scores,
    scoreExplanation: explainScores(scores, status),
    generatedAt: now,
    projectDetails: {
      title: input.project.title,
      researchField: input.project.researchField,
      articleType: input.project.articleType,
      targetJournal: input.project.targetJournal,
      keywords: input.project.keywords,
      status: input.project.status
    },
    journalProfileName: input.journalProfile.name,
    researchFieldProfileName: input.researchFieldProfile.name,
    sourceSummary: {
      totalSources: input.sourceDocuments.length,
      verifiedSources: input.sourceDocuments.filter((source) => source.authorVerified || source.verificationStatus === "Verified").length,
      sourcesNeedingReview: input.sourceDocuments.filter((source) => !source.authorVerified || source.verificationStatus !== "Verified").length,
      chunkCount: input.documentChunks.length
    },
    evidenceRows,
    contextPacketSummaries: input.contextPacket ? [{
      query: input.contextPacket.query,
      matchCount: input.contextPacket.matches.length,
      warnings: input.contextPacket.warnings,
      generatedAt: input.contextPacket.generatedAt
    }] : [],
    proposalSummary: { accepted, rejected, draft },
    complianceSummary: {
      status: input.complianceReview?.status ?? "Not Run",
      issueCount: input.complianceReview?.issueCount ?? 0,
      unresolvedIssueCount: input.complianceReview?.issues.filter((issue) => issue.status === "Missing" || issue.status === "Needs Review").length ?? 0
    },
    aiDisclosureSummary: {
      status: input.aiDisclosure?.status ?? "Not Run",
      usedFor: input.aiDisclosure ? getAiUseLabels(input.aiDisclosure) : [],
      humanReviewCompleted: input.aiDisclosure?.answers.humanReviewCompleted ?? false,
      outputsVerifiedByAuthor: input.aiDisclosure?.answers.outputsVerifiedByAuthor ?? false
    },
    claimRiskSummary: summarizeClaimRisks(input.claimRiskScores ?? []),
    integritySummary: {
      score: input.integrityReview?.score,
      issueCount: input.integrityReview?.issues.length ?? 0,
      criticalOrHighIssueCount: input.integrityReview?.issues.filter((issue) => issue.severity === "Critical" || issue.severity === "High").length ?? 0
    },
    auditLogSummary: {
      eventCount: input.auditEvents.length,
      lastEventAt: input.auditEvents[0]?.createdAt
    },
    warnings
  };
}

function toEvidenceRow(item: EvidenceItem): EvidencePassportEvidenceRow {
  return {
    id: item.id,
    claim: item.claim,
    sourceTitle: item.sourceTitle,
    authors: item.authors,
    year: item.year,
    doiOrUrl: item.doiOrUrl,
    evidenceExcerpt: item.evidenceExcerpt,
    evidenceStrength: item.evidenceStrength,
    claimType: item.claimType,
    retrievalSource: inferRetrievalSource(item),
    authorVerified: !item.needsAuthorReview,
    reviewStatus: item.needsAuthorReview ? "Needs Review" : "Author verified",
    notes: item.notes
  };
}

function scorePassport(input: EvidencePassportInput, evidenceRows: EvidencePassportEvidenceRow[]): EvidencePassportScores {
  const evidenceCount = evidenceRows.length;
  const citationCoverage = percentage(evidenceRows.filter((row) => row.doiOrUrl.trim()).length, evidenceCount);
  const authorVerificationCoverage = percentage(evidenceRows.filter((row) => row.authorVerified).length, evidenceCount);
  const unsupportedPenalty = evidenceRows.reduce((total, row) => {
    if (row.evidenceStrength === "Unsupported") return total + 1;
    if (row.evidenceStrength === "Weak") return total + 0.5;
    return total;
  }, 0);
  const unsupportedClaimRisk = evidenceCount === 0 ? 0 : clampScore(Math.round(100 - (unsupportedPenalty / evidenceCount) * 100));
  const complianceItems = input.complianceReview?.issues.length ?? 0;
  const resolvedCompliance = input.complianceReview?.issues.filter((issue) => issue.status === "Complete" || issue.status === "Not Applicable").length ?? 0;
  const journalComplianceCompleteness = input.complianceReview ? percentage(resolvedCompliance, complianceItems) : 0;
  const traceableRows = evidenceRows.filter((row) => row.sourceTitle.trim() && row.evidenceExcerpt.trim()).length;
  const sourceTraceabilityCompleteness = evidenceCount === 0 ? 0 : percentage(traceableRows, evidenceCount);

  return {
    citationCoverage,
    authorVerificationCoverage,
    unsupportedClaimRisk,
    journalComplianceCompleteness,
    sourceTraceabilityCompleteness
  };
}

function buildWarnings(input: EvidencePassportInput, evidenceRows: EvidencePassportEvidenceRow[], scores: EvidencePassportScores) {
  const warnings: string[] = [];

  if (evidenceRows.length === 0) warnings.push("No evidence rows are available for passport generation.");
  if (evidenceRows.some((row) => !row.doiOrUrl.trim())) warnings.push("One or more evidence rows are missing a DOI or URL.");
  if (evidenceRows.some((row) => row.evidenceStrength === "Unsupported")) warnings.push("Unsupported evidence rows are present and must not be used as manuscript claims.");
  if (evidenceRows.some((row) => row.evidenceStrength === "Weak")) warnings.push("Weak evidence rows require author review before they inform manuscript preparation.");
  if (evidenceRows.some((row) => !row.authorVerified)) warnings.push("One or more evidence rows still require author verification.");
  if (input.sourceDocuments.length === 0) warnings.push("No source library records are available.");
  if (!input.complianceReview) warnings.push("Journal compliance review has not been run.");
  if (!input.aiDisclosure) warnings.push("AI-use disclosure questionnaire has not been completed.");
  if (input.aiDisclosure && input.aiDisclosure.status !== "Approved") warnings.push("AI-use disclosure is not approved for submission.");
  if (input.aiDisclosure && getAiUseLabels(input.aiDisclosure).length > 0 && !input.aiDisclosure.answers.outputsVerifiedByAuthor) warnings.push("AI-generated outputs are not marked as fully author verified.");
  if (!input.integrityReview) warnings.push("Integrity review has not been run.");
  if ((input.integrityReview?.issues.filter((issue) => issue.severity === "Critical" || issue.severity === "High").length ?? 0) > 0) warnings.push("Critical or high integrity issues remain unresolved.");
  if (scores.journalComplianceCompleteness < 100) warnings.push("Journal compliance completeness is below 100%.");

  return Array.from(new Set(warnings));
}

function getAiUseLabels(disclosure: AiUseDisclosureRecord) {
  const labels: Array<[keyof AiUseDisclosureRecord["answers"], string]> = [
    ["literatureSearch", "literature search"],
    ["sourceSummarisation", "source summarisation"],
    ["evidenceExtraction", "evidence extraction"],
    ["manuscriptDrafting", "manuscript drafting"],
    ["languageEditing", "language editing"],
    ["dataAnalysis", "data analysis"],
    ["figuresTables", "figures/tables"]
  ];

  return labels.filter(([key]) => disclosure.answers[key]).map(([, label]) => label);
}

function derivePassportStatus(input: EvidencePassportInput, scores: EvidencePassportScores, warnings: string[]): EvidencePassportStatus {
  if (input.evidenceItems.length === 0 || scores.sourceTraceabilityCompleteness === 0) {
    return "Missing Evidence";
  }

  const hasUnsupportedEvidence = input.evidenceItems.some((item) => item.evidenceStrength === "Unsupported");
  if (hasUnsupportedEvidence || (input.integrityReview?.severitySummary.Critical ?? 0) > 0 || (input.integrityReview?.severitySummary.High ?? 0) > 0) {
    return "High Risk";
  }

  if (warnings.length > 0 || Object.values(scores).some((score) => score < 90)) {
    return "Needs Review";
  }

  return "Complete";
}

function explainScores(scores: EvidencePassportScores, status: EvidencePassportStatus) {
  return [
    `Evidence Passport status is ${status}.`,
    `Citation coverage ${scores.citationCoverage}/100, author verification ${scores.authorVerificationCoverage}/100, unsupported-claim safety ${scores.unsupportedClaimRisk}/100, journal compliance completeness ${scores.journalComplianceCompleteness}/100, and source traceability ${scores.sourceTraceabilityCompleteness}/100.`,
    "These are deterministic MVP indicators for audit readiness, not peer-review, acceptance, or publication predictions."
  ].join(" ");
}

function inferRetrievalSource(item: EvidenceItem): RetrievalSource {
  const text = `${item.notes} ${item.sourceTitle}`.toLowerCase();
  if (text.includes("uploaded pdf") || text.includes("pdf")) return "Uploaded PDF";
  if (text.includes("dataset") || item.claimType === "Author's own result") return "Dataset";
  if (text.includes("rag") || text.includes("evidence agent")) return "RAG";
  return "Manual";
}

function countAudit(events: AuditLogEvent[], action: string) {
  return events.filter((event) => event.action === action).length;
}

function percentage(numerator: number, denominator: number) {
  if (denominator <= 0) return 0;
  return clampScore(Math.round((numerator / denominator) * 100));
}

function clampScore(value: number) {
  return Math.min(100, Math.max(0, value));
}

import type {
  AiUseDisclosureRecord,
  AuditLogEvent,
  DocumentChunk,
  EvidenceItem,
  EvidencePassport,
  ExportPackRisk,
  IntegrityReviewResult,
  JournalComplianceReview,
  JournalProfile,
  ManuscriptProject,
  ResearchIntegrityExportPack,
  SourceDocument
} from "@/modules/core/types";
import type { ResearchFieldProfile } from "@/modules/core/types";

export type ResearchIntegrityExportPackInput = {
  project: ManuscriptProject;
  journalProfile: JournalProfile;
  researchFieldProfile: ResearchFieldProfile;
  sourceDocuments: SourceDocument[];
  documentChunks: DocumentChunk[];
  evidenceItems: EvidenceItem[];
  evidencePassport?: EvidencePassport;
  aiDisclosure?: AiUseDisclosureRecord;
  complianceReview?: JournalComplianceReview;
  integrityReview?: IntegrityReviewResult;
  auditEvents: AuditLogEvent[];
};

export function generateResearchIntegrityExportPack(input: ResearchIntegrityExportPackInput): ResearchIntegrityExportPack {
  const sourceSummary = {
    totalSources: input.sourceDocuments.length,
    verifiedSources: input.sourceDocuments.filter((source) => source.authorVerified || source.verificationStatus === "Verified").length,
    sourcesNeedingReview: input.sourceDocuments.filter((source) => !source.authorVerified || source.verificationStatus !== "Verified").length,
    chunkCount: input.documentChunks.length
  };
  const evidenceSummary = {
    totalEvidenceRows: input.evidenceItems.length,
    unsupportedRows: input.evidenceItems.filter((item) => item.evidenceStrength === "Unsupported").length,
    weakRows: input.evidenceItems.filter((item) => item.evidenceStrength === "Weak").length,
    rowsNeedingAuthorReview: input.evidenceItems.filter((item) => item.needsAuthorReview).length,
    rowsMissingCitationLocator: input.evidenceItems.filter((item) => !item.doiOrUrl.trim()).length
  };
  const unresolvedRisks = buildRisks(input, sourceSummary, evidenceSummary);

  const pack: ResearchIntegrityExportPack = {
    id: crypto.randomUUID(),
    projectId: input.project.id,
    generatedAt: new Date().toISOString(),
    label: "Research integrity support document, not a guarantee of publication or peer-review acceptance.",
    projectSummary: {
      title: input.project.title,
      researchField: input.project.researchField,
      articleType: input.project.articleType,
      targetJournal: input.project.targetJournal,
      keywords: input.project.keywords,
      status: input.project.status,
      updatedAt: input.project.updatedAt
    },
    journalProfileName: input.journalProfile.name,
    researchFieldProfileName: input.researchFieldProfile.name,
    sourceSummary,
    evidenceSummary,
    evidenceRows: input.evidenceItems,
    evidencePassport: input.evidencePassport,
    aiDisclosure: input.aiDisclosure,
    complianceReview: input.complianceReview,
    integrityReview: input.integrityReview,
    auditLogSummary: {
      eventCount: input.auditEvents.length,
      lastEventAt: input.auditEvents[0]?.createdAt,
      recentEvents: input.auditEvents.slice(0, 8)
    },
    unresolvedRisks,
    summaryText: ""
  };

  return {
    ...pack,
    summaryText: buildSummaryText(pack)
  };
}

function buildRisks(
  input: ResearchIntegrityExportPackInput,
  sourceSummary: ResearchIntegrityExportPack["sourceSummary"],
  evidenceSummary: ResearchIntegrityExportPack["evidenceSummary"]
) {
  const risks: ExportPackRisk[] = [];

  if (sourceSummary.totalSources === 0) {
    risks.push(risk("High", "Source Library", "No source library records", "Add author-verified source metadata before using the export pack for review."));
  } else if (sourceSummary.sourcesNeedingReview > 0) {
    risks.push(risk("Medium", "Source Library", "Sources need author review", "Verify source metadata, DOI/URL fields, and source availability."));
  }

  if (evidenceSummary.totalEvidenceRows === 0) {
    risks.push(risk("High", "Evidence", "No evidence matrix rows", "Add claim-to-source evidence rows before manuscript review."));
  }
  if (evidenceSummary.unsupportedRows > 0) {
    risks.push(risk("Critical", "Evidence", "Unsupported evidence rows remain", "Remove unsupported claims or connect them to verified evidence before submission."));
  }
  if (evidenceSummary.weakRows > 0) {
    risks.push(risk("Medium", "Evidence", "Weak evidence rows remain", "Review weak evidence rows and strengthen or remove unsupported manuscript use."));
  }
  if (evidenceSummary.rowsMissingCitationLocator > 0) {
    risks.push(risk("Medium", "Evidence", "Evidence rows missing DOI/URL", "Add DOI, URL, repository, or other source locator where available."));
  }
  if (evidenceSummary.rowsNeedingAuthorReview > 0) {
    risks.push(risk("High", "Evidence", "Evidence rows need author review", "Complete author verification before treating evidence as manuscript support."));
  }

  if (!input.aiDisclosure) {
    risks.push(risk("High", "Responsible AI", "AI-use disclosure not completed", "Complete the AI Disclosure questionnaire and check the target journal policy."));
  } else if (input.aiDisclosure.status !== "Approved") {
    risks.push(risk("High", "Responsible AI", "AI-use disclosure not approved", "Review and approve the AI-use disclosure before submission."));
  }

  if (!input.complianceReview) {
    risks.push(risk("High", "Journal Compliance", "Journal compliance review not run", "Run the Journal Compliance Agent against the selected starter profile."));
  } else {
    input.complianceReview.issues
      .filter((issue) => issue.status === "Missing" || issue.status === "Needs Review")
      .forEach((issue) => risks.push(risk(issue.severity, "Journal Compliance", issue.requirementName, issue.recommendedAction)));
  }

  if (!input.integrityReview) {
    risks.push(risk("High", "Integrity Review", "Integrity review not run", "Run the deterministic Integrity Agent before final review."));
  } else {
    input.integrityReview.issues
      .filter((issue) => issue.severity === "Critical" || issue.severity === "High")
      .forEach((issue) => risks.push(risk(issue.severity, "Integrity Review", issue.issueTitle, issue.recommendedFix)));
  }

  if (input.auditEvents.length === 0) {
    risks.push(risk("Medium", "Audit", "No audit events", "Generate an audit trail by saving reviews, evidence updates, disclosure updates, and export previews."));
  }

  return risks;
}

function risk(severity: ExportPackRisk["severity"], category: ExportPackRisk["category"], title: string, recommendedAction: string): ExportPackRisk {
  return {
    id: crypto.randomUUID(),
    severity,
    category,
    title,
    recommendedAction
  };
}

function buildSummaryText(pack: Omit<ResearchIntegrityExportPack, "summaryText">) {
  return [
    "ScholaSeal Research Integrity Export Pack",
    pack.label,
    `Project: ${pack.projectSummary.title}`,
    `Research field: ${pack.researchFieldProfileName}`,
    `Journal profile: ${pack.journalProfileName}`,
    `Sources: ${pack.sourceSummary.totalSources} total, ${pack.sourceSummary.verifiedSources} verified, ${pack.sourceSummary.sourcesNeedingReview} needing review.`,
    `Evidence: ${pack.evidenceSummary.totalEvidenceRows} rows, ${pack.evidenceSummary.unsupportedRows} unsupported, ${pack.evidenceSummary.weakRows} weak, ${pack.evidenceSummary.rowsNeedingAuthorReview} needing author review.`,
    `Evidence Passport: ${pack.evidencePassport?.status ?? "Not generated"}.`,
    `AI-use disclosure: ${pack.aiDisclosure?.status ?? "Not completed"}.`,
    `Journal compliance: ${pack.complianceReview?.status ?? "Not run"}.`,
    `Integrity score: ${pack.integrityReview?.score ?? "Not run"}.`,
    `Unresolved risks: ${pack.unresolvedRisks.length}.`,
    ...pack.unresolvedRisks.slice(0, 8).map((item) => `- [${item.severity}] ${item.category}: ${item.title}. ${item.recommendedAction}`)
  ].join("\n");
}

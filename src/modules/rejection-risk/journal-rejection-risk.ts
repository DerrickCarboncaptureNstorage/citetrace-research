import type {
  AiUseDisclosureRecord,
  AuditLogEvent,
  ClaimRiskScore,
  ContradictionReviewResult,
  DataValidationResult,
  EvidenceItem,
  EvidencePassport,
  IntegrityReviewResult,
  IssueSeverity,
  JournalComplianceReview,
  JournalProfile,
  ManuscriptProject,
  ManuscriptSection,
  RejectionRiskCategory,
  RejectionRiskItem,
  RejectionRiskMapResult,
  RejectionRiskStatus,
  RejectionRiskWorkspaceModule,
  ReproducibilityReviewResult,
  ResearchFieldProfile,
  ResearchIntegrityExportPack,
  ReviewerRiskSimulationResult,
  SourceDocument
} from "@/modules/core/types";

export type JournalRejectionRiskInput = {
  project: ManuscriptProject;
  journalProfile: JournalProfile;
  researchFieldProfile: ResearchFieldProfile;
  sections: ManuscriptSection[];
  evidenceItems: EvidenceItem[];
  sourceDocuments: SourceDocument[];
  aiDisclosure?: AiUseDisclosureRecord;
  complianceReview?: JournalComplianceReview;
  integrityReview?: IntegrityReviewResult;
  reviewerRiskSimulation?: ReviewerRiskSimulationResult;
  claimRiskScores: ClaimRiskScore[];
  reproducibilityReview?: ReproducibilityReviewResult;
  dataValidationResult?: DataValidationResult;
  contradictionReview?: ContradictionReviewResult;
  evidencePassport?: EvidencePassport;
  exportPack?: ResearchIntegrityExportPack;
  auditEvents: AuditLogEvent[];
};

const rejectionCategories: RejectionRiskCategory[] = [
  "Journal scope mismatch",
  "Weak novelty statement",
  "Missing required sections",
  "Missing AI-use disclosure",
  "Missing data availability statement",
  "Missing declaration of competing interests",
  "Missing funding statement",
  "Missing ethics statement where applicable",
  "Weak or unsupported evidence",
  "High claim-risk concentration",
  "Poor source traceability",
  "Weak reproducibility",
  "Data-to-claim validation gaps",
  "Contradictory evidence not addressed",
  "Reviewer risk unresolved",
  "Incomplete Evidence Passport",
  "Incomplete Export Pack"
];

const rejectionStatuses: RejectionRiskStatus[] = ["Open", "Needs Review", "Resolved", "Not Applicable"];

export function runJournalRejectionRiskMap(input: JournalRejectionRiskInput): RejectionRiskMapResult {
  const createdAt = new Date().toISOString();
  const items = evaluateRejectionRisks(input, createdAt);
  const score = calculateScore(items);

  return {
    id: crypto.randomUUID(),
    projectId: input.project.id,
    userId: input.project.userId,
    reviewType: "MVP deterministic journal rejection risk map",
    score,
    scoreExplanation: `Pre-submission risk score is ${score}/100 based on deterministic penalties for ${items.filter((item) => item.status !== "Resolved" && item.status !== "Not Applicable").length} open or needs-review risk item(s). This is pre-submission risk guidance, not a publication or acceptance prediction.`,
    items,
    severitySummary: summarizeSeverity(items),
    categorySummary: summarizeCategories(items),
    statusSummary: summarizeStatuses(items),
    createdAt
  };
}

export function evaluateRejectionRisks(input: JournalRejectionRiskInput, createdAt = new Date().toISOString()): RejectionRiskItem[] {
  const items: RejectionRiskItem[] = [];
  const section = (name: string) => input.sections.find((item) => normalize(item.name).includes(normalize(name)));
  const requiredSectionNames = input.journalProfile.recommendedStructure.filter((name) => !["Highlights", "Keywords"].includes(name));
  const missingRequiredSections = requiredSectionNames.filter((name) => !section(name)?.draftText.trim());
  const unresolvedCompliance = input.complianceReview?.issues.filter((issue) => issue.status === "Missing" || issue.status === "Needs Review") ?? [];
  const weakEvidence = input.evidenceItems.filter((item) => item.evidenceStrength === "Weak");
  const unsupportedEvidence = input.evidenceItems.filter((item) => item.evidenceStrength === "Unsupported");
  const missingLocatorEvidence = input.evidenceItems.filter((item) => !item.doiOrUrl.trim());
  const unverifiedSources = input.sourceDocuments.filter((source) => !source.authorVerified || source.verificationStatus !== "Verified");
  const highClaimRisks = input.claimRiskScores.filter((risk) => risk.level === "High" || risk.level === "Critical");
  const severeIntegrityIssues = input.integrityReview?.issues.filter((issue) => issue.severity === "Critical" || issue.severity === "High") ?? [];
  const severeReviewerRisks = input.reviewerRiskSimulation?.risks.filter((risk) => risk.severity === "Critical" || risk.severity === "High") ?? [];
  const severeReproducibilityIssues = input.reproducibilityReview?.issues.filter((issue) => issue.severity === "Critical" || issue.severity === "High") ?? [];
  const dataValidationGaps = input.dataValidationResult?.items.filter((item) => item.validationStatus === "Unsupported" || item.validationStatus === "Not Assessable" || item.validationStatus === "Contradiction Risk") ?? [];
  const contradictionGaps = input.contradictionReview?.items.filter((item) => item.status === "Potential Contradiction" || item.status === "Weak Support" || item.status === "Needs Balance") ?? [];

  if (!input.project.targetJournal.trim() || /generic|tbd|unknown|not selected/i.test(input.project.targetJournal)) {
    items.push(risk(input, createdAt, "Journal scope mismatch", "Target journal is not specific enough", "High", "Open", "Project Overview", "The project target journal is missing, generic, or not yet selected.", "Select and verify a specific target journal before submission planning."));
  }
  if (!input.complianceReview) {
    items.push(risk(input, createdAt, "Journal scope mismatch", "Journal compliance review has not been run", "High", "Open", "Journal Compliance", `Selected profile: ${input.journalProfile.name}. No Journal Compliance Agent result is available.`, "Run the Journal Compliance Agent and verify the profile against the current journal instructions."));
  } else if (unresolvedCompliance.some((issue) => /scope|article|journal/i.test(`${issue.requirementName} ${issue.explanation}`))) {
    items.push(risk(input, createdAt, "Journal scope mismatch", "Journal fit items need review", "Medium", "Needs Review", "Journal Compliance", "Compliance results include journal/article-fit language marked Missing or Needs Review.", "Review journal aims, scope, article type, and author instructions manually."));
  }

  if (!input.project.abstractOrIdea.trim() || input.project.abstractOrIdea.trim().length < 120) {
    items.push(risk(input, createdAt, "Weak novelty statement", "Contribution statement is underdeveloped", "Medium", "Needs Review", "Project Overview", "Project objective or abstract is empty or shorter than 120 characters.", "Clarify the manuscript contribution, research question, scope, and field relevance before submission."));
  }
  if (!input.researchFieldProfile.commonManuscriptRisks.some((value) => /novel|contribution|scope/i.test(value)) && input.project.abstractOrIdea.trim().length < 220) {
    items.push(risk(input, createdAt, "Weak novelty statement", "Field-specific contribution may need sharper framing", "Low", "Needs Review", "Project Overview", `Research field profile "${input.researchFieldProfile.name}" has ${input.researchFieldProfile.commonManuscriptRisks.length} common risk note(s).`, "Review the field profile risks and make the contribution statement specific to the intended research community."));
  }

  if (missingRequiredSections.length > 0) {
    items.push(risk(input, createdAt, "Missing required sections", "Required manuscript sections are empty", "High", "Open", "Manuscript Sections", `Missing or empty sections from ${input.journalProfile.name}: ${missingRequiredSections.join(", ")}.`, "Complete required sections or mark legitimately not-applicable sections before submission."));
  }
  for (const issue of unresolvedCompliance.filter((item) => /section|abstract|highlights|graphical|references|figure|table|supplementary/i.test(item.requirementName))) {
    items.push(risk(input, createdAt, "Missing required sections", issue.requirementName, issue.severity, issue.status === "Missing" ? "Open" : "Needs Review", "Journal Checklist", issue.explanation, issue.recommendedAction));
  }

  addDeclarationRisk(input, items, createdAt, "Missing AI-use disclosure", input.journalProfile.aiUseDisclosureRequired, input.aiDisclosure?.status === "Approved", "AI-use disclosure is required or expected but not approved", "AI Disclosure", "Complete, review, and approve the AI-use disclosure. Check the target journal's current AI policy.");
  addDeclarationRisk(input, items, createdAt, "Missing data availability statement", input.journalProfile.dataAvailabilityRequired, Boolean(section("Data availability")?.draftText.trim()), "Data availability statement is empty", "Manuscript Sections", "Add a truthful data availability statement or a restriction explanation.");
  addDeclarationRisk(input, items, createdAt, "Missing declaration of competing interests", input.journalProfile.competingInterestsRequired, Boolean(section("Declaration")?.draftText.trim() || section("Competing")?.draftText.trim()), "Declaration of competing interests is empty", "Manuscript Sections", "Add a competing interests declaration according to the target journal instructions.");
  addDeclarationRisk(input, items, createdAt, "Missing funding statement", input.journalProfile.fundingStatementRequired, Boolean(section("Funding")?.draftText.trim()), "Funding statement is empty", "Manuscript Sections", "Add a funding statement, including no-funding language if accurate.");
  addDeclarationRisk(input, items, createdAt, "Missing ethics statement where applicable", input.journalProfile.ethicsStatementRequired, Boolean(section("Ethics")?.draftText.trim()), "Ethics statement is required by the selected profile but empty", "Manuscript Sections", "Add the applicable ethics/approval statement or verify why it is not applicable.");

  for (const issue of unresolvedCompliance.filter((item) => /ai|data availability|competing|interest|funding|ethics/i.test(item.requirementName))) {
    const category = declarationCategory(issue.requirementName);
    items.push(risk(input, createdAt, category, issue.requirementName, issue.severity, issue.status === "Missing" ? "Open" : "Needs Review", "Journal Compliance", issue.explanation, issue.recommendedAction));
  }

  if (unsupportedEvidence.length > 0 || weakEvidence.length > 0) {
    items.push(risk(input, createdAt, "Weak or unsupported evidence", "Weak or unsupported evidence remains", unsupportedEvidence.length > 0 ? "Critical" : "High", "Open", "Evidence Matrix", `${unsupportedEvidence.length} unsupported row(s) and ${weakEvidence.length} weak row(s) remain in the Evidence Matrix.`, "Remove unsupported claims, strengthen weak claims, or narrow language and discuss limitations."));
  }
  if (input.evidenceItems.length === 0) {
    items.push(risk(input, createdAt, "Weak or unsupported evidence", "No evidence matrix rows", "Critical", "Open", "Evidence Matrix", "Evidence Matrix contains zero claim-to-source rows.", "Add author-verified evidence rows before submission review."));
  }

  if (highClaimRisks.length > 0) {
    const criticalCount = highClaimRisks.filter((riskScore) => riskScore.level === "Critical").length;
    items.push(risk(input, createdAt, "High claim-risk concentration", "High-risk claims are concentrated in the evidence matrix", criticalCount > 0 ? "Critical" : "High", "Open", "Claim Risk Score", `${highClaimRisks.length} claim-risk score(s) are High or Critical.`, "Resolve high claim-risk rows before treating the manuscript as submission-ready."));
  }

  if (input.sourceDocuments.length === 0 || missingLocatorEvidence.length > 0 || unverifiedSources.length > 0) {
    items.push(risk(input, createdAt, "Poor source traceability", "Source traceability is incomplete", input.sourceDocuments.length === 0 ? "Critical" : "High", "Open", "Source Library", `${input.sourceDocuments.length} source record(s), ${unverifiedSources.length} source(s) not fully author-verified, and ${missingLocatorEvidence.length} evidence row(s) missing DOI/URL.`, "Complete source metadata, DOI/URL/repository locators, and author verification."));
  }

  if (!input.reproducibilityReview) {
    items.push(risk(input, createdAt, "Weak reproducibility", "Reproducibility review has not been run", "High", "Open", "Reproducibility", "No Methods Reproducibility Checker result is available.", "Run the Reproducibility checker and address missing method, data, software, assumption, and ethics details."));
  } else if (input.reproducibilityReview.status !== "Complete" || input.reproducibilityReview.score < 80 || severeReproducibilityIssues.length > 0) {
    items.push(risk(input, createdAt, "Weak reproducibility", "Reproducibility gaps remain", severeReproducibilityIssues.length > 0 ? "High" : "Medium", "Needs Review", "Reproducibility", `Reproducibility status is ${input.reproducibilityReview.status}; score is ${input.reproducibilityReview.score}/100; critical/high issues: ${severeReproducibilityIssues.length}.`, "Resolve reproducibility findings before submission."));
  }

  if (!input.dataValidationResult) {
    items.push(risk(input, createdAt, "Data-to-claim validation gaps", "Data Validator has not been run", "Medium", "Open", "Data Validator", "No Data-to-Claim Validator result is available.", "Run Data Validator after adding evidence and dataset-like sources."));
  } else if (dataValidationGaps.length > 0) {
    items.push(risk(input, createdAt, "Data-to-claim validation gaps", "Data-to-claim gaps remain", dataValidationGaps.some((item) => item.validationStatus === "Unsupported" || item.validationStatus === "Contradiction Risk") ? "High" : "Medium", "Open", "Data Validator", `${dataValidationGaps.length} data validation item(s) are Unsupported, Not Assessable, or Contradiction Risk.`, "Resolve data-linked claim support and author verification gaps."));
  }

  if (!input.contradictionReview) {
    items.push(risk(input, createdAt, "Contradictory evidence not addressed", "Contradiction review has not been run", "Medium", "Open", "Contradictions", "No Contradictory Evidence Finder result is available.", "Run the Contradictory Evidence Finder after evidence and data validation updates."));
  } else if (contradictionGaps.length > 0) {
    items.push(risk(input, createdAt, "Contradictory evidence not addressed", "Contradiction-risk items remain unresolved", contradictionGaps.some((item) => item.status === "Potential Contradiction") ? "High" : "Medium", "Needs Review", "Contradictions", `${contradictionGaps.length} contradiction-risk item(s) need balance, stronger support, or source review.`, "Address contradiction-risk findings with source review, balanced discussion, and author verification."));
  }

  if (!input.reviewerRiskSimulation) {
    items.push(risk(input, createdAt, "Reviewer risk unresolved", "Reviewer Risk Simulation has not been run", "Medium", "Open", "Reviewer Risk", "No Reviewer Risk Simulation result is available.", "Run Reviewer Risk Simulation and resolve high-friction review risks."));
  } else if (severeReviewerRisks.length > 0 || input.reviewerRiskSimulation.score < 80) {
    items.push(risk(input, createdAt, "Reviewer risk unresolved", "Reviewer-risk findings remain", severeReviewerRisks.length > 0 ? "High" : "Medium", "Needs Review", "Reviewer Risk", `Reviewer-readiness score is ${input.reviewerRiskSimulation.score}/100 with ${severeReviewerRisks.length} critical/high risk(s).`, "Resolve reviewer-risk findings before submission."));
  }

  if (!input.evidencePassport) {
    items.push(risk(input, createdAt, "Incomplete Evidence Passport", "Evidence Passport has not been generated", "Medium", "Open", "Evidence Passport", "No Evidence Passport is available for audit-ready claim-to-source traceability.", "Generate an Evidence Passport for supervisor, co-author, journal, or integrity review."));
  } else if (input.evidencePassport.status !== "Complete") {
    items.push(risk(input, createdAt, "Incomplete Evidence Passport", "Evidence Passport needs review", input.evidencePassport.status === "High Risk" || input.evidencePassport.status === "Missing Evidence" ? "High" : "Medium", "Needs Review", "Evidence Passport", `Evidence Passport status is ${input.evidencePassport.status}.`, "Resolve passport evidence, verification, and compliance gaps."));
  }

  if (!input.exportPack) {
    items.push(risk(input, createdAt, "Incomplete Export Pack", "Export Pack has not been previewed", "Low", "Open", "Export Pack", "No Research Integrity Export Pack is available in the current workspace session.", "Preview the Export Pack after evidence, disclosure, compliance, and risk reviews are updated."));
  } else if (input.exportPack.unresolvedRisks.length > 0) {
    items.push(risk(input, createdAt, "Incomplete Export Pack", "Export Pack includes unresolved risks", "Medium", "Needs Review", "Export Pack", `Export Pack includes ${input.exportPack.unresolvedRisks.length} unresolved risk(s).`, "Resolve export-pack risks and regenerate the preview."));
  }

  if (severeIntegrityIssues.length > 0) {
    items.push(risk(input, createdAt, "Reviewer risk unresolved", "Critical or high integrity issues remain", "High", "Open", "Integrity Review", `${severeIntegrityIssues.length} critical/high integrity issue(s) remain.`, "Resolve Integrity Review findings before submission."));
  }
  if (input.auditEvents.length === 0) {
    items.push(risk(input, createdAt, "Poor source traceability", "Audit trail is empty", "Low", "Needs Review", "Audit Log", "Audit log contains zero events.", "Save key review actions to build an audit trail for evidence and compliance decisions."));
  }

  return items;
}

function addDeclarationRisk(
  input: JournalRejectionRiskInput,
  items: RejectionRiskItem[],
  createdAt: string,
  category: RejectionRiskCategory,
  required: boolean,
  satisfied: boolean,
  title: string,
  module: RejectionRiskWorkspaceModule,
  action: string
) {
  if (!required) {
    return;
  }
  if (!satisfied) {
    items.push(risk(input, createdAt, category, title, "High", "Open", module, `${category} is required by the selected starter journal profile or current project data, but no complete project signal was found.`, action));
  }
}

function declarationCategory(requirementName: string): RejectionRiskCategory {
  if (/ai/i.test(requirementName)) return "Missing AI-use disclosure";
  if (/data availability/i.test(requirementName)) return "Missing data availability statement";
  if (/competing|interest/i.test(requirementName)) return "Missing declaration of competing interests";
  if (/funding/i.test(requirementName)) return "Missing funding statement";
  if (/ethics/i.test(requirementName)) return "Missing ethics statement where applicable";
  return "Missing required sections";
}

function risk(
  input: JournalRejectionRiskInput,
  createdAt: string,
  riskCategory: RejectionRiskCategory,
  riskTitle: string,
  severity: IssueSeverity,
  status: RejectionRiskStatus,
  relatedWorkspaceModule: RejectionRiskWorkspaceModule,
  evidenceBasis: string,
  recommendedAuthorAction: string
): RejectionRiskItem {
  return {
    id: crypto.randomUUID(),
    projectId: input.project.id,
    riskTitle,
    riskCategory,
    severity,
    explanation: `${riskCategory} flagged by deterministic pre-submission rules using existing ScholaSeal project data only.`,
    evidenceBasis,
    recommendedAuthorAction,
    relatedWorkspaceModule,
    status,
    createdAt
  };
}

function calculateScore(items: RejectionRiskItem[]) {
  const penalty = items.reduce((total, item) => {
    if (item.status === "Resolved" || item.status === "Not Applicable") return total;
    if (item.severity === "Critical") return total + 18;
    if (item.severity === "High") return total + 12;
    if (item.severity === "Medium") return total + 7;
    return total + 3;
  }, 0);
  return Math.max(0, Math.min(100, 100 - penalty));
}

function summarizeSeverity(items: RejectionRiskItem[]): Record<IssueSeverity, number> {
  const activeItems = items.filter((item) => item.status !== "Resolved" && item.status !== "Not Applicable");
  return {
    Critical: activeItems.filter((item) => item.severity === "Critical").length,
    High: activeItems.filter((item) => item.severity === "High").length,
    Medium: activeItems.filter((item) => item.severity === "Medium").length,
    Low: activeItems.filter((item) => item.severity === "Low").length
  };
}

function summarizeCategories(items: RejectionRiskItem[]): Record<RejectionRiskCategory, number> {
  return Object.fromEntries(rejectionCategories.map((category) => [category, items.filter((item) => item.riskCategory === category).length])) as Record<RejectionRiskCategory, number>;
}

function summarizeStatuses(items: RejectionRiskItem[]): Record<RejectionRiskStatus, number> {
  return Object.fromEntries(rejectionStatuses.map((status) => [status, items.filter((item) => item.status === status).length])) as Record<RejectionRiskStatus, number>;
}

function normalize(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

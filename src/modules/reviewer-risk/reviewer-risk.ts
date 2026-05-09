import type {
  AiUseDisclosureRecord,
  AuditLogEvent,
  EvidenceItem,
  EvidencePassport,
  IntegrityReviewResult,
  IssueSeverity,
  JournalComplianceReview,
  ManuscriptProject,
  ManuscriptSection,
  ReviewerRiskCategory,
  ReviewerRiskItem,
  ReviewerRiskSimulationResult,
  SourceDocument
} from "@/modules/core/types";
import type { ResearchFieldProfile } from "@/modules/core/types";

export type ReviewerRiskSimulationInput = {
  project: ManuscriptProject;
  researchFieldProfile: ResearchFieldProfile;
  sections: ManuscriptSection[];
  evidenceItems: EvidenceItem[];
  sourceDocuments: SourceDocument[];
  evidencePassport?: EvidencePassport;
  aiDisclosure?: AiUseDisclosureRecord;
  complianceReview?: JournalComplianceReview;
  integrityReview?: IntegrityReviewResult;
  auditEvents: AuditLogEvent[];
};

const categories: ReviewerRiskCategory[] = [
  "Novelty risk",
  "Evidence support risk",
  "Citation coverage risk",
  "Methods/reproducibility risk",
  "Journal fit risk",
  "Ethics/compliance risk",
  "AI disclosure risk",
  "Data availability risk",
  "Overclaiming risk",
  "Weak discussion/limitations risk",
  "Reviewer 2 challenge risk"
];

export function runReviewerRiskSimulation(input: ReviewerRiskSimulationInput): ReviewerRiskSimulationResult {
  const risks = evaluateReviewerRisks(input);
  const severitySummary = summarizeSeverity(risks);
  const categorySummary = summarizeCategories(risks);
  const score = calculateReviewerReadinessScore(risks);

  return {
    id: crypto.randomUUID(),
    projectId: input.project.id,
    userId: input.project.userId,
    reviewType: "MVP deterministic reviewer risk simulation",
    score,
    scoreExplanation: `Reviewer-readiness score is ${score}/100 based on deterministic penalties for ${risks.length} project risks. This is MVP guidance only, not a peer-review prediction or acceptance guarantee.`,
    risks,
    severitySummary,
    categorySummary,
    createdAt: new Date().toISOString()
  };
}

export function evaluateReviewerRisks(input: ReviewerRiskSimulationInput): ReviewerRiskItem[] {
  const risks: ReviewerRiskItem[] = [];
  const section = (name: string) => input.sections.find((item) => normalize(item.name).includes(normalize(name)));
  const emptySections = input.sections.filter((item) => !item.draftText.trim());
  const methods = section("Methods");
  const discussion = section("Discussion");
  const dataAvailability = section("Data availability");
  const limitationsMentioned = input.sections.some((item) => /\blimitation|limitations\b/i.test(item.draftText));
  const unsupportedEvidence = input.evidenceItems.filter((item) => item.evidenceStrength === "Unsupported");
  const weakEvidence = input.evidenceItems.filter((item) => item.evidenceStrength === "Weak");
  const missingCitation = input.evidenceItems.filter((item) => !item.doiOrUrl.trim());
  const needsReview = input.evidenceItems.filter((item) => item.needsAuthorReview);

  if (!input.project.abstractOrIdea.trim() || input.project.abstractOrIdea.trim().length < 80) {
    risks.push(risk("Medium", "Novelty risk", "Contribution is not yet clearly framed", "Project objective or abstract is missing or short in the project summary.", "Clarify the manuscript contribution, scope, and field-specific value before external review."));
  }

  if (input.evidenceItems.length === 0) {
    risks.push(risk("High", "Evidence support risk", "No evidence matrix rows", "Evidence Matrix contains zero rows.", "Add author-verified claim-to-source rows before treating the manuscript as review-ready."));
  }
  if (unsupportedEvidence.length > 0) {
    risks.push(risk("Critical", "Evidence support risk", "Unsupported evidence remains", `${unsupportedEvidence.length} evidence row(s) are marked Unsupported.`, "Remove unsupported claims or connect them to verified evidence.", unsupportedEvidence[0].id));
  }
  if (weakEvidence.length > 0) {
    risks.push(risk("Medium", "Evidence support risk", "Weak evidence may attract reviewer challenge", `${weakEvidence.length} evidence row(s) are marked Weak.`, "Strengthen weak evidence, narrow claims, or mark them as limitations.", weakEvidence[0].id));
  }
  if (needsReview.length > 0) {
    risks.push(risk("High", "Evidence support risk", "Evidence still needs author verification", `${needsReview.length} evidence row(s) need author review.`, "Complete author verification for evidence rows before manuscript use.", needsReview[0].id));
  }

  if (missingCitation.length > 0) {
    risks.push(risk("High", "Citation coverage risk", "Evidence rows missing DOI/URL", `${missingCitation.length} evidence row(s) do not include a DOI or URL.`, "Add DOI, URL, repository locator, or other verifiable source identifier where available.", missingCitation[0].id));
  }

  if (!methods?.draftText.trim()) {
    risks.push(risk("High", "Methods/reproducibility risk", "Methods section is empty", "The Methods section has no draft text.", "Add reproducible methods, data processing details, and assumptions.", methods?.id));
  } else if (input.researchFieldProfile.reproducibilityChecks.length > 0 && !/data|code|method|parameter|protocol|assumption/i.test(methods.draftText)) {
    risks.push(risk("Medium", "Methods/reproducibility risk", "Methods may not address reproducibility", `Field profile includes ${input.researchFieldProfile.reproducibilityChecks.length} reproducibility checks.`, "Review the field profile's reproducibility checks and add relevant method detail.", methods.id));
  }

  if (!input.complianceReview) {
    risks.push(risk("High", "Journal fit risk", "Journal compliance review not run", "No Journal Compliance Agent result is available.", "Run the Journal Compliance Agent and address missing or needs-review items."));
  } else if (input.complianceReview.issues.some((issue) => issue.status === "Missing" || issue.status === "Needs Review")) {
    risks.push(risk("High", "Journal fit risk", "Unresolved journal compliance items", `${input.complianceReview.issueCount} compliance item(s) require attention.`, "Resolve missing and needs-review compliance items against the current journal guide."));
  }

  const ethicsIssue = input.complianceReview?.issues.find((issue) => /ethics|competing|funding/i.test(issue.requirementName) && (issue.status === "Missing" || issue.status === "Needs Review"));
  if (ethicsIssue) {
    risks.push(risk(ethicsIssue.severity, "Ethics/compliance risk", ethicsIssue.requirementName, ethicsIssue.explanation, ethicsIssue.recommendedAction, ethicsIssue.id));
  }

  if (!input.aiDisclosure) {
    risks.push(risk("High", "AI disclosure risk", "AI-use disclosure not completed", "No AI-use disclosure record is available.", "Complete the AI Disclosure questionnaire and check the target journal's current AI policy."));
  } else if (input.aiDisclosure.status !== "Approved") {
    risks.push(risk("High", "AI disclosure risk", "AI-use disclosure not approved", `AI-use disclosure status is ${input.aiDisclosure.status}.`, "Review, update, and approve the AI-use disclosure before submission.", input.aiDisclosure.id));
  }

  if (!dataAvailability?.draftText.trim()) {
    risks.push(risk("High", "Data availability risk", "Data availability statement is empty", "The Data availability statement section has no draft text.", "Add a truthful data availability statement or a restriction explanation.", dataAvailability?.id));
  }

  const unsupportedSectionCount = input.sections.filter((item) => item.unsupportedClaimCount > 0).length;
  if (unsupportedSectionCount > 0 || unsupportedEvidence.length > 0) {
    risks.push(risk("High", "Overclaiming risk", "Unsupported claim warnings remain", `${unsupportedSectionCount} section(s) report unsupported claim warnings and ${unsupportedEvidence.length} evidence row(s) are Unsupported.`, "Narrow claims, add verified evidence, or move uncertain points into limitations."));
  }

  if (!discussion?.draftText.trim()) {
    risks.push(risk("Medium", "Weak discussion/limitations risk", "Discussion section is empty", "The Discussion section has no draft text.", "Draft a discussion that separates findings, interpretation, limitations, and implications.", discussion?.id));
  } else if (!limitationsMentioned) {
    risks.push(risk("Medium", "Weak discussion/limitations risk", "Limitations are not visible", "No manuscript section currently mentions limitations.", "Add an explicit limitations discussion grounded in evidence and study scope.", discussion.id));
  }

  const highOrCriticalIntegrity = input.integrityReview?.issues.filter((issue) => issue.severity === "Critical" || issue.severity === "High").length ?? 0;
  if (highOrCriticalIntegrity > 0 || risks.filter((item) => item.severity === "Critical" || item.severity === "High").length >= 4) {
    risks.push(risk("High", "Reviewer 2 challenge risk", "Multiple high-friction review risks remain", `${highOrCriticalIntegrity} critical/high integrity issue(s) and ${risks.length} deterministic reviewer risk(s) are present.`, "Prioritize evidence verification, compliance resolution, and limitation clarity before external review."));
  }

  if (emptySections.length > Math.max(4, Math.floor(input.sections.length / 2))) {
    risks.push(risk("Medium", "Reviewer 2 challenge risk", "Many manuscript sections are empty", `${emptySections.length} manuscript section(s) are empty.`, "Complete core sections before relying on reviewer-risk guidance."));
  }

  if (!input.evidencePassport) {
    risks.push(risk("Medium", "Reviewer 2 challenge risk", "Evidence Passport not generated", "No Evidence Passport is attached to the project.", "Generate an Evidence Passport to make claim-to-source traceability visible."));
  }

  if (input.sourceDocuments.length === 0) {
    risks.push(risk("High", "Citation coverage risk", "No source library records", "Source Library contains zero records.", "Add source metadata and verify source availability before review."));
  }

  if (input.auditEvents.length === 0) {
    risks.push(risk("Low", "Reviewer 2 challenge risk", "No audit trail events", "Audit log contains zero events.", "Save evidence, disclosure, compliance, integrity, or export actions to build an audit trail."));
  }

  return risks;
}

function risk(severity: IssueSeverity, category: ReviewerRiskCategory, riskTitle: string, evidenceBasis: string, recommendedAuthorAction: string, relatedSectionOrEvidenceId?: string): ReviewerRiskItem {
  return {
    id: crypto.randomUUID(),
    riskTitle,
    category,
    severity,
    explanation: `${category} flagged by deterministic MVP rules.`,
    evidenceBasis,
    recommendedAuthorAction,
    relatedSectionOrEvidenceId
  };
}

function calculateReviewerReadinessScore(risks: ReviewerRiskItem[]) {
  const penalty = risks.reduce((total, item) => {
    if (item.severity === "Critical") return total + 18;
    if (item.severity === "High") return total + 12;
    if (item.severity === "Medium") return total + 7;
    return total + 3;
  }, 0);
  return Math.max(0, Math.min(100, 100 - penalty));
}

function summarizeSeverity(risks: ReviewerRiskItem[]): Record<IssueSeverity, number> {
  return {
    Critical: risks.filter((risk) => risk.severity === "Critical").length,
    High: risks.filter((risk) => risk.severity === "High").length,
    Medium: risks.filter((risk) => risk.severity === "Medium").length,
    Low: risks.filter((risk) => risk.severity === "Low").length
  };
}

function summarizeCategories(risks: ReviewerRiskItem[]): Record<ReviewerRiskCategory, number> {
  return Object.fromEntries(categories.map((category) => [category, risks.filter((risk) => risk.category === category).length])) as Record<ReviewerRiskCategory, number>;
}

function normalize(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

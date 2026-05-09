import type {
  AuditLogEvent,
  EvidenceItem,
  EvidencePassport,
  IntegrityReviewResult,
  IssueSeverity,
  JournalProfile,
  ManuscriptSection,
  ReproducibilityCategory,
  ReproducibilityChecklistItem,
  ReproducibilityIssue,
  ReproducibilityReviewResult,
  ReproducibilityStatus,
  ResearchFieldProfile,
  SourceDocument
} from "@/modules/core/types";

export type ReproducibilityReviewInput = {
  projectId: string;
  sections: ManuscriptSection[];
  sourceDocuments: SourceDocument[];
  evidenceItems: EvidenceItem[];
  researchFieldProfile: ResearchFieldProfile;
  journalProfile: JournalProfile;
  auditEvents: AuditLogEvent[];
  evidencePassport?: EvidencePassport;
  integrityReview?: IntegrityReviewResult;
};

type RuleInput = ReproducibilityReviewInput & {
  methodsText: string;
  allText: string;
  methodsSection?: ManuscriptSection;
  dataAvailabilitySection?: ManuscriptSection;
};

type Rule = {
  id: string;
  requirementName: string;
  category: ReproducibilityCategory;
  severity: IssueSeverity;
  relatedManuscriptSection?: string;
  applicable: (input: RuleInput) => boolean;
  passes: (input: RuleInput) => boolean;
  evidenceBasis: (input: RuleInput) => string;
  recommendedAuthorAction: string;
};

export function runMethodsReproducibilityReview(input: ReproducibilityReviewInput): ReproducibilityReviewResult {
  const methodsSection = findSection(input.sections, "methods");
  const dataAvailabilitySection = findSection(input.sections, "data availability");
  const methodsText = normalize(methodsSection?.draftText ?? "");
  const allText = normalize(input.sections.map((section) => `${section.name}\n${section.draftText}`).join("\n\n"));
  const ruleInput: RuleInput = { ...input, methodsText, allText, methodsSection, dataAvailabilitySection };
  const checklist = baseRules.map((rule) => evaluateRule(ruleInput, rule));
  const fieldProfileChecks = input.researchFieldProfile.reproducibilityChecks.map((check, index) => evaluateFieldProfileCheck(ruleInput, check, index));
  const allChecks = [...checklist, ...fieldProfileChecks];
  const issues = allChecks
    .filter((item) => item.status === "Missing Critical Detail" || item.status === "Needs Review")
    .map(checkToIssue);
  const score = scoreChecks(allChecks, input.integrityReview);
  const status = deriveStatus(allChecks);

  return {
    id: crypto.randomUUID(),
    projectId: input.projectId,
    reviewType: "MVP deterministic methods reproducibility review",
    status,
    score,
    scoreExplanation: [
      `Methods reproducibility status is ${status} with a deterministic score of ${score}/100.`,
      "The score is deterministic reproducibility guidance, not peer-review prediction.",
      "It is based only on existing manuscript sections, source metadata, evidence rows, field profile notes, journal profile settings, audit data, Evidence Passport status, and integrity review results."
    ].join(" "),
    issues,
    checklist,
    fieldProfileChecks,
    severitySummary: summarizeSeverity(issues),
    categorySummary: summarizeCategory(issues),
    createdAt: new Date().toISOString()
  };
}

const baseRules: Rule[] = [
  {
    id: "methods-section-present",
    requirementName: "Methods section present",
    category: "Methods",
    severity: "Critical",
    relatedManuscriptSection: "Methods",
    applicable: () => true,
    passes: ({ methodsSection }) => Boolean(methodsSection?.draftText.trim()),
    evidenceBasis: ({ methodsSection }) => methodsSection?.draftText.trim() ? "Methods section contains author-entered text." : "Methods section is empty or missing.",
    recommendedAuthorAction: "Add author-written methods detail before relying on reproducibility checks."
  },
  {
    id: "study-design-described",
    requirementName: "Study design described",
    category: "Methods",
    severity: "High",
    relatedManuscriptSection: "Methods",
    applicable: () => true,
    passes: ({ methodsText }) => hasAny(methodsText, ["study design", "research design", "experimental design", "protocol", "approach", "framework", "methodological"]),
    evidenceBasis: ({ methodsText }) => hasText(methodsText) ? "Methods text was checked for study design, protocol, approach, or framework language." : "No methods text is available.",
    recommendedAuthorAction: "Describe the study design, protocol, or methodological approach in author-owned language."
  },
  {
    id: "data-sources-described",
    requirementName: "Data sources described",
    category: "Data Sources",
    severity: "High",
    relatedManuscriptSection: "Methods",
    applicable: () => true,
    passes: ({ methodsText, sourceDocuments }) => sourceDocuments.length > 0 || hasAny(methodsText, ["data source", "dataset", "corpus", "records", "archive", "survey", "interview", "field observation", "source material"]),
    evidenceBasis: ({ sourceDocuments }) => sourceDocuments.length > 0 ? `${sourceDocuments.length} source library records are available.` : "Source library has no records and methods text does not describe data/source inputs.",
    recommendedAuthorAction: "Identify the data, primary sources, corpus, field records, datasets, or source materials used."
  },
  {
    id: "sample-or-dataset-size",
    requirementName: "Sample size or dataset size described where applicable",
    category: "Sample/Data Size",
    severity: "Medium",
    relatedManuscriptSection: "Methods",
    applicable: (input) => isSampleSizeApplicable(input),
    passes: ({ methodsText }) => hasAny(methodsText, ["sample size", "dataset size", "n =", "n=", "participants", "observations", "records", "samples", "cases", "images", "documents"]),
    evidenceBasis: ({ researchFieldProfile }) => `${researchFieldProfile.name} commonly requires sample, dataset, participant, observation, or case detail when empirical data is used.`,
    recommendedAuthorAction: "State sample size, dataset size, corpus size, case count, participant count, or explain why it is not applicable."
  },
  {
    id: "software-tools-versions",
    requirementName: "Software, tools, or versions described where applicable",
    category: "Software/Tools",
    severity: "Medium",
    relatedManuscriptSection: "Methods",
    applicable: (input) => isSoftwareApplicable(input),
    passes: ({ methodsText }) => hasAny(methodsText, ["software", "version", "package", "library", "tool", "code", "repository", "python", "r ", "matlab", "stata", "spss", "environment"]),
    evidenceBasis: ({ researchFieldProfile }) => `${researchFieldProfile.name} reproducibility notes were checked for software/tool transparency where applicable.`,
    recommendedAuthorAction: "List software, tools, libraries, packages, versions, repositories, or analysis environments when they affect reproducibility."
  },
  {
    id: "parameters-settings",
    requirementName: "Parameters or settings described where applicable",
    category: "Parameters/Settings",
    severity: "Medium",
    relatedManuscriptSection: "Methods",
    applicable: (input) => isParameterApplicable(input),
    passes: ({ methodsText }) => hasAny(methodsText, ["parameter", "setting", "threshold", "hyperparameter", "configuration", "calibration", "criteria", "cutoff"]),
    evidenceBasis: ({ researchFieldProfile }) => `${researchFieldProfile.name} checks were reviewed for parameters, settings, calibration, criteria, or thresholds.`,
    recommendedAuthorAction: "Document parameters, settings, thresholds, calibration choices, inclusion criteria, or configuration details."
  },
  {
    id: "equations-models-assumptions",
    requirementName: "Equations, models, or assumptions described where applicable",
    category: "Models/Assumptions",
    severity: "Medium",
    relatedManuscriptSection: "Methods",
    applicable: (input) => isModelApplicable(input),
    passes: ({ methodsText }) => hasAny(methodsText, ["model", "equation", "assumption", "simulation", "algorithm", "estimator", "regression", "specification"]),
    evidenceBasis: ({ researchFieldProfile }) => `${researchFieldProfile.name} profile was checked for modeling, assumptions, equations, or specifications.`,
    recommendedAuthorAction: "State models, equations, assumptions, algorithms, or specifications that affect reproducibility."
  },
  {
    id: "experimental-protocol",
    requirementName: "Experimental protocol described where applicable",
    category: "Experimental Protocol",
    severity: "Medium",
    relatedManuscriptSection: "Methods",
    applicable: (input) => isExperimentalApplicable(input),
    passes: ({ methodsText }) => hasAny(methodsText, ["experiment", "protocol", "lab", "laboratory", "instrument", "measurement", "calibration", "procedure", "trial"]),
    evidenceBasis: ({ researchFieldProfile }) => `${researchFieldProfile.name} evidence expectations were checked for experimental or measurement protocol detail.`,
    recommendedAuthorAction: "Describe experimental protocol, measurement procedure, instruments, calibration, or trial workflow where applicable."
  },
  {
    id: "statistical-method",
    requirementName: "Statistical method described where applicable",
    category: "Statistical Methods",
    severity: "Medium",
    relatedManuscriptSection: "Methods",
    applicable: (input) => isStatisticsApplicable(input),
    passes: ({ methodsText }) => hasAny(methodsText, ["statistical", "statistics", "regression", "confidence interval", "p-value", "hypothesis", "variance", "model specification", "estimator", "test"]),
    evidenceBasis: ({ researchFieldProfile }) => `${researchFieldProfile.name} profile was checked for statistical method transparency where applicable.`,
    recommendedAuthorAction: "Describe statistical methods, model specifications, uncertainty measures, tests, estimators, or explain why statistics are not applicable."
  },
  {
    id: "code-availability",
    requirementName: "Code availability statement present where applicable",
    category: "Code Availability",
    severity: "Low",
    relatedManuscriptSection: "Data availability statement",
    applicable: (input) => isCodeApplicable(input),
    passes: ({ allText }) => hasAny(allText, ["code availability", "code repository", "github", "gitlab", "software repository", "analysis code", "source code"]),
    evidenceBasis: ({ researchFieldProfile }) => `${researchFieldProfile.name} profile indicates code/software transparency may affect reproducibility.`,
    recommendedAuthorAction: "Add a code availability statement or explain why code is not available or not applicable."
  },
  {
    id: "data-availability",
    requirementName: "Data availability statement present",
    category: "Data Availability",
    severity: "High",
    relatedManuscriptSection: "Data availability statement",
    applicable: () => true,
    passes: ({ dataAvailabilitySection, allText }) => Boolean(dataAvailabilitySection?.draftText.trim()) || hasAny(allText, ["data availability", "data are available", "data is available", "repository", "available upon request"]),
    evidenceBasis: ({ dataAvailabilitySection }) => dataAvailabilitySection?.draftText.trim() ? "Data availability statement section contains author-entered text." : "Data availability statement section is empty or no availability language was found.",
    recommendedAuthorAction: "Add a data availability statement that reflects actual author/source/data conditions."
  },
  {
    id: "uncertainty-limitations",
    requirementName: "Uncertainty or limitations described",
    category: "Uncertainty/Limitations",
    severity: "Medium",
    relatedManuscriptSection: "Discussion",
    applicable: () => true,
    passes: ({ allText }) => hasAny(allText, ["limitation", "uncertainty", "bias", "sensitivity", "confidence", "error", "threat to validity", "validity threat"]),
    evidenceBasis: () => "Discussion, conclusion, methods, and related sections were checked for limitation or uncertainty language.",
    recommendedAuthorAction: "Describe uncertainty, limitations, bias, sensitivity, error bounds, or validity constraints."
  },
  {
    id: "ethics-approval",
    requirementName: "Ethics or approval statement present where applicable",
    category: "Ethics/Approval",
    severity: "High",
    relatedManuscriptSection: "Methods",
    applicable: (input) => isEthicsApplicable(input),
    passes: ({ allText }) => hasAny(allText, ["ethics", "ethical approval", "irb", "institutional review", "consent", "permit", "approval", "privacy", "anonym"]),
    evidenceBasis: ({ journalProfile, researchFieldProfile }) => journalProfile.ethicsStatementRequired ? `${journalProfile.name} profile requires an ethics statement.` : `${researchFieldProfile.name} ethics/compliance notes indicate review may be required.`,
    recommendedAuthorAction: "Add the appropriate ethics, approval, consent, permit, privacy, or not-applicable statement for the study."
  }
];

function evaluateRule(input: RuleInput, rule: Rule): ReproducibilityChecklistItem {
  if (!rule.applicable(input)) {
    return {
      id: rule.id,
      requirementName: rule.requirementName,
      category: rule.category,
      status: "Not Applicable",
      severity: "Low",
      evidenceBasis: "Deterministic applicability rules did not identify this check as required for the current field/profile data.",
      recommendedAuthorAction: "No action required unless the author determines this item applies.",
      relatedManuscriptSection: rule.relatedManuscriptSection
    };
  }

  const passed = rule.passes(input);
  return {
    id: rule.id,
    requirementName: rule.requirementName,
    category: rule.category,
    status: passed ? "Complete" : rule.severity === "Critical" || rule.severity === "High" ? "Missing Critical Detail" : "Needs Review",
    severity: rule.severity,
    evidenceBasis: rule.evidenceBasis(input),
    recommendedAuthorAction: passed ? "Keep this detail linked to author-verified methods and source records during final review." : rule.recommendedAuthorAction,
    relatedManuscriptSection: rule.relatedManuscriptSection
  };
}

function evaluateFieldProfileCheck(input: RuleInput, check: string, index: number): ReproducibilityChecklistItem {
  const text = normalize(check);
  const passed = fieldProfileCheckPasses(input, text);
  return {
    id: `field-profile-${index}`,
    requirementName: check,
    category: "Field Profile",
    status: passed ? "Complete" : "Needs Review",
    severity: "Low",
    evidenceBasis: passed
      ? `${input.researchFieldProfile.name} reproducibility note appears represented by current methods/source/data text.`
      : `${input.researchFieldProfile.name} reproducibility note was not clearly represented in current project data.`,
    recommendedAuthorAction: passed ? "Verify this field-specific reproducibility detail during author review." : `Address this ${input.researchFieldProfile.name} reproducibility note if it applies: ${check}`,
    relatedManuscriptSection: "Methods"
  };
}

function fieldProfileCheckPasses(input: RuleInput, check: string) {
  if (check.includes("data") || check.includes("source")) {
    return input.sourceDocuments.length > 0 || hasAny(input.allText, ["data availability", "dataset", "source", "repository", "archive"]);
  }
  if (check.includes("assumption") || check.includes("model")) {
    return hasAny(input.methodsText, ["assumption", "model", "simulation", "equation", "specification"]);
  }
  if (check.includes("parameter") || check.includes("unit") || check.includes("calibration")) {
    return hasAny(input.methodsText, ["parameter", "unit", "calibration", "setting", "threshold"]);
  }
  if (check.includes("code") || check.includes("environment")) {
    return hasAny(input.allText, ["code", "software", "version", "repository", "environment"]);
  }
  if (check.includes("statistical") || check.includes("inclusion") || check.includes("criteria")) {
    return hasAny(input.methodsText, ["statistical", "inclusion", "criteria", "regression", "estimator"]);
  }

  return hasText(input.methodsText);
}

function checkToIssue(item: ReproducibilityChecklistItem): ReproducibilityIssue {
  return {
    id: crypto.randomUUID(),
    issueTitle: item.requirementName,
    category: item.category,
    severity: item.severity,
    explanation: `${item.requirementName} is marked ${item.status} by deterministic MVP rules.`,
    evidenceBasis: item.evidenceBasis,
    recommendedAuthorAction: item.recommendedAuthorAction,
    relatedManuscriptSection: item.relatedManuscriptSection
  };
}

function scoreChecks(checks: ReproducibilityChecklistItem[], integrityReview?: IntegrityReviewResult) {
  const applicable = checks.filter((check) => check.status !== "Not Applicable");
  if (applicable.length === 0) return 100;
  const penalty = applicable.reduce((total, check) => {
    if (check.status === "Complete") return total;
    if (check.severity === "Critical") return total + 25;
    if (check.severity === "High") return total + 16;
    if (check.severity === "Medium") return total + 9;
    return total + 4;
  }, 0);
  const integrityPenalty = Math.min(12, integrityReview?.issues.filter((issue) => issue.category === "Manuscript Completeness" || issue.category === "Evidence").length ?? 0);
  return Math.max(0, Math.min(100, 100 - penalty - integrityPenalty));
}

function deriveStatus(checks: ReproducibilityChecklistItem[]): ReproducibilityStatus {
  const applicable = checks.filter((check) => check.status !== "Not Applicable");
  if (applicable.length === 0) return "Not Applicable";
  if (applicable.some((check) => check.status === "Missing Critical Detail" && (check.severity === "Critical" || check.severity === "High"))) return "Missing Critical Detail";
  if (applicable.some((check) => check.status === "Needs Review" || check.status === "Missing Critical Detail")) return "Needs Review";
  return "Complete";
}

function summarizeSeverity(issues: ReproducibilityIssue[]): Record<IssueSeverity, number> {
  return {
    Critical: issues.filter((issue) => issue.severity === "Critical").length,
    High: issues.filter((issue) => issue.severity === "High").length,
    Medium: issues.filter((issue) => issue.severity === "Medium").length,
    Low: issues.filter((issue) => issue.severity === "Low").length
  };
}

function summarizeCategory(issues: ReproducibilityIssue[]): Record<ReproducibilityCategory, number> {
  return {
    Methods: issues.filter((issue) => issue.category === "Methods").length,
    "Data Sources": issues.filter((issue) => issue.category === "Data Sources").length,
    "Sample/Data Size": issues.filter((issue) => issue.category === "Sample/Data Size").length,
    "Software/Tools": issues.filter((issue) => issue.category === "Software/Tools").length,
    "Parameters/Settings": issues.filter((issue) => issue.category === "Parameters/Settings").length,
    "Models/Assumptions": issues.filter((issue) => issue.category === "Models/Assumptions").length,
    "Experimental Protocol": issues.filter((issue) => issue.category === "Experimental Protocol").length,
    "Statistical Methods": issues.filter((issue) => issue.category === "Statistical Methods").length,
    "Code Availability": issues.filter((issue) => issue.category === "Code Availability").length,
    "Data Availability": issues.filter((issue) => issue.category === "Data Availability").length,
    "Uncertainty/Limitations": issues.filter((issue) => issue.category === "Uncertainty/Limitations").length,
    "Ethics/Approval": issues.filter((issue) => issue.category === "Ethics/Approval").length,
    "Field Profile": issues.filter((issue) => issue.category === "Field Profile").length
  };
}

function findSection(sections: ManuscriptSection[], name: string) {
  return sections.find((section) => normalize(section.name).includes(name));
}

function isSampleSizeApplicable(input: RuleInput) {
  return hasAny(profileText(input), ["experimental data", "survey", "observational", "clinical", "dataset", "field observations", "benchmark datasets", "administrative data", "case materials"])
    || input.sourceDocuments.some((source) => source.sourceType === "Dataset")
    || hasAny(input.methodsText, ["sample", "participant", "dataset", "survey", "case", "observation"]);
}

function isSoftwareApplicable(input: RuleInput) {
  return hasAny(profileText(input), ["software", "code", "simulation", "model", "benchmark", "statistical", "comput"])
    || hasAny(input.methodsText, ["software", "code", "model", "simulation", "analysis", "algorithm"]);
}

function isParameterApplicable(input: RuleInput) {
  return hasAny(profileText(input), ["parameter", "calibration", "model", "simulation", "criteria", "protocol", "settings"])
    || hasAny(input.methodsText, ["parameter", "threshold", "calibration", "configuration", "criteria"]);
}

function isModelApplicable(input: RuleInput) {
  return hasAny(profileText(input), ["model", "simulation", "statistical", "algorithm", "equation", "assumption"])
    || hasAny(input.methodsText, ["model", "equation", "simulation", "algorithm", "assumption"]);
}

function isExperimentalApplicable(input: RuleInput) {
  return hasAny(profileText(input), ["experimental data", "lab measurements", "clinical", "trial", "field measurements", "instrument", "measurement"])
    || hasAny(input.methodsText, ["experiment", "laboratory", "measurement", "instrument", "trial"]);
}

function isStatisticsApplicable(input: RuleInput) {
  return hasAny(profileText(input), ["statistical", "survey", "clinical", "observational", "financial", "operational", "model", "regression"])
    || hasAny(input.methodsText, ["statistical", "regression", "hypothesis", "estimator", "sample"]);
}

function isCodeApplicable(input: RuleInput) {
  return hasAny(profileText(input), ["code", "software", "benchmark", "simulation", "ai", "model", "comput"])
    || hasAny(input.methodsText, ["code", "software", "python", "algorithm", "repository"]);
}

function isEthicsApplicable(input: RuleInput) {
  return input.journalProfile.ethicsStatementRequired
    || hasAny(profileText(input), ["ethics", "consent", "patient", "participant", "privacy", "irb", "permit", "indigenous", "community", "animal", "human"])
    || hasAny(input.allText, ["participant", "patient", "consent", "permit", "privacy", "human subjects"]);
}

function profileText(input: RuleInput) {
  return normalize([
    input.researchFieldProfile.name,
    ...input.researchFieldProfile.expectedEvidenceTypes,
    ...input.researchFieldProfile.reproducibilityChecks,
    ...input.researchFieldProfile.ethicsComplianceConsiderations,
    ...input.researchFieldProfile.fieldSpecificIntegrityChecks
  ].join(" "));
}

function hasAny(text: string, needles: string[]) {
  return needles.some((needle) => text.includes(needle));
}

function hasText(text: string) {
  return text.trim().length > 0;
}

function normalize(value: string) {
  return value.toLowerCase().replace(/\s+/g, " ").trim();
}

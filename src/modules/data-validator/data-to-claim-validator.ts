import type {
  AuditLogEvent,
  ClaimRiskScore,
  DataValidationItem,
  DataValidationResult,
  DataValidationStatus,
  EvidenceItem,
  EvidencePassport,
  IssueSeverity,
  ManuscriptSection,
  ReproducibilityReviewResult,
  SourceDocument
} from "@/modules/core/types";

export type DataToClaimValidationInput = {
  projectId: string;
  sourceDocuments: SourceDocument[];
  evidenceItems: EvidenceItem[];
  sections: ManuscriptSection[];
  evidencePassport?: EvidencePassport;
  claimRiskScores: ClaimRiskScore[];
  reproducibilityReview?: ReproducibilityReviewResult;
  auditEvents: AuditLogEvent[];
};

const strongLanguageTerms = ["proves", "confirms", "significant", "increase", "decrease", "improves", "reduces", "reduced", "increased", "decreased", "improved"];
const measurableTerms = ["increase", "decrease", "improves", "reduces", "reduced", "increased", "decreased", "improved", "significant", "%", "percent", "rate", "mean", "median", "sample", "dataset", "measured", "observed"];

export function runDataToClaimValidation(input: DataToClaimValidationInput): DataValidationResult {
  const now = new Date().toISOString();
  const datasetSources = input.sourceDocuments.filter(isDatasetLikeSource);
  const evidenceItems = input.evidenceItems.filter((item) => item.claim.trim());
  const dataAvailabilityPresent = hasDataAvailabilityStatement(input.sections);
  const items: DataValidationItem[] = [
    ...evidenceItems.map((item) => validateEvidenceClaim(input, item, datasetSources, dataAvailabilityPresent, now)),
    ...validateUnlinkedDatasets(input, datasetSources, evidenceItems, now),
    ...validateSectionClaims(input, evidenceItems, datasetSources, now)
  ];
  const score = scoreValidationItems(items);

  return {
    id: crypto.randomUUID(),
    projectId: input.projectId,
    reviewType: "MVP deterministic data-to-claim validation",
    score,
    scoreExplanation: [
      `Data-to-Claim validation score is ${score}/100.`,
      "This validator provides deterministic guidance only. It does not replace statistical review, expert judgement, or peer review.",
      "It uses existing source documents, dataset-like sources, evidence rows, manuscript sections, Evidence Passport, claim risk scores, reproducibility results, and audit logs."
    ].join(" "),
    items,
    statusSummary: summarizeStatus(items),
    severitySummary: summarizeSeverity(items),
    createdAt: now
  };
}

function validateEvidenceClaim(
  input: DataToClaimValidationInput,
  item: EvidenceItem,
  datasetSources: SourceDocument[],
  dataAvailabilityPresent: boolean,
  now: string
): DataValidationItem {
  const linkedSource = findLinkedSource(input.sourceDocuments, item);
  const linkedDataset = findLinkedDataset(datasetSources, item, linkedSource);
  const claimText = item.claim.trim();
  const hasExcerpt = Boolean(item.evidenceExcerpt.trim());
  const measurable = hasMeasurableLanguage(claimText);
  const strongLanguage = findStrongLanguage(claimText);
  const claimRisk = input.claimRiskScores.find((risk) => risk.evidenceItemId === item.id);
  const bases: string[] = [];
  let status: DataValidationStatus = "Supported";
  let severity: IssueSeverity = "Low";
  const actions: string[] = [];

  bases.push("Claim appears in the Evidence Matrix.");
  if (linkedSource) bases.push(`Linked source metadata found: ${linkedSource.title}.`);
  if (linkedDataset) bases.push(`Linked dataset-like source found: ${linkedDataset.title}.`);
  if (hasExcerpt) bases.push("Evidence excerpt is present.");
  if (claimRisk) bases.push(`Claim Risk Score is ${claimRisk.level} (${claimRisk.score}/100).`);
  if (input.evidencePassport) bases.push(`Evidence Passport status is ${input.evidencePassport.status}.`);
  if (input.reproducibilityReview) bases.push(`Reproducibility review score is ${input.reproducibilityReview.score}/100.`);
  if (input.auditEvents.some((event) => event.action.includes("evidence"))) bases.push("Audit log contains evidence-related events.");

  if (item.evidenceStrength === "Unsupported") {
    status = "Unsupported";
    severity = "Critical";
    actions.push("Do not use this claim until supported evidence is supplied and verified.");
  } else if (!hasExcerpt) {
    status = "Unsupported";
    severity = "High";
    actions.push("Add the source excerpt or dataset note that supports this claim.");
  } else if (measurable && !linkedDataset) {
    status = "Not Assessable";
    severity = "High";
    bases.push("Claim uses measurable/data language but no dataset-like source is linked.");
    actions.push("Link the claim to the relevant CSV, dataset, source document, or author-owned result before relying on it.");
  } else if (strongLanguage.length > 0 && (!linkedDataset || item.evidenceStrength !== "Strong")) {
    status = "Contradiction Risk";
    severity = item.evidenceStrength === "Weak" ? "High" : "Medium";
    bases.push(`Strong language detected: ${strongLanguage.join(", ")}.`);
    actions.push("Soften or verify strong language against the linked evidence/data before manuscript use.");
  } else if (item.evidenceStrength === "Weak" || item.evidenceStrength === "Moderate") {
    status = "Needs Review";
    severity = item.evidenceStrength === "Weak" ? "Medium" : "Low";
    actions.push("Review whether the evidence strength is sufficient for the claim wording.");
  }

  if (linkedDataset && item.needsAuthorReview) {
    status = escalateStatus(status, "Needs Review");
    severity = escalateSeverity(severity, "High");
    bases.push("Dataset-linked claim is not author verified.");
    actions.push("Complete author verification for this dataset-linked claim.");
  }

  if (linkedDataset && !dataAvailabilityPresent) {
    status = escalateStatus(status, "Needs Review");
    severity = escalateSeverity(severity, "High");
    bases.push("Dataset-linked claim exists, but the data availability statement is missing.");
    actions.push("Add a data availability statement that accurately reflects the linked dataset.");
  }

  if (claimRisk && (claimRisk.level === "Critical" || claimRisk.level === "High")) {
    status = escalateStatus(status, claimRisk.level === "Critical" ? "Unsupported" : "Needs Review");
    severity = escalateSeverity(severity, claimRisk.level === "Critical" ? "Critical" : "High");
    bases.push(`High claim-risk signal detected: ${claimRisk.categories.join(", ") || claimRisk.level}.`);
  }

  return {
    id: crypto.randomUUID(),
    projectId: input.projectId,
    evidenceItemId: item.id,
    claimText,
    linkedEvidence: {
      id: item.id,
      sourceTitle: item.sourceTitle,
      evidenceStrength: item.evidenceStrength
    },
    linkedSource: linkedSource ? { id: linkedSource.id, title: linkedSource.title, sourceType: linkedSource.sourceType } : item.sourceTitle ? { title: item.sourceTitle } : undefined,
    linkedDataset: linkedDataset ? { id: linkedDataset.id, title: linkedDataset.title, sourceType: linkedDataset.sourceType } : undefined,
    validationStatus: status,
    severity,
    explanation: explainStatus(status, item, linkedDataset, strongLanguage),
    evidenceBasis: bases.join(" "),
    recommendedAuthorAction: unique(actions).join(" ") || "Keep this claim linked to its evidence and re-check it during author review.",
    authorVerificationStatus: item.needsAuthorReview ? "Needs Review" : "Author verified",
    createdAt: now
  };
}

function validateUnlinkedDatasets(input: DataToClaimValidationInput, datasetSources: SourceDocument[], evidenceItems: EvidenceItem[], now: string): DataValidationItem[] {
  return datasetSources
    .filter((source) => !evidenceItems.some((item) => findLinkedDataset([source], item, source)))
    .map((source) => ({
      id: crypto.randomUUID(),
      projectId: input.projectId,
      claimText: `Dataset source not linked to any claim: ${source.title}`,
      linkedDataset: { id: source.id, title: source.title, sourceType: source.sourceType },
      linkedSource: { id: source.id, title: source.title, sourceType: source.sourceType },
      validationStatus: "Not Assessable",
      severity: "Medium",
      explanation: "A CSV/dataset-like source exists in the Source Library but is not linked to any Evidence Matrix claim.",
      evidenceBasis: `${source.title} is marked as ${source.sourceType}${source.fileName ? ` (${source.fileName})` : ""}. No evidence row links to this dataset source by title, DOI, URL, or notes.`,
      recommendedAuthorAction: "Link this dataset to relevant evidence rows or mark it as background/unused in project notes.",
      authorVerificationStatus: source.authorVerified ? "Author verified" : "Needs Review",
      createdAt: now
    }));
}

function validateSectionClaims(input: DataToClaimValidationInput, evidenceItems: EvidenceItem[], datasetSources: SourceDocument[], now: string): DataValidationItem[] {
  const evidenceText = evidenceItems.map((item) => normalize(item.claim)).filter(Boolean);
  return input.sections
    .filter((section) => /results|discussion/i.test(section.name))
    .flatMap((section) => extractCandidateClaims(section.draftText).map((claimText) => ({ section, claimText })))
    .filter(({ claimText }) => hasMeasurableLanguage(claimText) || findStrongLanguage(claimText).length > 0)
    .filter(({ claimText }) => !evidenceText.some((claim) => overlapsMeaningfully(normalize(claimText), claim)))
    .map(({ section, claimText }) => ({
      id: crypto.randomUUID(),
      projectId: input.projectId,
      manuscriptSection: section.name,
      claimText,
      validationStatus: datasetSources.length > 0 ? "Needs Review" : "Not Assessable",
      severity: datasetSources.length > 0 ? "High" : "Medium",
      explanation: "A results/discussion sentence appears to contain measurable or strong claim language but is not linked to an Evidence Matrix row.",
      evidenceBasis: `${section.name} contains claim-like text. No matching Evidence Matrix claim was found. ${datasetSources.length} dataset-like sources are available.`,
      recommendedAuthorAction: "Add or link an Evidence Matrix row with the relevant source excerpt/dataset support, or revise the manuscript text.",
      authorVerificationStatus: "Needs Review",
      createdAt: now
    }));
}

function isDatasetLikeSource(source: SourceDocument) {
  const text = normalize(`${source.title} ${source.notes} ${source.fileName ?? ""} ${source.fileMimeType ?? ""}`);
  return source.sourceType === "Dataset"
    || source.fileName?.toLowerCase().endsWith(".csv")
    || source.fileMimeType?.includes("csv")
    || text.includes("dataset")
    || text.includes("csv");
}

function findLinkedSource(sources: SourceDocument[], item: EvidenceItem) {
  const title = normalize(item.sourceTitle);
  const locator = normalize(item.doiOrUrl);
  return sources.find((source) => (
    (title && normalize(source.title) === title)
    || (locator && (normalize(source.doi) === locator || normalize(source.url) === locator))
    || (title && normalize(item.notes).includes(normalize(source.title)))
  ));
}

function findLinkedDataset(datasetSources: SourceDocument[], item: EvidenceItem, linkedSource?: SourceDocument) {
  if (linkedSource && isDatasetLikeSource(linkedSource)) return linkedSource;
  const text = normalize(`${item.sourceTitle} ${item.doiOrUrl} ${item.notes}`);
  return datasetSources.find((source) => {
    const title = normalize(source.title);
    return (title && text.includes(title))
      || (source.doi && text.includes(normalize(source.doi)))
      || (source.url && text.includes(normalize(source.url)));
  });
}

function hasDataAvailabilityStatement(sections: ManuscriptSection[]) {
  const section = sections.find((item) => normalize(item.name).includes("data availability"));
  const allText = normalize(sections.map((item) => item.draftText).join(" "));
  return Boolean(section?.draftText.trim()) || allText.includes("data availability") || allText.includes("data are available") || allText.includes("data is available");
}

function findStrongLanguage(text: string) {
  const normalized = normalize(text);
  return strongLanguageTerms.filter((term) => normalized.includes(term));
}

function hasMeasurableLanguage(text: string) {
  const normalized = normalize(text);
  return measurableTerms.some((term) => normalized.includes(term)) || /\b\d+(\.\d+)?\b/.test(text);
}

function extractCandidateClaims(text: string) {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length >= 35)
    .slice(0, 12);
}

function overlapsMeaningfully(a: string, b: string) {
  if (!a || !b) return false;
  if (a.includes(b) || b.includes(a)) return true;
  const aWords = new Set(a.split(/\W+/).filter((word) => word.length > 4));
  const bWords = new Set(b.split(/\W+/).filter((word) => word.length > 4));
  const shared = [...aWords].filter((word) => bWords.has(word)).length;
  return shared >= 5;
}

function explainStatus(status: DataValidationStatus, item: EvidenceItem, linkedDataset: SourceDocument | undefined, strongLanguage: string[]) {
  if (status === "Supported") return "The claim has an evidence row, evidence excerpt, and no deterministic data-support gap was detected.";
  if (status === "Unsupported") return "The claim is unsupported or lacks the evidence excerpt needed for deterministic validation.";
  if (status === "Contradiction Risk") return `The claim uses strong or directional language${strongLanguage.length > 0 ? ` (${strongLanguage.join(", ")})` : ""} without sufficient linked data support.`;
  if (status === "Not Assessable") return linkedDataset
    ? "The linked dataset cannot be assessed by the MVP without author/statistical review."
    : "The MVP cannot assess this claim because no dataset-like source is linked.";
  if (item.evidenceStrength === "Weak" || item.evidenceStrength === "Moderate") return "The claim has evidence, but evidence strength or data linkage requires author review.";
  return "The claim requires author review before it can be treated as data-supported.";
}

function scoreValidationItems(items: DataValidationItem[]) {
  if (items.length === 0) return 100;
  const penalty = items.reduce((total, item) => {
    if (item.validationStatus === "Supported") return total;
    if (item.validationStatus === "Unsupported") return total + 18;
    if (item.validationStatus === "Contradiction Risk") return total + 14;
    if (item.validationStatus === "Not Assessable") return total + 10;
    return total + 6;
  }, 0);
  return Math.max(0, Math.min(100, 100 - penalty));
}

function summarizeStatus(items: DataValidationItem[]): Record<DataValidationStatus, number> {
  return {
    Supported: items.filter((item) => item.validationStatus === "Supported").length,
    "Needs Review": items.filter((item) => item.validationStatus === "Needs Review").length,
    Unsupported: items.filter((item) => item.validationStatus === "Unsupported").length,
    "Not Assessable": items.filter((item) => item.validationStatus === "Not Assessable").length,
    "Contradiction Risk": items.filter((item) => item.validationStatus === "Contradiction Risk").length
  };
}

function summarizeSeverity(items: DataValidationItem[]): Record<IssueSeverity, number> {
  return {
    Critical: items.filter((item) => item.severity === "Critical").length,
    High: items.filter((item) => item.severity === "High").length,
    Medium: items.filter((item) => item.severity === "Medium").length,
    Low: items.filter((item) => item.severity === "Low").length
  };
}

function escalateStatus(current: DataValidationStatus, next: DataValidationStatus): DataValidationStatus {
  const rank: Record<DataValidationStatus, number> = {
    Supported: 0,
    "Needs Review": 1,
    "Not Assessable": 2,
    "Contradiction Risk": 3,
    Unsupported: 4
  };
  return rank[next] > rank[current] ? next : current;
}

function escalateSeverity(current: IssueSeverity, next: IssueSeverity): IssueSeverity {
  const rank: Record<IssueSeverity, number> = { Low: 0, Medium: 1, High: 2, Critical: 3 };
  return rank[next] > rank[current] ? next : current;
}

function unique(values: string[]) {
  return Array.from(new Set(values.filter(Boolean)));
}

function normalize(value: string) {
  return value.toLowerCase().replace(/\s+/g, " ").trim();
}

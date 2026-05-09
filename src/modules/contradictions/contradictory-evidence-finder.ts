import type {
  ClaimRiskScore,
  ContradictionReviewResult,
  ContradictionRiskItem,
  ContradictionStatus,
  DataValidationResult,
  DocumentChunk,
  EvidenceItem,
  EvidenceProposal,
  IssueSeverity,
  ManuscriptSection,
  SourceDocument,
  SourceGroundedContextPacket
} from "@/modules/core/types";

export type ContradictionReviewInput = {
  projectId: string;
  evidenceItems: EvidenceItem[];
  sourceDocuments: SourceDocument[];
  documentChunks: DocumentChunk[];
  contextPacket?: SourceGroundedContextPacket | null;
  evidenceProposals: EvidenceProposal[];
  claimRiskScores: ClaimRiskScore[];
  dataValidationResult?: DataValidationResult;
  sections: ManuscriptSection[];
};

const strongLanguageTerms = ["proves", "confirms", "significant", "always", "never", "increase", "decrease", "improves", "reduces", "eliminates", "guarantees"];
const cautionaryTerms = ["may", "uncertain", "limited", "mixed", "inconsistent", "however", "although", "contrary", "not significant", "no evidence", "failed to"];

export function runContradictionReview(input: ContradictionReviewInput): ContradictionReviewResult {
  const now = new Date().toISOString();
  const evidenceItems = input.evidenceItems.filter((item) => item.claim.trim());
  const items = [
    ...evidenceItems.map((item) => reviewEvidenceItem(input, item, now)),
    ...reviewUnlinkedSources(input, evidenceItems, now),
    ...reviewManuscriptBalance(input, evidenceItems, now)
  ].filter((item): item is ContradictionRiskItem => Boolean(item));
  const score = scoreItems(items);

  return {
    id: crypto.randomUUID(),
    projectId: input.projectId,
    reviewType: "MVP deterministic contradiction-risk review",
    score,
    scoreExplanation: [
      `Contradiction-risk score is ${score}/100.`,
      "This tool provides deterministic contradiction-risk guidance only. It does not replace expert literature review or peer review.",
      "No semantic contradiction detection, opposing evidence generation, or new claim generation is performed."
    ].join(" "),
    items,
    statusSummary: summarizeStatus(items),
    severitySummary: summarizeSeverity(items),
    createdAt: now
  };
}

function reviewEvidenceItem(input: ContradictionReviewInput, item: EvidenceItem, now: string): ContradictionRiskItem {
  const source = findLinkedSource(input.sourceDocuments, item);
  const linkedSourceCount = countLinkedSources(input.sourceDocuments, item);
  const sourceDiversity = countSourceDiversity(input.evidenceItems, item.claim);
  const cautionTerms = findTerms(item.evidenceExcerpt, cautionaryTerms);
  const strongTerms = findTerms(item.claim, strongLanguageTerms);
  const claimRisk = input.claimRiskScores.find((risk) => risk.evidenceItemId === item.id);
  const dataValidation = input.dataValidationResult?.items.find((validation) => validation.evidenceItemId === item.id || normalize(validation.claimText) === normalize(item.claim));
  const linkedChunkCount = source ? input.documentChunks.filter((chunk) => chunk.sourceDocumentId === source.id).length : 0;
  const retrievedMatchCount = source ? input.contextPacket?.matches.filter((match) => match.source.id === source.id).length ?? 0 : 0;
  const bases: string[] = [];
  const actions: string[] = [];
  let status: ContradictionStatus = "No Issue Detected";
  let severity: IssueSeverity = "Low";

  bases.push(`Evidence strength is ${item.evidenceStrength}.`);
  if (source) bases.push(`Linked source metadata found: ${source.title}.`);
  if (linkedChunkCount > 0) bases.push(`Linked source has ${linkedChunkCount} stored document chunk(s).`);
  if (retrievedMatchCount > 0) bases.push(`Current context packet includes ${retrievedMatchCount} retrieved match(es) from the linked source.`);
  if (linkedSourceCount <= 1) bases.push(`Claim appears linked to ${linkedSourceCount || 0} source record(s).`);
  if (claimRisk) bases.push(`Claim Risk Score is ${claimRisk.level} (${claimRisk.score}/100).`);
  if (dataValidation) bases.push(`Data validation status is ${dataValidation.validationStatus}.`);
  if (input.contextPacket?.matches.length) bases.push(`Current context packet contains ${input.contextPacket.matches.length} retrieved chunk(s).`);
  if (input.evidenceProposals.some((proposal) => normalize(proposal.proposedClaim) === normalize(item.claim))) bases.push("Evidence Agent proposal exists for this claim.");

  if (item.evidenceStrength === "Unsupported") {
    status = "Weak Support";
    severity = "Critical";
    actions.push("Do not present this claim until supported evidence is added and author verified.");
  } else if (item.evidenceStrength === "Weak") {
    status = "Weak Support";
    severity = "High";
    actions.push("Add stronger source support or narrow the claim language.");
  }

  if (strongTerms.length > 0 && item.evidenceStrength !== "Strong") {
    status = escalateStatus(status, "Needs Balance");
    severity = escalateSeverity(severity, "High");
    bases.push(`Strong claim language detected: ${strongTerms.join(", ")}.`);
    actions.push("Balance or soften strong wording unless strong, author-verified evidence supports it.");
  }

  if (item.claimType === "Inference" && sourceDiversity < 2) {
    status = escalateStatus(status, "Needs Balance");
    severity = escalateSeverity(severity, "Medium");
    bases.push(`Inference claim has ${sourceDiversity} distinct linked source title(s) among similar evidence rows.`);
    actions.push("Add source diversity or explicitly frame this as a limited inference.");
  }

  if (linkedSourceCount <= 1) {
    status = escalateStatus(status, "Weak Support");
    severity = escalateSeverity(severity, "Medium");
    actions.push("Consider additional sources or a limitations note when relying on a single source.");
  }

  if (claimRisk?.level === "High" || claimRisk?.level === "Critical") {
    status = escalateStatus(status, claimRisk.level === "Critical" ? "Potential Contradiction" : "Needs Balance");
    severity = escalateSeverity(severity, claimRisk.level === "Critical" ? "High" : "Medium");
    actions.push("Resolve related Claim Risk Score findings before relying on this claim.");
  }

  if (!item.doiOrUrl.trim() || !item.sourceTitle.trim() || !item.authors.trim() || !item.year.trim()) {
    status = escalateStatus(status, "Not Assessable");
    severity = escalateSeverity(severity, "Medium");
    bases.push("Source metadata, DOI/URL, authors, or year is incomplete.");
    actions.push("Complete source metadata so the claim can be checked against its source.");
  }

  if (cautionTerms.length > 0) {
    status = escalateStatus(status, "Potential Contradiction");
    severity = escalateSeverity(severity, "High");
    bases.push(`Cautionary excerpt terms detected: ${cautionTerms.join(", ")}.`);
    actions.push("Review whether the excerpt weakens or limits the claim, and add balanced discussion if needed.");
  }

  if (dataValidation?.validationStatus === "Contradiction Risk" || dataValidation?.validationStatus === "Unsupported") {
    status = escalateStatus(status, "Potential Contradiction");
    severity = escalateSeverity(severity, dataValidation.validationStatus === "Unsupported" ? "Critical" : "High");
    actions.push("Resolve related Data Validator findings before using this claim.");
  }

  return {
    id: crypto.randomUUID(),
    projectId: input.projectId,
    evidenceItemId: item.id,
    relatedClaim: item.claim,
    relatedSourceOrEvidence: {
      id: source?.id ?? item.id,
      title: source?.title || item.sourceTitle || "Source metadata missing",
      evidenceStrength: item.evidenceStrength
    },
    status,
    severity,
    explanation: explainStatus(status, item, cautionTerms),
    evidenceBasis: bases.join(" "),
    recommendedAuthorAction: unique(actions).join(" ") || "No deterministic contradiction-risk signal was detected. Continue normal author verification.",
    authorVerificationStatus: item.needsAuthorReview ? "Needs Review" : "Author verified",
    createdAt: now
  };
}

function reviewUnlinkedSources(input: ContradictionReviewInput, evidenceItems: EvidenceItem[], now: string): ContradictionRiskItem[] {
  return input.sourceDocuments
    .filter((source) => !evidenceItems.some((item) => findLinkedSource([source], item)))
    .map((source) => ({
      id: crypto.randomUUID(),
      projectId: input.projectId,
      relatedClaim: `Source not linked to any claim: ${source.title}`,
      relatedSourceOrEvidence: { id: source.id, title: source.title },
      status: "Not Assessable",
      severity: "Low",
      explanation: "A source exists in the library but is not linked to an Evidence Matrix claim.",
      evidenceBasis: `${source.title} is present in the Source Library, but no evidence row links to it by title, DOI, or URL.`,
      recommendedAuthorAction: "Decide whether this source should support, weaken, or contextualize a claim, or mark it as unused/background.",
      authorVerificationStatus: source.authorVerified ? "Author verified" : "Needs Review",
      createdAt: now
    }));
}

function reviewManuscriptBalance(input: ContradictionReviewInput, evidenceItems: EvidenceItem[], now: string): ContradictionRiskItem[] {
  const highRiskEvidence = evidenceItems.filter((item) => item.evidenceStrength === "Weak" || item.evidenceStrength === "Unsupported" || item.claimType === "Inference");
  const allText = normalize(input.sections.map((section) => section.draftText).join(" "));
  const conclusionText = input.sections
    .filter((section) => /conclusion|discussion|results/i.test(section.name))
    .map((section) => section.draftText)
    .join(" ");
  const strongConclusionTerms = findTerms(conclusionText, strongLanguageTerms);
  const limitationPresent = ["limitation", "uncertain", "uncertainty", "mixed", "inconsistent", "caution", "however", "although"].some((term) => allText.includes(term));
  const items: ContradictionRiskItem[] = [];

  if (highRiskEvidence.length > 0 && strongConclusionTerms.length > 0) {
    items.push({
      id: crypto.randomUUID(),
      projectId: input.projectId,
      relatedClaim: "Manuscript conclusion/discussion strength may exceed available evidence strength.",
      status: "Needs Balance",
      severity: "High",
      explanation: "Conclusion, discussion, or results text uses strong language while Evidence Matrix contains weak, unsupported, or inference-based claims.",
      evidenceBasis: `Strong section terms detected: ${strongConclusionTerms.join(", ")}. High-risk evidence rows: ${highRiskEvidence.length}.`,
      recommendedAuthorAction: "Balance the conclusion/discussion language against the weakest relevant evidence and add limitations where appropriate.",
      authorVerificationStatus: "Needs Review",
      createdAt: now
    });
  }

  if (highRiskEvidence.length > 0 && !limitationPresent) {
    items.push({
      id: crypto.randomUUID(),
      projectId: input.projectId,
      relatedClaim: "Missing limitations discussion where evidence risk is high.",
      status: "Needs Balance",
      severity: "Medium",
      explanation: "Evidence risk is present, but the manuscript sections do not contain deterministic limitation or uncertainty language.",
      evidenceBasis: `High-risk evidence rows: ${highRiskEvidence.length}. No limitations/uncertainty terms detected in manuscript sections.`,
      recommendedAuthorAction: "Add a limitations or uncertainty discussion grounded in the actual evidence base.",
      authorVerificationStatus: "Needs Review",
      createdAt: now
    });
  }

  return items;
}

function findLinkedSource(sources: SourceDocument[], item: EvidenceItem) {
  const title = normalize(item.sourceTitle);
  const locator = normalize(item.doiOrUrl);
  return sources.find((source) => (
    (title && normalize(source.title) === title)
    || (locator && (normalize(source.doi) === locator || normalize(source.url) === locator))
  ));
}

function countLinkedSources(sources: SourceDocument[], item: EvidenceItem) {
  const source = findLinkedSource(sources, item);
  if (source) return 1;
  return item.sourceTitle.trim() ? 1 : 0;
}

function countSourceDiversity(items: EvidenceItem[], claim: string) {
  const claimWords = importantWords(claim);
  const related = items.filter((item) => {
    const words = importantWords(item.claim);
    const overlap = [...claimWords].filter((word) => words.has(word)).length;
    return overlap >= 3;
  });
  return new Set(related.map((item) => normalize(item.sourceTitle)).filter(Boolean)).size;
}

function importantWords(value: string) {
  return new Set(normalize(value).split(/\W+/).filter((word) => word.length > 4));
}

function findTerms(text: string, terms: string[]) {
  const normalized = normalize(text);
  return terms.filter((term) => normalized.includes(term));
}

function explainStatus(status: ContradictionStatus, item: EvidenceItem, cautionTerms: string[]) {
  if (status === "No Issue Detected") return "No deterministic contradiction-risk signal was detected for this claim.";
  if (status === "Weak Support") return `The claim is supported by ${item.evidenceStrength.toLowerCase()} evidence or limited source diversity.`;
  if (status === "Potential Contradiction") return cautionTerms.length > 0
    ? `The evidence excerpt contains cautionary language (${cautionTerms.join(", ")}) that may weaken or complicate the claim.`
    : "Related validation signals indicate this claim may require contradiction-risk review.";
  if (status === "Needs Balance") return "The claim may need more balanced wording, more source diversity, or explicit limitations.";
  return "The claim cannot be assessed deterministically because source or evidence linkage is incomplete.";
}

function scoreItems(items: ContradictionRiskItem[]) {
  if (items.length === 0) return 100;
  const penalty = items.reduce((total, item) => {
    if (item.status === "No Issue Detected") return total;
    if (item.status === "Potential Contradiction") return total + 16;
    if (item.status === "Weak Support") return total + 12;
    if (item.status === "Needs Balance") return total + 9;
    return total + 6;
  }, 0);
  return Math.max(0, Math.min(100, 100 - penalty));
}

function summarizeStatus(items: ContradictionRiskItem[]): Record<ContradictionStatus, number> {
  return {
    "No Issue Detected": items.filter((item) => item.status === "No Issue Detected").length,
    "Needs Balance": items.filter((item) => item.status === "Needs Balance").length,
    "Potential Contradiction": items.filter((item) => item.status === "Potential Contradiction").length,
    "Weak Support": items.filter((item) => item.status === "Weak Support").length,
    "Not Assessable": items.filter((item) => item.status === "Not Assessable").length
  };
}

function summarizeSeverity(items: ContradictionRiskItem[]): Record<IssueSeverity, number> {
  return {
    Critical: items.filter((item) => item.severity === "Critical").length,
    High: items.filter((item) => item.severity === "High").length,
    Medium: items.filter((item) => item.severity === "Medium").length,
    Low: items.filter((item) => item.severity === "Low").length
  };
}

function escalateStatus(current: ContradictionStatus, next: ContradictionStatus): ContradictionStatus {
  const rank: Record<ContradictionStatus, number> = {
    "No Issue Detected": 0,
    "Not Assessable": 1,
    "Needs Balance": 2,
    "Weak Support": 3,
    "Potential Contradiction": 4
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

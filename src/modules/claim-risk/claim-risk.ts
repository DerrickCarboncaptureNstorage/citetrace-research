import type {
  AiUseDisclosureRecord,
  ClaimRiskCategory,
  ClaimRiskLevel,
  ClaimRiskScore,
  EvidenceItem,
  IntegrityReviewResult,
  JournalComplianceReview,
  ReviewerRiskSimulationResult,
  RetrievalSource,
  SourceDocument
} from "@/modules/core/types";

export type ClaimRiskScoringInput = {
  projectId: string;
  evidenceItems: EvidenceItem[];
  sourceDocuments: SourceDocument[];
  complianceReview?: JournalComplianceReview;
  integrityReview?: IntegrityReviewResult;
  reviewerRiskSimulation?: ReviewerRiskSimulationResult;
  aiDisclosure?: AiUseDisclosureRecord;
};

export function scoreClaims(input: ClaimRiskScoringInput): ClaimRiskScore[] {
  return input.evidenceItems.map((item) => scoreClaim(input, item));
}

export function summarizeClaimRisks(scores: ClaimRiskScore[]) {
  const total = scores.length;
  const highestRiskClaims = [...scores]
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map((score) => ({
      evidenceItemId: score.evidenceItemId,
      claimText: score.claimText,
      score: score.score,
      level: score.level,
      categories: score.categories
    }));

  return {
    totalClaims: total,
    low: scores.filter((score) => score.level === "Low").length,
    medium: scores.filter((score) => score.level === "Medium").length,
    high: scores.filter((score) => score.level === "High").length,
    critical: scores.filter((score) => score.level === "Critical").length,
    averageScore: total === 0 ? 0 : Math.round(scores.reduce((sum, score) => sum + score.score, 0) / total),
    highestRiskClaims
  };
}

function scoreClaim(input: ClaimRiskScoringInput, item: EvidenceItem): ClaimRiskScore {
  const categories = new Set<ClaimRiskCategory>();
  let score = 5;
  const basis: string[] = [];
  const source = findLinkedSource(input.sourceDocuments, item);
  const retrievalSource = inferRetrievalSource(item, source);

  if (item.evidenceStrength === "Unsupported") {
    score += 45;
    categories.add("Unsupported claim");
    basis.push("Evidence strength is Unsupported.");
  } else if (item.evidenceStrength === "Weak") {
    score += 25;
    categories.add("Weak evidence");
    basis.push("Evidence strength is Weak.");
  } else if (item.evidenceStrength === "Moderate") {
    score += 10;
    basis.push("Evidence strength is Moderate.");
  } else {
    basis.push("Evidence strength is Strong.");
  }

  if (!item.claim.trim()) {
    score += 10;
    categories.add("Source traceability gap");
    basis.push("Claim text is empty.");
  }

  if (!item.doiOrUrl.trim()) {
    score += 18;
    categories.add("Missing DOI/URL");
    categories.add("Missing citation");
    basis.push("Evidence row has no DOI or URL.");
  }

  if (!item.sourceTitle.trim() || !item.authors.trim() || !item.year.trim()) {
    score += 14;
    categories.add("Source traceability gap");
    basis.push("Source title, authors, or year is incomplete.");
  }

  if (item.needsAuthorReview) {
    score += 18;
    categories.add("Unverified by author");
    basis.push("Evidence row is marked as needing author review.");
  }

  if (item.claimType === "Inference") {
    score += 12;
    categories.add("Inference risk");
    basis.push("Claim type is Inference.");
  }

  if (item.evidenceExcerpt.trim().length < 120) {
    score += 12;
    categories.add("Source traceability gap");
    basis.push("Evidence excerpt is short or incomplete.");
  }

  if (retrievalSource === "RAG" && input.aiDisclosure?.status !== "Approved") {
    score += 10;
    categories.add("Responsible AI review gap");
    basis.push("Evidence appears RAG-derived and AI-use disclosure is not approved.");
  }

  if (input.complianceReview?.issues.some((issue) => issue.status === "Missing" || issue.status === "Needs Review")) {
    score += 8;
    categories.add("Journal compliance dependency");
    basis.push("Journal compliance review has unresolved items.");
  }

  if (input.integrityReview?.issues.some((issue) => issue.relatedId === item.id || /unsupported|weak|doi|url|author review/i.test(issue.issueTitle))) {
    score += 8;
    categories.add("Overclaiming risk");
    basis.push("Integrity review contains related evidence, citation, or author-review warnings.");
  }

  if (input.reviewerRiskSimulation?.risks.some((risk) => risk.category === "Overclaiming risk" || risk.category === "Evidence support risk" || risk.relatedSectionOrEvidenceId === item.id)) {
    score += 8;
    categories.add("Overclaiming risk");
    basis.push("Reviewer Risk Simulation contains evidence-support or overclaiming risks.");
  }

  const finalScore = clamp(score);
  const level = riskLevel(finalScore);
  const categoryList = Array.from(categories);

  return {
    id: crypto.randomUUID(),
    projectId: input.projectId,
    evidenceItemId: item.id,
    userId: item.userId,
    claimText: item.claim,
    score: finalScore,
    level,
    categories: categoryList,
    riskExplanation: categoryList.length > 0
      ? `Claim risk is ${level} because ${categoryList.join(", ").toLowerCase()} were detected by deterministic rules.`
      : "Claim risk is Low because no major deterministic risk category was detected.",
    evidenceBasis: basis.join(" "),
    recommendedAuthorAction: recommendedAction(level, categoryList),
    authorVerificationStatus: item.needsAuthorReview ? "Needs Review" : "Author verified",
    linkedSourceMetadata: {
      sourceTitle: item.sourceTitle,
      authors: item.authors,
      year: item.year,
      doiOrUrl: item.doiOrUrl,
      retrievalSource
    },
    createdAt: new Date().toISOString()
  };
}

function findLinkedSource(sources: SourceDocument[], item: EvidenceItem) {
  const title = normalize(item.sourceTitle);
  const doiOrUrl = normalize(item.doiOrUrl);
  return sources.find((source) => (
    (title && normalize(source.title) === title)
    || (doiOrUrl && (normalize(source.doi) === doiOrUrl || normalize(source.url) === doiOrUrl))
  ));
}

function inferRetrievalSource(item: EvidenceItem, source?: SourceDocument): RetrievalSource {
  const text = `${item.notes} ${source?.sourceType ?? ""}`.toLowerCase();
  if (text.includes("uploaded pdf") || text.includes("pdf")) return "Uploaded PDF";
  if (text.includes("dataset") || item.claimType === "Author's own result") return "Dataset";
  if (text.includes("rag") || text.includes("evidence agent")) return "RAG";
  return "Manual";
}

function riskLevel(score: number): ClaimRiskLevel {
  if (score >= 80) return "Critical";
  if (score >= 60) return "High";
  if (score >= 35) return "Medium";
  return "Low";
}

function recommendedAction(level: ClaimRiskLevel, categories: ClaimRiskCategory[]) {
  if (level === "Critical") {
    return "Do not use this claim in manuscript text until unsupported evidence, citation gaps, and author verification issues are resolved.";
  }
  if (categories.includes("Missing DOI/URL") || categories.includes("Missing citation")) {
    return "Add a verifiable DOI, URL, repository locator, or source identifier and re-check the claim against the source.";
  }
  if (categories.includes("Unverified by author")) {
    return "Complete author verification and confirm the excerpt supports the claim before approval.";
  }
  if (categories.includes("Inference risk")) {
    return "Narrow the language and make the inference boundary explicit.";
  }
  return "Keep the claim linked to its source and re-check it during final author review.";
}

function clamp(value: number) {
  return Math.min(100, Math.max(0, value));
}

function normalize(value: string) {
  return value.toLowerCase().trim();
}

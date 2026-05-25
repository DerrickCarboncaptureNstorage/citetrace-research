import type { AiDisclosureAnswers, AiDisclosureStatus, AiUseDisclosureRecord, AuditLogEvent, ClaimRiskCategory, ClaimRiskLevel, ClaimRiskScore, ComplianceStatus, ContradictionReviewResult, ContradictionRiskItem, ContradictionStatus, DataValidationItem, DataValidationResult, DataValidationStatus, DocumentChunk, DraftAgentOutput, DraftAgentOutputStatus, DraftReadinessItem, DraftReadinessStatus, DraftSection, EvidenceItem, EvidencePassport, EvidencePassportAudience, EvidencePassportStatus, IntegrityCategory, IntegrityIssue, IntegrityReviewResult, IssueSeverity, JournalComplianceIssue, JournalComplianceReview, ManuscriptProject, ManuscriptSection, ProjectStatus, RagRun, RagRunStatus, RejectionRiskCategory, RejectionRiskItem, RejectionRiskMapResult, RejectionRiskStatus, RejectionRiskWorkspaceModule, ReproducibilityCategory, ReproducibilityChecklistItem, ReproducibilityIssue, ReproducibilityReviewResult, ReproducibilityStatus, RetrievalSource, ReviewerRiskCategory, ReviewerRiskItem, ReviewerRiskSimulationResult, ReviewStatus, SourceDocument, SourceIngestionStatus, SourceType, SourceVerificationStatus } from "@/modules/core/types";

type ProjectRow = {
  id: string;
  user_id?: string | null;
  title: string;
  research_field: string;
  article_type: string;
  abstract_or_idea?: string | null;
  target_journal: string;
  journal_profile_id?: string | null;
  journal_profile_key?: string | null;
  selected_journal_id?: string | null;
  keywords?: string[] | null;
  status: string;
  created_at: string;
  updated_at: string;
};

type EvidenceRow = {
  id: string;
  user_id?: string | null;
  project_id: string;
  claim: string;
  source_title: string;
  authors: string;
  year?: string | null;
  doi_or_url?: string | null;
  evidence_excerpt?: string | null;
  evidence_strength: EvidenceItem["evidenceStrength"];
  claim_type: EvidenceItem["claimType"];
  needs_author_review: boolean;
  notes?: string | null;
};

type SectionRow = {
  id: string;
  user_id?: string | null;
  project_id: string;
  section_name: string;
  draft_text: string;
  linked_evidence_count: number;
  unsupported_claim_count: number;
  author_review_status: string;
  updated_at: string;
};

type AuditRow = {
  id: string;
  user_id?: string | null;
  project_id?: string | null;
  action: string;
  actor: string;
  details?: string | null;
  created_at: string;
};

type SourceDocumentRow = {
  id: string;
  user_id?: string | null;
  project_id: string;
  title: string;
  authors: string;
  year?: string | null;
  doi?: string | null;
  url?: string | null;
  venue?: string | null;
  source_type: string;
  verification_status: string;
  author_verified: boolean;
  notes?: string | null;
  storage_path?: string | null;
  file_name?: string | null;
  file_mime_type?: string | null;
  file_size?: number | null;
  ingestion_status?: string | null;
  chunk_count?: number | null;
  last_ingested_at?: string | null;
  created_at: string;
  updated_at: string;
};

type DocumentChunkRow = {
  id: string;
  user_id?: string | null;
  project_id: string;
  source_document_id: string;
  chunk_index: number;
  content: string;
  page_number?: number | null;
  section_heading?: string | null;
  token_count?: number | null;
  embedding_status?: string | null;
  embedding_model?: string | null;
  embedding_dimensions?: number | null;
  metadata?: Record<string, unknown> | null;
  created_at: string;
};

type RagRunRow = {
  id: string;
  user_id?: string | null;
  project_id: string;
  run_type: "ingestion" | "embedding" | "retrieval" | "context_packet";
  status: string;
  input?: Record<string, unknown> | null;
  output?: Record<string, unknown> | null;
  message?: string | null;
  created_at: string;
  updated_at: string;
};

type JournalComplianceReviewRow = {
  id: string;
  user_id?: string | null;
  project_id: string;
  journal_profile_key: string;
  journal_profile_name: string;
  status: string;
  summary?: string | null;
  issue_count?: number | null;
  created_at: string;
  updated_at: string;
};

type JournalComplianceIssueRow = {
  id: string;
  review_id?: string | null;
  project_id?: string | null;
  requirement_key: string;
  requirement_name: string;
  status: string;
  severity: string;
  explanation?: string | null;
  recommended_action?: string | null;
  profile_source?: string | null;
  resolved?: boolean | null;
  metadata?: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
};

type IntegrityReviewRow = {
  id: string;
  project_id: string;
  review_type?: string | null;
  status?: string | null;
  issues?: unknown;
  summary?: Record<string, unknown> | null;
  integrity_score?: number | null;
  score_explanation?: string | null;
  severity_summary?: Partial<Record<IssueSeverity, number>> | null;
  category_summary?: Partial<Record<IntegrityCategory, number>> | null;
  created_at: string;
};

type EvidencePassportRow = {
  id: string;
  user_id?: string | null;
  project_id: string;
  status?: string | null;
  export_audience?: string | null;
  scores?: Record<string, unknown> | null;
  report?: Record<string, unknown> | null;
  created_at: string;
};

type AiDisclosureRow = {
  id: string;
  user_id?: string | null;
  project_id: string;
  status?: string | null;
  answers?: Partial<AiDisclosureAnswers> | null;
  draft_statement?: string | null;
  warnings?: string[] | null;
  created_at: string;
  updated_at: string;
};

type ReviewerRiskSimulationRow = {
  id: string;
  user_id?: string | null;
  project_id: string;
  review_type?: string | null;
  reviewer_readiness_score?: number | null;
  score_explanation?: string | null;
  risks?: unknown;
  severity_summary?: Partial<Record<IssueSeverity, number>> | null;
  category_summary?: Partial<Record<ReviewerRiskCategory, number>> | null;
  created_at: string;
};

type ClaimRiskScoreRow = {
  id: string;
  user_id?: string | null;
  project_id: string;
  evidence_item_id: string;
  claim_text?: string | null;
  risk_score?: number | null;
  risk_level?: string | null;
  risk_categories?: string[] | null;
  risk_explanation?: string | null;
  evidence_basis?: string | null;
  recommended_author_action?: string | null;
  author_verification_status?: string | null;
  linked_source_metadata?: Record<string, unknown> | null;
  created_at: string;
};

type ReproducibilityReviewRow = {
  id: string;
  user_id?: string | null;
  project_id: string;
  review_type?: string | null;
  status?: string | null;
  reproducibility_score?: number | null;
  score_explanation?: string | null;
  issues?: unknown;
  checklist?: unknown;
  field_profile_checks?: unknown;
  severity_summary?: Partial<Record<IssueSeverity, number>> | null;
  category_summary?: Partial<Record<ReproducibilityCategory, number>> | null;
  review?: Partial<ReproducibilityReviewResult> | null;
  created_at: string;
};

type DataValidationReviewRow = {
  id: string;
  user_id?: string | null;
  project_id: string;
  review_type?: string | null;
  validation_score?: number | null;
  score_explanation?: string | null;
  items?: unknown;
  status_summary?: Partial<Record<DataValidationStatus, number>> | null;
  severity_summary?: Partial<Record<IssueSeverity, number>> | null;
  review?: Partial<DataValidationResult> | null;
  created_at: string;
};

type ContradictionReviewRow = {
  id: string;
  user_id?: string | null;
  project_id: string;
  review_type?: string | null;
  contradiction_score?: number | null;
  score_explanation?: string | null;
  items?: unknown;
  status_summary?: Partial<Record<ContradictionStatus, number>> | null;
  severity_summary?: Partial<Record<IssueSeverity, number>> | null;
  review?: Partial<ContradictionReviewResult> | null;
  created_at: string;
};

type RejectionRiskMapRow = {
  id: string;
  user_id?: string | null;
  project_id: string;
  review_type?: string | null;
  rejection_risk_score?: number | null;
  score_explanation?: string | null;
  items?: unknown;
  severity_summary?: Partial<Record<IssueSeverity, number>> | null;
  category_summary?: Partial<Record<RejectionRiskCategory, number>> | null;
  status_summary?: Partial<Record<RejectionRiskStatus, number>> | null;
  review?: Partial<RejectionRiskMapResult> | null;
  created_at: string;
};

type DraftAgentOutputRow = {
  id: string;
  user_id?: string | null;
  project_id: string;
  section?: string | null;
  status?: string | null;
  label?: string | null;
  draft_text?: string | null;
  warnings?: unknown;
  readiness_checklist?: unknown;
  evidence_ids?: string[] | null;
  source_references?: unknown;
  provider_status?: string | null;
  provider_message?: string | null;
  output?: Partial<DraftAgentOutput> | null;
  created_at: string;
  updated_at: string;
};

export function mapProject(row: ProjectRow): ManuscriptProject {
  return {
    id: row.id,
    userId: row.user_id ?? undefined,
    title: row.title,
    researchCategory: row.research_field,
    researchField: row.research_field,
    articleType: row.article_type,
    abstractOrIdea: row.abstract_or_idea ?? "",
    targetJournal: row.target_journal,
    journalProfileId: row.journal_profile_key ?? row.journal_profile_id ?? "generic-academic",
    selectedJournalId: row.selected_journal_id ?? undefined,
    keywords: row.keywords ?? [],
    status: row.status as ProjectStatus,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export function mapEvidenceItem(row: EvidenceRow): EvidenceItem {
  return {
    id: row.id,
    projectId: row.project_id,
    userId: row.user_id ?? undefined,
    claim: row.claim,
    sourceTitle: row.source_title,
    authors: row.authors,
    year: row.year ?? "",
    doiOrUrl: row.doi_or_url ?? "",
    evidenceExcerpt: row.evidence_excerpt ?? "",
    evidenceStrength: row.evidence_strength,
    claimType: row.claim_type,
    needsAuthorReview: row.needs_author_review,
    notes: row.notes ?? ""
  };
}

export function mapSection(row: SectionRow): ManuscriptSection {
  return {
    id: row.id,
    projectId: row.project_id,
    userId: row.user_id ?? undefined,
    name: row.section_name,
    draftText: row.draft_text,
    linkedEvidenceCount: row.linked_evidence_count,
    unsupportedClaimCount: row.unsupported_claim_count,
    authorReviewStatus: row.author_review_status as ReviewStatus,
    lastUpdated: row.updated_at
  };
}

export function mapAuditEvent(row: AuditRow): AuditLogEvent {
  return {
    id: row.id,
    projectId: row.project_id ?? undefined,
    userId: row.user_id ?? undefined,
    action: row.action,
    actor: row.actor,
    details: row.details ?? "",
    createdAt: row.created_at
  };
}

export function mapSourceDocument(row: SourceDocumentRow): SourceDocument {
  return {
    id: row.id,
    projectId: row.project_id,
    userId: row.user_id ?? undefined,
    title: row.title,
    authors: row.authors,
    year: row.year ?? "",
    doi: row.doi ?? "",
    url: row.url ?? "",
    venue: row.venue ?? "",
    sourceType: row.source_type as SourceType,
    verificationStatus: row.verification_status as SourceVerificationStatus,
    authorVerified: row.author_verified,
    notes: row.notes ?? "",
    storagePath: row.storage_path ?? undefined,
    fileName: row.file_name ?? undefined,
    fileMimeType: row.file_mime_type ?? undefined,
    fileSize: row.file_size ?? undefined,
    ingestionStatus: normalizeIngestionStatus(row.ingestion_status),
    chunkCount: row.chunk_count ?? 0,
    lastIngestedAt: row.last_ingested_at ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export function mapDocumentChunk(row: DocumentChunkRow): DocumentChunk {
  return {
    id: row.id,
    sourceDocumentId: row.source_document_id,
    projectId: row.project_id,
    userId: row.user_id ?? undefined,
    chunkIndex: row.chunk_index,
    content: row.content,
    pageNumber: row.page_number ?? undefined,
    sectionHeading: row.section_heading ?? (typeof row.metadata?.section_heading === "string" ? row.metadata.section_heading : undefined),
    tokenCount: row.token_count ?? undefined,
    embeddingStatus: normalizeEmbeddingStatus(row.embedding_status),
    embeddingModel: row.embedding_model ?? undefined,
    embeddingDimensions: row.embedding_dimensions ?? undefined,
    metadata: row.metadata ?? {},
    createdAt: row.created_at
  };
}

function normalizeEmbeddingStatus(value?: string | null) {
  if (value === "Embedded" || value === "Failed" || value === "Pending" || value === "Needs Review") {
    return value;
  }

  return "Not started";
}

function normalizeIngestionStatus(value?: string | null): SourceIngestionStatus {
  if (value === "Registered" || value === "Uploaded" || value === "Extracted" || value === "Chunked" || value === "Failed" || value === "Needs Review") {
    return value;
  }

  return "Registered";
}

export function mapRagRun(row: RagRunRow): RagRun {
  return {
    id: row.id,
    projectId: row.project_id,
    userId: row.user_id ?? undefined,
    runType: row.run_type,
    status: row.status as RagRunStatus,
    input: row.input ?? {},
    output: row.output ?? {},
    message: row.message ?? "",
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export function mapJournalComplianceIssue(row: JournalComplianceIssueRow): JournalComplianceIssue {
  return {
    id: row.id,
    reviewId: row.review_id ?? undefined,
    projectId: row.project_id ?? undefined,
    requirementKey: row.requirement_key,
    requirementName: row.requirement_name,
    status: normalizeComplianceStatus(row.status),
    severity: normalizeSeverity(row.severity),
    explanation: row.explanation ?? "",
    recommendedAction: row.recommended_action ?? "",
    profileSource: row.profile_source ?? "",
    sourceUrl: typeof row.metadata?.source_url === "string" ? row.metadata.source_url : undefined,
    lastCheckedDate: typeof row.metadata?.last_checked_date === "string" ? row.metadata.last_checked_date : undefined,
    verificationStatus: typeof row.metadata?.verification_status === "string" ? row.metadata.verification_status as JournalComplianceIssue["verificationStatus"] : undefined,
    resolved: row.resolved ?? false,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export function mapJournalComplianceReview(row: JournalComplianceReviewRow, issues: JournalComplianceIssue[] = []): JournalComplianceReview {
  return {
    id: row.id,
    projectId: row.project_id,
    userId: row.user_id ?? undefined,
    journalProfileId: row.journal_profile_key,
    journalProfileName: row.journal_profile_name,
    status: normalizeComplianceStatus(row.status),
    summary: row.summary ?? "",
    issueCount: row.issue_count ?? issues.filter((issue) => issue.status === "Missing" || issue.status === "Needs Review").length,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    issues
  };
}

function normalizeComplianceStatus(value?: string | null): ComplianceStatus {
  if (value === "Complete" || value === "Missing" || value === "Needs Review" || value === "Not Applicable") {
    return value;
  }

  return "Needs Review";
}

function normalizeSeverity(value?: string | null): IssueSeverity {
  if (value === "Critical" || value === "High" || value === "Medium" || value === "Low") {
    return value;
  }

  return "Low";
}

export function mapIntegrityReview(row: IntegrityReviewRow): IntegrityReviewResult {
  const issues = Array.isArray(row.issues) ? row.issues.map(mapIntegrityIssueFromJson) : [];
  const severitySummary = normalizeSeveritySummary(row.severity_summary ?? row.summary?.severitySummary);
  const categorySummary = normalizeCategorySummary(row.category_summary ?? row.summary?.categorySummary);

  return {
    id: row.id,
    projectId: row.project_id,
    reviewType: "MVP deterministic integrity review",
    status: "Completed",
    score: row.integrity_score ?? Number(row.summary?.score ?? 0),
    scoreExplanation: row.score_explanation ?? String(row.summary?.scoreExplanation ?? ""),
    issues,
    severitySummary,
    categorySummary,
    createdAt: row.created_at
  };
}

export function mapAiDisclosure(row: AiDisclosureRow): AiUseDisclosureRecord {
  return {
    id: row.id,
    projectId: row.project_id,
    userId: row.user_id ?? undefined,
    status: normalizeAiDisclosureStatus(row.status),
    answers: normalizeAiDisclosureAnswers(row.answers),
    draftStatement: row.draft_statement ?? "",
    warnings: row.warnings ?? [],
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export function mapEvidencePassport(row: EvidencePassportRow): EvidencePassport {
  const report = row.report ?? {};
  const passport = report as Partial<EvidencePassport>;

  return {
    id: row.id,
    projectId: row.project_id,
    userId: row.user_id ?? undefined,
    status: normalizePassportStatus(row.status ?? passport.status),
    exportAudience: normalizePassportAudience(row.export_audience ?? passport.exportAudience),
    scores: {
      citationCoverage: Number(row.scores?.citationCoverage ?? passport.scores?.citationCoverage ?? 0),
      authorVerificationCoverage: Number(row.scores?.authorVerificationCoverage ?? passport.scores?.authorVerificationCoverage ?? 0),
      unsupportedClaimRisk: Number(row.scores?.unsupportedClaimRisk ?? passport.scores?.unsupportedClaimRisk ?? 0),
      journalComplianceCompleteness: Number(row.scores?.journalComplianceCompleteness ?? passport.scores?.journalComplianceCompleteness ?? 0),
      sourceTraceabilityCompleteness: Number(row.scores?.sourceTraceabilityCompleteness ?? passport.scores?.sourceTraceabilityCompleteness ?? 0)
    },
    scoreExplanation: String(passport.scoreExplanation ?? ""),
    generatedAt: String(passport.generatedAt ?? row.created_at),
    projectDetails: passport.projectDetails ?? {
      title: "",
      researchField: "",
      articleType: "",
      targetJournal: "",
      keywords: [],
      status: "Planning"
    },
    journalProfileName: String(passport.journalProfileName ?? ""),
    researchFieldProfileName: String(passport.researchFieldProfileName ?? ""),
    sourceSummary: passport.sourceSummary ?? {
      totalSources: 0,
      verifiedSources: 0,
      sourcesNeedingReview: 0,
      chunkCount: 0
    },
    evidenceRows: passport.evidenceRows ?? [],
    contextPacketSummaries: passport.contextPacketSummaries ?? [],
    proposalSummary: passport.proposalSummary ?? {
      accepted: 0,
      rejected: 0,
      draft: 0
    },
    complianceSummary: passport.complianceSummary ?? {
      status: "Not Run",
      issueCount: 0,
      unresolvedIssueCount: 0
    },
    aiDisclosureSummary: passport.aiDisclosureSummary ?? {
      status: "Not Run",
      usedFor: [],
      humanReviewCompleted: false,
      outputsVerifiedByAuthor: false
    },
    claimRiskSummary: {
      totalClaims: 0,
      low: 0,
      medium: 0,
      high: 0,
      critical: 0,
      averageScore: 0,
      highestRiskClaims: [],
      ...(passport.claimRiskSummary ?? {})
    },
    integritySummary: passport.integritySummary ?? {
      issueCount: 0,
      criticalOrHighIssueCount: 0
    },
    auditLogSummary: passport.auditLogSummary ?? {
      eventCount: 0
    },
    warnings: passport.warnings ?? []
  };
}

export function mapClaimRiskScore(row: ClaimRiskScoreRow): ClaimRiskScore {
  const metadata = row.linked_source_metadata ?? {};
  return {
    id: row.id,
    projectId: row.project_id,
    userId: row.user_id ?? undefined,
    evidenceItemId: row.evidence_item_id,
    claimText: row.claim_text ?? "",
    score: Number(row.risk_score ?? 0),
    level: normalizeClaimRiskLevel(row.risk_level),
    categories: (row.risk_categories ?? []).map(normalizeClaimRiskCategory),
    riskExplanation: row.risk_explanation ?? "",
    evidenceBasis: row.evidence_basis ?? "",
    recommendedAuthorAction: row.recommended_author_action ?? "",
    authorVerificationStatus: row.author_verification_status === "Author verified" ? "Author verified" : "Needs Review",
    linkedSourceMetadata: {
      sourceTitle: String(metadata.sourceTitle ?? metadata.source_title ?? ""),
      authors: String(metadata.authors ?? ""),
      year: String(metadata.year ?? ""),
      doiOrUrl: String(metadata.doiOrUrl ?? metadata.doi_or_url ?? ""),
      retrievalSource: normalizeRetrievalSource(typeof metadata.retrievalSource === "string" ? metadata.retrievalSource : typeof metadata.retrieval_source === "string" ? metadata.retrieval_source : undefined)
    },
    createdAt: row.created_at
  };
}

export function mapReviewerRiskSimulation(row: ReviewerRiskSimulationRow): ReviewerRiskSimulationResult {
  const risks = Array.isArray(row.risks) ? row.risks.map(mapReviewerRiskFromJson) : [];
  return {
    id: row.id,
    projectId: row.project_id,
    userId: row.user_id ?? undefined,
    reviewType: "MVP deterministic reviewer risk simulation",
    score: row.reviewer_readiness_score ?? 0,
    scoreExplanation: row.score_explanation ?? "",
    risks,
    severitySummary: normalizeSeveritySummary(row.severity_summary),
    categorySummary: normalizeReviewerRiskCategorySummary(row.category_summary),
    createdAt: row.created_at
  };
}

export function mapReproducibilityReview(row: ReproducibilityReviewRow): ReproducibilityReviewResult {
  const review = row.review ?? {};
  const issues = Array.isArray(row.issues) ? row.issues.map(mapReproducibilityIssueFromJson) : review.issues ?? [];
  const checklist = Array.isArray(row.checklist) ? row.checklist.map(mapReproducibilityChecklistFromJson) : review.checklist ?? [];
  const fieldProfileChecks = Array.isArray(row.field_profile_checks) ? row.field_profile_checks.map(mapReproducibilityChecklistFromJson) : review.fieldProfileChecks ?? [];

  return {
    id: row.id,
    projectId: row.project_id,
    userId: row.user_id ?? undefined,
    reviewType: "MVP deterministic methods reproducibility review",
    status: normalizeReproducibilityStatus(row.status ?? review.status),
    score: row.reproducibility_score ?? Number(review.score ?? 0),
    scoreExplanation: row.score_explanation ?? String(review.scoreExplanation ?? ""),
    issues,
    checklist,
    fieldProfileChecks,
    severitySummary: normalizeSeveritySummary(row.severity_summary ?? review.severitySummary),
    categorySummary: normalizeReproducibilityCategorySummary(row.category_summary ?? review.categorySummary),
    createdAt: row.created_at
  };
}

export function mapDataValidationResult(row: DataValidationReviewRow): DataValidationResult {
  const review = row.review ?? {};
  const items = Array.isArray(row.items) ? row.items.map(mapDataValidationItemFromJson) : review.items ?? [];

  return {
    id: row.id,
    projectId: row.project_id,
    userId: row.user_id ?? undefined,
    reviewType: "MVP deterministic data-to-claim validation",
    score: row.validation_score ?? Number(review.score ?? 0),
    scoreExplanation: row.score_explanation ?? String(review.scoreExplanation ?? ""),
    items,
    statusSummary: normalizeDataValidationStatusSummary(row.status_summary ?? review.statusSummary),
    severitySummary: normalizeSeveritySummary(row.severity_summary ?? review.severitySummary),
    createdAt: row.created_at
  };
}

export function mapContradictionReview(row: ContradictionReviewRow): ContradictionReviewResult {
  const review = row.review ?? {};
  const items = Array.isArray(row.items) ? row.items.map(mapContradictionRiskItemFromJson) : review.items ?? [];

  return {
    id: row.id,
    projectId: row.project_id,
    userId: row.user_id ?? undefined,
    reviewType: "MVP deterministic contradiction-risk review",
    score: row.contradiction_score ?? Number(review.score ?? 0),
    scoreExplanation: row.score_explanation ?? String(review.scoreExplanation ?? ""),
    items,
    statusSummary: normalizeContradictionStatusSummary(row.status_summary ?? review.statusSummary),
    severitySummary: normalizeSeveritySummary(row.severity_summary ?? review.severitySummary),
    createdAt: row.created_at
  };
}

export function mapRejectionRiskMap(row: RejectionRiskMapRow): RejectionRiskMapResult {
  const review = row.review ?? {};
  const items = Array.isArray(row.items) ? row.items.map(mapRejectionRiskItemFromJson) : review.items ?? [];

  return {
    id: row.id,
    projectId: row.project_id,
    userId: row.user_id ?? undefined,
    reviewType: "MVP deterministic journal rejection risk map",
    score: row.rejection_risk_score ?? Number(review.score ?? 0),
    scoreExplanation: row.score_explanation ?? String(review.scoreExplanation ?? ""),
    items,
    severitySummary: normalizeSeveritySummary(row.severity_summary ?? review.severitySummary),
    categorySummary: normalizeRejectionRiskCategorySummary(row.category_summary ?? review.categorySummary),
    statusSummary: normalizeRejectionRiskStatusSummary(row.status_summary ?? review.statusSummary),
    createdAt: row.created_at
  };
}

export function mapDraftAgentOutput(row: DraftAgentOutputRow): DraftAgentOutput {
  const output = row.output ?? {};
  return {
    id: row.id,
    projectId: row.project_id,
    userId: row.user_id ?? undefined,
    section: normalizeDraftSection(row.section ?? output.section),
    status: normalizeDraftOutputStatus(row.status ?? output.status),
    label: "Draft text — author review required.",
    draftText: row.draft_text ?? String(output.draftText ?? ""),
    warnings: Array.isArray(row.warnings) ? row.warnings.map(String) : Array.isArray(output.warnings) ? output.warnings.map(String) : [],
    readinessChecklist: Array.isArray(row.readiness_checklist) ? row.readiness_checklist.map(mapDraftReadinessItemFromJson) : output.readinessChecklist ?? [],
    evidenceIds: row.evidence_ids ?? output.evidenceIds ?? [],
    sourceReferences: Array.isArray(row.source_references) ? row.source_references.map(String) : Array.isArray(output.sourceReferences) ? output.sourceReferences.map(String) : [],
    providerStatus: row.provider_status === "Configured" || row.provider_status === "Error" ? row.provider_status : output.providerStatus === "Configured" || output.providerStatus === "Error" ? output.providerStatus : "Not configured",
    providerMessage: row.provider_message ?? String(output.providerMessage ?? ""),
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function normalizeAiDisclosureStatus(value?: string | null): AiDisclosureStatus {
  if (value === "Not Started" || value === "Drafted" || value === "Needs Review" || value === "Approved") {
    return value;
  }

  return "Not Started";
}

function mapContradictionRiskItemFromJson(value: unknown): ContradictionRiskItem {
  const row = value && typeof value === "object" ? value as Record<string, unknown> : {};
  return {
    id: String(row.id ?? crypto.randomUUID()),
    projectId: String(row.projectId ?? row.project_id ?? ""),
    evidenceItemId: typeof row.evidenceItemId === "string" ? row.evidenceItemId : typeof row.evidence_item_id === "string" ? row.evidence_item_id : undefined,
    relatedClaim: String(row.relatedClaim ?? row.related_claim ?? ""),
    relatedSourceOrEvidence: mapOptionalObject(row.relatedSourceOrEvidence ?? row.related_source_or_evidence) as ContradictionRiskItem["relatedSourceOrEvidence"],
    status: normalizeContradictionStatus(typeof row.status === "string" ? row.status : undefined),
    severity: normalizeSeverity(typeof row.severity === "string" ? row.severity : undefined),
    explanation: String(row.explanation ?? ""),
    evidenceBasis: String(row.evidenceBasis ?? row.evidence_basis ?? ""),
    recommendedAuthorAction: String(row.recommendedAuthorAction ?? row.recommended_author_action ?? ""),
    authorVerificationStatus: row.authorVerificationStatus === "Author verified" || row.author_verification_status === "Author verified" ? "Author verified" : "Needs Review",
    createdAt: String(row.createdAt ?? row.created_at ?? new Date().toISOString())
  };
}

function normalizeContradictionStatus(value?: string | null): ContradictionStatus {
  if (value === "No Issue Detected" || value === "Needs Balance" || value === "Potential Contradiction" || value === "Weak Support" || value === "Not Assessable") {
    return value;
  }

  return "Not Assessable";
}

function normalizeContradictionStatusSummary(value: unknown): Record<ContradictionStatus, number> {
  const row = value && typeof value === "object" ? value as Partial<Record<ContradictionStatus, number>> : {};
  return {
    "No Issue Detected": Number(row["No Issue Detected"] ?? 0),
    "Needs Balance": Number(row["Needs Balance"] ?? 0),
    "Potential Contradiction": Number(row["Potential Contradiction"] ?? 0),
    "Weak Support": Number(row["Weak Support"] ?? 0),
    "Not Assessable": Number(row["Not Assessable"] ?? 0)
  };
}

function mapRejectionRiskItemFromJson(value: unknown): RejectionRiskItem {
  const row = value && typeof value === "object" ? value as Record<string, unknown> : {};
  return {
    id: String(row.id ?? crypto.randomUUID()),
    projectId: String(row.projectId ?? row.project_id ?? ""),
    riskTitle: String(row.riskTitle ?? row.risk_title ?? ""),
    riskCategory: normalizeRejectionRiskCategory(typeof row.riskCategory === "string" ? row.riskCategory : typeof row.risk_category === "string" ? row.risk_category : undefined),
    severity: normalizeSeverity(typeof row.severity === "string" ? row.severity : undefined),
    explanation: String(row.explanation ?? ""),
    evidenceBasis: String(row.evidenceBasis ?? row.evidence_basis ?? ""),
    recommendedAuthorAction: String(row.recommendedAuthorAction ?? row.recommended_author_action ?? ""),
    relatedWorkspaceModule: normalizeRejectionRiskWorkspaceModule(typeof row.relatedWorkspaceModule === "string" ? row.relatedWorkspaceModule : typeof row.related_workspace_module === "string" ? row.related_workspace_module : undefined),
    status: normalizeRejectionRiskStatus(typeof row.status === "string" ? row.status : undefined),
    createdAt: String(row.createdAt ?? row.created_at ?? new Date().toISOString())
  };
}

function normalizeRejectionRiskStatus(value?: string | null): RejectionRiskStatus {
  if (value === "Open" || value === "Needs Review" || value === "Resolved" || value === "Not Applicable") {
    return value;
  }

  return "Needs Review";
}

function normalizeRejectionRiskCategory(value?: string | null): RejectionRiskCategory {
  if (
    value === "Journal scope mismatch"
    || value === "Weak novelty statement"
    || value === "Missing required sections"
    || value === "Missing AI-use disclosure"
    || value === "Missing data availability statement"
    || value === "Missing declaration of competing interests"
    || value === "Missing funding statement"
    || value === "Missing ethics statement where applicable"
    || value === "Weak or unsupported evidence"
    || value === "High claim-risk concentration"
    || value === "Poor source traceability"
    || value === "Weak reproducibility"
    || value === "Data-to-claim validation gaps"
    || value === "Contradictory evidence not addressed"
    || value === "Reviewer risk unresolved"
    || value === "Incomplete Evidence Passport"
    || value === "Incomplete Export Pack"
  ) {
    return value;
  }

  return "Journal scope mismatch";
}

function normalizeRejectionRiskWorkspaceModule(value?: string | null): RejectionRiskWorkspaceModule {
  if (
    value === "Project Overview"
    || value === "Journal Compliance"
    || value === "Journal Checklist"
    || value === "AI Disclosure"
    || value === "Manuscript Sections"
    || value === "Evidence Matrix"
    || value === "Source Library"
    || value === "Claim Risk Score"
    || value === "Reproducibility"
    || value === "Data Validator"
    || value === "Contradictions"
    || value === "Integrity Review"
    || value === "Reviewer Risk"
    || value === "Evidence Passport"
    || value === "Export Pack"
    || value === "Audit Log"
  ) {
    return value;
  }

  return "Project Overview";
}

function normalizeRejectionRiskCategorySummary(value: unknown): Record<RejectionRiskCategory, number> {
  const row = value && typeof value === "object" ? value as Partial<Record<RejectionRiskCategory, number>> : {};
  return {
    "Journal scope mismatch": Number(row["Journal scope mismatch"] ?? 0),
    "Weak novelty statement": Number(row["Weak novelty statement"] ?? 0),
    "Missing required sections": Number(row["Missing required sections"] ?? 0),
    "Missing AI-use disclosure": Number(row["Missing AI-use disclosure"] ?? 0),
    "Missing data availability statement": Number(row["Missing data availability statement"] ?? 0),
    "Missing declaration of competing interests": Number(row["Missing declaration of competing interests"] ?? 0),
    "Missing funding statement": Number(row["Missing funding statement"] ?? 0),
    "Missing ethics statement where applicable": Number(row["Missing ethics statement where applicable"] ?? 0),
    "Weak or unsupported evidence": Number(row["Weak or unsupported evidence"] ?? 0),
    "High claim-risk concentration": Number(row["High claim-risk concentration"] ?? 0),
    "Poor source traceability": Number(row["Poor source traceability"] ?? 0),
    "Weak reproducibility": Number(row["Weak reproducibility"] ?? 0),
    "Data-to-claim validation gaps": Number(row["Data-to-claim validation gaps"] ?? 0),
    "Contradictory evidence not addressed": Number(row["Contradictory evidence not addressed"] ?? 0),
    "Reviewer risk unresolved": Number(row["Reviewer risk unresolved"] ?? 0),
    "Incomplete Evidence Passport": Number(row["Incomplete Evidence Passport"] ?? 0),
    "Incomplete Export Pack": Number(row["Incomplete Export Pack"] ?? 0)
  };
}

function normalizeRejectionRiskStatusSummary(value: unknown): Record<RejectionRiskStatus, number> {
  const row = value && typeof value === "object" ? value as Partial<Record<RejectionRiskStatus, number>> : {};
  return {
    Open: Number(row.Open ?? 0),
    "Needs Review": Number(row["Needs Review"] ?? 0),
    Resolved: Number(row.Resolved ?? 0),
    "Not Applicable": Number(row["Not Applicable"] ?? 0)
  };
}

function mapDraftReadinessItemFromJson(value: unknown): DraftReadinessItem {
  const row = value && typeof value === "object" ? value as Record<string, unknown> : {};
  return {
    id: String(row.id ?? crypto.randomUUID()),
    label: String(row.label ?? ""),
    status: normalizeDraftReadinessStatus(typeof row.status === "string" ? row.status : undefined),
    detail: String(row.detail ?? "")
  };
}

function normalizeDraftReadinessStatus(value?: string | null): DraftReadinessStatus {
  if (value === "Ready" || value === "Warning" || value === "Blocked") {
    return value;
  }

  return "Warning";
}

function normalizeDraftOutputStatus(value?: string | null): DraftAgentOutputStatus {
  if (value === "Refused" || value === "Needs Review" || value === "Accepted" || value === "Edited" || value === "Rejected") {
    return value;
  }

  return "Needs Review";
}

function normalizeDraftSection(value: unknown): DraftSection {
  if (
    value === "Title suggestions"
    || value === "Abstract draft"
    || value === "Introduction draft"
    || value === "Literature Review / Background draft"
    || value === "Methods draft"
    || value === "Results draft"
    || value === "Discussion draft"
    || value === "Conclusion draft"
    || value === "Limitations draft"
  ) {
    return value;
  }

  return "Abstract draft";
}

function mapDataValidationItemFromJson(value: unknown): DataValidationItem {
  const row = value && typeof value === "object" ? value as Record<string, unknown> : {};
  return {
    id: String(row.id ?? crypto.randomUUID()),
    projectId: String(row.projectId ?? row.project_id ?? ""),
    evidenceItemId: typeof row.evidenceItemId === "string" ? row.evidenceItemId : typeof row.evidence_item_id === "string" ? row.evidence_item_id : undefined,
    manuscriptSection: typeof row.manuscriptSection === "string" ? row.manuscriptSection : typeof row.manuscript_section === "string" ? row.manuscript_section : undefined,
    claimText: String(row.claimText ?? row.claim_text ?? ""),
    linkedEvidence: mapOptionalObject(row.linkedEvidence ?? row.linked_evidence) as DataValidationItem["linkedEvidence"],
    linkedSource: mapOptionalObject(row.linkedSource ?? row.linked_source) as DataValidationItem["linkedSource"],
    linkedDataset: mapOptionalObject(row.linkedDataset ?? row.linked_dataset) as DataValidationItem["linkedDataset"],
    validationStatus: normalizeDataValidationStatus(typeof row.validationStatus === "string" ? row.validationStatus : typeof row.validation_status === "string" ? row.validation_status : undefined),
    severity: normalizeSeverity(typeof row.severity === "string" ? row.severity : undefined),
    explanation: String(row.explanation ?? ""),
    evidenceBasis: String(row.evidenceBasis ?? row.evidence_basis ?? ""),
    recommendedAuthorAction: String(row.recommendedAuthorAction ?? row.recommended_author_action ?? ""),
    authorVerificationStatus: row.authorVerificationStatus === "Author verified" || row.author_verification_status === "Author verified" ? "Author verified" : "Needs Review",
    createdAt: String(row.createdAt ?? row.created_at ?? new Date().toISOString())
  };
}

function mapOptionalObject(value: unknown) {
  return value && typeof value === "object" ? value as Record<string, never> : undefined;
}

function normalizeDataValidationStatus(value?: string | null): DataValidationStatus {
  if (value === "Supported" || value === "Needs Review" || value === "Unsupported" || value === "Not Assessable" || value === "Contradiction Risk") {
    return value;
  }

  return "Not Assessable";
}

function normalizeDataValidationStatusSummary(value: unknown): Record<DataValidationStatus, number> {
  const row = value && typeof value === "object" ? value as Partial<Record<DataValidationStatus, number>> : {};
  return {
    Supported: Number(row.Supported ?? 0),
    "Needs Review": Number(row["Needs Review"] ?? 0),
    Unsupported: Number(row.Unsupported ?? 0),
    "Not Assessable": Number(row["Not Assessable"] ?? 0),
    "Contradiction Risk": Number(row["Contradiction Risk"] ?? 0)
  };
}

function mapReproducibilityIssueFromJson(value: unknown): ReproducibilityIssue {
  const row = value && typeof value === "object" ? value as Record<string, unknown> : {};
  return {
    id: String(row.id ?? crypto.randomUUID()),
    issueTitle: String(row.issueTitle ?? row.issue_title ?? "Reproducibility issue"),
    category: normalizeReproducibilityCategory(typeof row.category === "string" ? row.category : undefined),
    severity: normalizeSeverity(typeof row.severity === "string" ? row.severity : undefined),
    explanation: String(row.explanation ?? ""),
    evidenceBasis: String(row.evidenceBasis ?? row.evidence_basis ?? ""),
    recommendedAuthorAction: String(row.recommendedAuthorAction ?? row.recommended_author_action ?? ""),
    relatedManuscriptSection: typeof row.relatedManuscriptSection === "string" ? row.relatedManuscriptSection : typeof row.related_manuscript_section === "string" ? row.related_manuscript_section : undefined
  };
}

function mapReproducibilityChecklistFromJson(value: unknown): ReproducibilityChecklistItem {
  const row = value && typeof value === "object" ? value as Record<string, unknown> : {};
  return {
    id: String(row.id ?? crypto.randomUUID()),
    requirementName: String(row.requirementName ?? row.requirement_name ?? "Reproducibility requirement"),
    category: normalizeReproducibilityCategory(typeof row.category === "string" ? row.category : undefined),
    status: normalizeReproducibilityStatus(typeof row.status === "string" ? row.status : undefined),
    severity: normalizeSeverity(typeof row.severity === "string" ? row.severity : undefined),
    evidenceBasis: String(row.evidenceBasis ?? row.evidence_basis ?? ""),
    recommendedAuthorAction: String(row.recommendedAuthorAction ?? row.recommended_author_action ?? ""),
    relatedManuscriptSection: typeof row.relatedManuscriptSection === "string" ? row.relatedManuscriptSection : typeof row.related_manuscript_section === "string" ? row.related_manuscript_section : undefined
  };
}

function normalizeReproducibilityStatus(value?: string | null): ReproducibilityStatus {
  if (value === "Complete" || value === "Needs Review" || value === "Missing Critical Detail" || value === "Not Applicable") {
    return value;
  }

  return "Needs Review";
}

function normalizeReproducibilityCategory(value?: string | null): ReproducibilityCategory {
  if (
    value === "Methods"
    || value === "Data Sources"
    || value === "Sample/Data Size"
    || value === "Software/Tools"
    || value === "Parameters/Settings"
    || value === "Models/Assumptions"
    || value === "Experimental Protocol"
    || value === "Statistical Methods"
    || value === "Code Availability"
    || value === "Data Availability"
    || value === "Uncertainty/Limitations"
    || value === "Ethics/Approval"
    || value === "Field Profile"
  ) {
    return value;
  }

  return "Methods";
}

function normalizeReproducibilityCategorySummary(value: unknown): Record<ReproducibilityCategory, number> {
  const row = value && typeof value === "object" ? value as Partial<Record<ReproducibilityCategory, number>> : {};
  return {
    Methods: Number(row.Methods ?? 0),
    "Data Sources": Number(row["Data Sources"] ?? 0),
    "Sample/Data Size": Number(row["Sample/Data Size"] ?? 0),
    "Software/Tools": Number(row["Software/Tools"] ?? 0),
    "Parameters/Settings": Number(row["Parameters/Settings"] ?? 0),
    "Models/Assumptions": Number(row["Models/Assumptions"] ?? 0),
    "Experimental Protocol": Number(row["Experimental Protocol"] ?? 0),
    "Statistical Methods": Number(row["Statistical Methods"] ?? 0),
    "Code Availability": Number(row["Code Availability"] ?? 0),
    "Data Availability": Number(row["Data Availability"] ?? 0),
    "Uncertainty/Limitations": Number(row["Uncertainty/Limitations"] ?? 0),
    "Ethics/Approval": Number(row["Ethics/Approval"] ?? 0),
    "Field Profile": Number(row["Field Profile"] ?? 0)
  };
}

function mapReviewerRiskFromJson(value: unknown): ReviewerRiskItem {
  const row = value && typeof value === "object" ? value as Record<string, unknown> : {};
  return {
    id: String(row.id ?? crypto.randomUUID()),
    riskTitle: String(row.riskTitle ?? row.risk_title ?? "Reviewer risk"),
    category: normalizeReviewerRiskCategory(typeof row.category === "string" ? row.category : undefined),
    severity: normalizeSeverity(typeof row.severity === "string" ? row.severity : undefined),
    explanation: String(row.explanation ?? ""),
    evidenceBasis: String(row.evidenceBasis ?? row.evidence_basis ?? ""),
    recommendedAuthorAction: String(row.recommendedAuthorAction ?? row.recommended_author_action ?? ""),
    relatedSectionOrEvidenceId: typeof row.relatedSectionOrEvidenceId === "string" ? row.relatedSectionOrEvidenceId : undefined
  };
}

function normalizeReviewerRiskCategory(value?: string | null): ReviewerRiskCategory {
  if (
    value === "Novelty risk"
    || value === "Evidence support risk"
    || value === "Citation coverage risk"
    || value === "Methods/reproducibility risk"
    || value === "Journal fit risk"
    || value === "Ethics/compliance risk"
    || value === "AI disclosure risk"
    || value === "Data availability risk"
    || value === "Overclaiming risk"
    || value === "Weak discussion/limitations risk"
    || value === "Reviewer 2 challenge risk"
  ) {
    return value;
  }

  return "Reviewer 2 challenge risk";
}

function normalizeReviewerRiskCategorySummary(value: unknown): Record<ReviewerRiskCategory, number> {
  const row = value && typeof value === "object" ? value as Partial<Record<ReviewerRiskCategory, number>> : {};
  return {
    "Novelty risk": Number(row["Novelty risk"] ?? 0),
    "Evidence support risk": Number(row["Evidence support risk"] ?? 0),
    "Citation coverage risk": Number(row["Citation coverage risk"] ?? 0),
    "Methods/reproducibility risk": Number(row["Methods/reproducibility risk"] ?? 0),
    "Journal fit risk": Number(row["Journal fit risk"] ?? 0),
    "Ethics/compliance risk": Number(row["Ethics/compliance risk"] ?? 0),
    "AI disclosure risk": Number(row["AI disclosure risk"] ?? 0),
    "Data availability risk": Number(row["Data availability risk"] ?? 0),
    "Overclaiming risk": Number(row["Overclaiming risk"] ?? 0),
    "Weak discussion/limitations risk": Number(row["Weak discussion/limitations risk"] ?? 0),
    "Reviewer 2 challenge risk": Number(row["Reviewer 2 challenge risk"] ?? 0)
  };
}

function normalizeAiDisclosureAnswers(value?: Partial<AiDisclosureAnswers> | null): AiDisclosureAnswers {
  return {
    literatureSearch: Boolean(value?.literatureSearch),
    sourceSummarisation: Boolean(value?.sourceSummarisation),
    evidenceExtraction: Boolean(value?.evidenceExtraction),
    manuscriptDrafting: Boolean(value?.manuscriptDrafting),
    languageEditing: Boolean(value?.languageEditing),
    dataAnalysis: Boolean(value?.dataAnalysis),
    figuresTables: Boolean(value?.figuresTables),
    humanReviewCompleted: Boolean(value?.humanReviewCompleted),
    outputsVerifiedByAuthor: Boolean(value?.outputsVerifiedByAuthor)
  };
}

function normalizePassportStatus(value?: string | null): EvidencePassportStatus {
  if (value === "Complete" || value === "Needs Review" || value === "High Risk" || value === "Missing Evidence") {
    return value;
  }

  return "Needs Review";
}

function normalizePassportAudience(value?: string | null): EvidencePassportAudience {
  if (value === "Supervisor review" || value === "Co-author review" || value === "Journal preparation" || value === "Research integrity audit") {
    return value;
  }

  return "Research integrity audit";
}

function normalizeClaimRiskLevel(value?: string | null): ClaimRiskLevel {
  if (value === "Low" || value === "Medium" || value === "High" || value === "Critical") {
    return value;
  }

  return "Low";
}

function normalizeClaimRiskCategory(value?: string | null): ClaimRiskCategory {
  if (
    value === "Unsupported claim"
    || value === "Weak evidence"
    || value === "Missing citation"
    || value === "Missing DOI/URL"
    || value === "Unverified by author"
    || value === "Overclaiming risk"
    || value === "Inference risk"
    || value === "Source traceability gap"
    || value === "Journal compliance dependency"
    || value === "Responsible AI review gap"
  ) {
    return value;
  }

  return "Source traceability gap";
}

function normalizeRetrievalSource(value?: string | null): RetrievalSource {
  if (value === "RAG" || value === "Uploaded PDF" || value === "Dataset" || value === "Manual") {
    return value;
  }

  return "Manual";
}

function mapIntegrityIssueFromJson(value: unknown): IntegrityIssue {
  const row = value && typeof value === "object" ? value as Record<string, unknown> : {};
  return {
    id: String(row.id ?? crypto.randomUUID()),
    severity: normalizeSeverity(typeof row.severity === "string" ? row.severity : undefined),
    category: normalizeIntegrityCategory(typeof row.category === "string" ? row.category : undefined),
    issueTitle: String(row.issueTitle ?? row.issue_title ?? "Integrity issue"),
    explanation: String(row.explanation ?? ""),
    recommendedFix: String(row.recommendedFix ?? row.recommended_fix ?? ""),
    relatedId: typeof row.relatedId === "string" ? row.relatedId : undefined
  };
}

function normalizeIntegrityCategory(value?: string | null): IntegrityCategory {
  if (value === "Evidence" || value === "Citation" || value === "Journal Compliance" || value === "Responsible AI" || value === "Manuscript Completeness" || value === "Auditability" || value === "Author Review") {
    return value;
  }

  return "Evidence";
}

function normalizeSeveritySummary(value: unknown): Record<IssueSeverity, number> {
  const row = value && typeof value === "object" ? value as Partial<Record<IssueSeverity, number>> : {};
  return {
    Critical: Number(row.Critical ?? 0),
    High: Number(row.High ?? 0),
    Medium: Number(row.Medium ?? 0),
    Low: Number(row.Low ?? 0)
  };
}

function normalizeCategorySummary(value: unknown): Record<IntegrityCategory, number> {
  const row = value && typeof value === "object" ? value as Partial<Record<IntegrityCategory, number>> : {};
  return {
    Evidence: Number(row.Evidence ?? 0),
    Citation: Number(row.Citation ?? 0),
    "Journal Compliance": Number(row["Journal Compliance"] ?? 0),
    "Responsible AI": Number(row["Responsible AI"] ?? 0),
    "Manuscript Completeness": Number(row["Manuscript Completeness"] ?? 0),
    Auditability: Number(row.Auditability ?? 0),
    "Author Review": Number(row["Author Review"] ?? 0)
  };
}

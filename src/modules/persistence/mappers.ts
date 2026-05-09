import type { AuditLogEvent, ComplianceStatus, DocumentChunk, EvidenceItem, IssueSeverity, JournalComplianceIssue, JournalComplianceReview, ManuscriptProject, ManuscriptSection, ProjectStatus, RagRun, RagRunStatus, ReviewStatus, SourceDocument, SourceIngestionStatus, SourceType, SourceVerificationStatus } from "@/modules/core/types";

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
  created_at: string;
  updated_at: string;
};

export function mapProject(row: ProjectRow): ManuscriptProject {
  return {
    id: row.id,
    userId: row.user_id ?? undefined,
    title: row.title,
    researchField: row.research_field,
    articleType: row.article_type,
    abstractOrIdea: row.abstract_or_idea ?? "",
    targetJournal: row.target_journal,
    journalProfileId: row.journal_profile_key ?? row.journal_profile_id ?? "generic-academic",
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
  if (value === "High" || value === "Medium" || value === "Low") {
    return value;
  }

  return "Low";
}

"use server";

import { revalidatePath } from "next/cache";
import type { AiUseDisclosureRecord, AuditLogEvent, ChecklistItem, ClaimRiskScore, ComplianceStatus, ContradictionReviewResult, DataValidationResult, DocumentChunk, DraftAgentOutput, DraftSection, EvidenceItem, EvidencePassport, EvidencePassportAudience, EvidenceProposal, IntegrityReviewResult, JournalComplianceIssue, JournalComplianceReview, JournalMetadataRecord, ManuscriptIntakeResult, ManuscriptProject, RejectionRiskMapResult, ReproducibilityReviewResult, ResearchIntegrityExportPack, ReviewerRiskSimulationResult, RetrievalMatch, SourceGroundedContextPacket, ManuscriptSection, PersistenceMode, SourceDocument } from "@/modules/core/types";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { journalProfiles } from "@/modules/journals/profiles";
import { getJournalRecord, journalRecordToProfile } from "@/modules/journals/database";
import { getResearchFieldProfile } from "@/modules/fields/profiles";
import type { NewProjectInput } from "@/modules/projects/schemas";
import { initialManuscriptSections } from "@/modules/projects/mock-data";
import { runJournalComplianceAgent } from "@/modules/agents/journal-compliance-agent";
import { runIntegrityAgentReview } from "@/modules/integrity/integrity-checker";
import { generateEvidencePassport } from "@/modules/passport/evidence-passport";
import { generateAiUseDisclosureStatement } from "@/modules/disclosure/ai-disclosure";
import { runReviewerRiskSimulation } from "@/modules/reviewer-risk/reviewer-risk";
import { scoreClaims } from "@/modules/claim-risk/claim-risk";
import { runMethodsReproducibilityReview } from "@/modules/reproducibility/methods-reproducibility";
import { runDataToClaimValidation } from "@/modules/data-validator/data-to-claim-validator";
import { runContradictionReview } from "@/modules/contradictions/contradictory-evidence-finder";
import { runJournalRejectionRiskMap } from "@/modules/rejection-risk/journal-rejection-risk";
import { runDraftingAgent } from "@/modules/drafting/drafting-agent";
import { extractDocumentFile, inferDocumentFileType, unsupportedDocMessage } from "@/modules/documents/extraction";
import { createNotConfiguredIntakeResult, inferManuscriptFormat, parseManuscriptText } from "@/modules/manuscript/intake";
import { MvpChunkingService, MvpMetadataExtractionService, MvpTextExtractionService, docxNotConfiguredMessage, inferSourceType, isDocxFile, isUnsupportedUpload, unsupportedFileMessage } from "@/modules/rag/ingestion";
import { MockEmbeddingProvider, getDefaultEmbeddingProvider } from "@/modules/rag/embeddings";
import { SupabaseRetrievalService, buildContextPacket, deterministicVectorSearch, keywordFallbackSearch } from "@/modules/rag/retrieval";
import { mapAiDisclosure, mapClaimRiskScore, mapContradictionReview, mapDataValidationResult, mapDocumentChunk, mapDraftAgentOutput, mapEvidencePassport, mapIntegrityReview, mapJournalComplianceIssue, mapJournalComplianceReview, mapProject, mapRejectionRiskMap, mapReproducibilityReview, mapReviewerRiskSimulation, mapSourceDocument } from "./mappers";

type PersistenceActionResult<T = unknown> = {
  ok: boolean;
  mode: PersistenceMode;
  data?: T;
  message: string;
};

type IngestedSourcePayload = {
  source: SourceDocument;
  chunks: DocumentChunk[];
};

type ManuscriptUploadPersistenceInput = {
  projectId: string;
  result: ManuscriptIntakeResult;
  file?: File;
  source?: SourceDocument;
  rawText?: string;
};

type EmbeddingBatchPayload = {
  chunks: DocumentChunk[];
  embeddedCount: number;
  failedCount: number;
  message: string;
};

type RetrievalActionPayload = {
  matches: RetrievalMatch[];
  contextPacket: SourceGroundedContextPacket;
};

type IntegrityReviewActionInput = {
  projectId: string;
  evidenceItems: EvidenceItem[];
  sections: ManuscriptSection[];
  checklistItems: ChecklistItem[];
  sourceDocuments: SourceDocument[];
  documentChunks: DocumentChunk[];
  retrievalMatches: RetrievalMatch[];
  contextPacket: SourceGroundedContextPacket | null;
  complianceReview?: JournalComplianceReview;
  auditEvents: AuditLogEvent[];
};

type EvidencePassportActionInput = {
  project: ManuscriptProject;
  journalProfileId: string;
  aiDisclosure?: AiUseDisclosureRecord;
  sourceDocuments: SourceDocument[];
  documentChunks: DocumentChunk[];
  evidenceItems: EvidenceItem[];
  contextPacket: SourceGroundedContextPacket | null;
  evidenceProposals: EvidenceProposal[];
  complianceReview?: JournalComplianceReview;
  integrityReview?: IntegrityReviewResult;
  claimRiskScores?: ClaimRiskScore[];
  auditEvents: AuditLogEvent[];
  exportAudience: EvidencePassportAudience;
};

type SaveAiDisclosureInput = AiUseDisclosureRecord & {
  auditAction?: "disclosure questionnaire completed" | "disclosure draft generated" | "disclosure approved" | "disclosure updated";
};

type ReviewerRiskSimulationActionInput = {
  project: ManuscriptProject;
  sections: ManuscriptSection[];
  evidenceItems: EvidenceItem[];
  sourceDocuments: SourceDocument[];
  evidencePassport?: EvidencePassport;
  aiDisclosure?: AiUseDisclosureRecord;
  complianceReview?: JournalComplianceReview;
  integrityReview?: IntegrityReviewResult;
  auditEvents: AuditLogEvent[];
};

type ClaimRiskScoringActionInput = {
  projectId: string;
  evidenceItems: EvidenceItem[];
  sourceDocuments: SourceDocument[];
  complianceReview?: JournalComplianceReview;
  integrityReview?: IntegrityReviewResult;
  reviewerRiskSimulation?: ReviewerRiskSimulationResult;
  aiDisclosure?: AiUseDisclosureRecord;
};

type ReproducibilityReviewActionInput = {
  project: ManuscriptProject;
  journalProfileId: string;
  sections: ManuscriptSection[];
  sourceDocuments: SourceDocument[];
  evidenceItems: EvidenceItem[];
  auditEvents: AuditLogEvent[];
  evidencePassport?: EvidencePassport;
  integrityReview?: IntegrityReviewResult;
};

type DataValidationActionInput = {
  projectId: string;
  sourceDocuments: SourceDocument[];
  evidenceItems: EvidenceItem[];
  sections: ManuscriptSection[];
  evidencePassport?: EvidencePassport;
  claimRiskScores: ClaimRiskScore[];
  reproducibilityReview?: ReproducibilityReviewResult;
  auditEvents: AuditLogEvent[];
};

type ContradictionReviewActionInput = {
  projectId: string;
  evidenceItems: EvidenceItem[];
  sourceDocuments: SourceDocument[];
  documentChunks: DocumentChunk[];
  contextPacket: SourceGroundedContextPacket | null;
  evidenceProposals: EvidenceProposal[];
  claimRiskScores: ClaimRiskScore[];
  dataValidationResult?: DataValidationResult;
  sections: ManuscriptSection[];
};

type RejectionRiskMapActionInput = {
  project: ManuscriptProject;
  journalProfileId: string;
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

type DraftingAgentActionInput = {
  project: ManuscriptProject;
  section: DraftSection;
  evidenceItems: EvidenceItem[];
  sourceDocuments: SourceDocument[];
  claimRiskScores: ClaimRiskScore[];
  dataValidationResult?: DataValidationResult;
  contradictionReview?: ContradictionReviewResult;
  authorNotes: string;
};

async function requireSupabaseUser() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      supabase: null,
      userId: null,
      message: "Supabase environment variables are not configured. Keeping changes in demo/local mode."
    };
  }

  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    return {
      supabase,
      userId: null,
      message: "Please sign in to save ScholaSeal projects and evidence to Supabase."
    };
  }

  return { supabase, userId: data.user.id, message: "" };
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export async function createProjectAction(input: NewProjectInput): Promise<PersistenceActionResult<ManuscriptProject>> {
  const { supabase, userId, message } = await requireSupabaseUser();
  const selectedJournal = input.selectedJournalId ? getJournalRecord(input.selectedJournalId) : undefined;
  const manualJournal = input.manualTargetJournal?.trim();
  const targetJournal = selectedJournal?.name ?? manualJournal ?? input.targetJournal;
  const profile = selectedJournal ? journalRecordToProfile(selectedJournal) : journalProfiles.find((item) => item.name === input.targetJournal) ?? journalProfiles[2];
  const researchCategory = input.researchCategory || input.researchField || "Health & Medical Sciences";

  if (!supabase || !userId) {
    return { ok: false, mode: "mock", message };
  }

  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("manuscript_projects")
    .insert({
      user_id: userId,
      title: input.title,
      research_field: researchCategory,
      article_type: input.articleType,
      abstract_or_idea: input.objective,
      target_journal: targetJournal,
      journal_profile_key: profile.id,
      selected_journal_id: selectedJournal?.id ?? null,
      keywords: input.keywords.split(",").map((keyword) => keyword.trim()).filter(Boolean),
      status: "Planning",
      metadata: {
        author_notes: input.authorNotes ?? "",
        uploaded_source_availability: input.uploadedSourceAvailability,
        data_availability: input.dataAvailability,
        research_category: researchCategory,
        manual_target_journal: manualJournal ?? null,
        selected_journal_name: selectedJournal?.name ?? null,
        journal_rules_author_confirmation_required: true
      },
      created_at: now,
      updated_at: now
    })
    .select("*")
    .single();

  if (error || !data) {
    return { ok: false, mode: "supabase", message: `Project save failed: ${error?.message ?? "No row returned"}` };
  }

  const project = mapProject(data);
  const sectionRows = initialManuscriptSections.map((section) => ({
    user_id: userId,
    project_id: project.id,
    section_name: section.name,
    draft_text: "",
    linked_evidence_count: 0,
    unsupported_claim_count: 0,
    author_review_status: "Not started",
    metadata: {}
  }));

  await supabase.from("manuscript_sections").insert(sectionRows);
  await supabase.from("audit_logs").insert({
    user_id: userId,
    project_id: project.id,
    action: "project created",
    actor: "Author",
    details: "Project created from ScholaSeal MVP form.",
    payload: { source: "new_project_form" }
  });

  revalidatePath("/dashboard");
  return { ok: true, mode: "supabase", data: project, message: "Project saved to Supabase." };
}

export async function saveProjectJournalSelectionAction(projectId: string, journalRecordId: string): Promise<PersistenceActionResult<ManuscriptProject>> {
  const record = getJournalRecord(journalRecordId);
  if (!record) {
    return { ok: false, mode: "mock", message: "Journal record was not found in the ScholaSeal starter database." };
  }

  const derivedProfile = journalRecordToProfile(record);
  const { supabase, userId, message } = await requireSupabaseUser();
  if (!supabase || !userId) {
    return {
      ok: true,
      mode: "mock",
      message: `Demo mode: selected ${record.name} locally. ${message}`.trim()
    };
  }

  const { data, error } = await supabase
    .from("manuscript_projects")
    .update({
      target_journal: record.name,
      journal_profile_key: derivedProfile.id,
      selected_journal_id: record.id,
      updated_at: new Date().toISOString()
    })
    .eq("id", projectId)
    .eq("user_id", userId)
    .select("*")
    .single();

  if (error || !data) {
    return { ok: false, mode: "supabase", message: `Journal selection save failed: ${error?.message ?? "No row returned"}` };
  }

  await appendAuditLog(projectId, "journal record selected", `${record.name} selected for journal compliance. Author confirmation is required before submission.`, userId);
  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/dashboard");
  return { ok: true, mode: "supabase", data: mapProject(data), message: `${record.name} selected. Needs author confirmation before submission.` };
}

export async function saveEvidenceItemsAction(projectId: string, items: EvidenceItem[]): Promise<PersistenceActionResult> {
  const { supabase, userId, message } = await requireSupabaseUser();
  if (!supabase || !userId) {
    return { ok: false, mode: "mock", message };
  }

  const { error: deleteError } = await supabase.from("evidence_items").delete().eq("project_id", projectId).eq("user_id", userId);
  if (deleteError) {
    return { ok: false, mode: "supabase", message: `Evidence save failed during replacement: ${deleteError.message}` };
  }

  const rows = items.map((item) => ({
    ...(isUuid(item.id) ? { id: item.id } : {}),
    user_id: userId,
    project_id: projectId,
    claim: item.claim,
    source_title: item.sourceTitle,
    authors: item.authors,
    year: item.year,
    doi_or_url: item.doiOrUrl,
    evidence_excerpt: item.evidenceExcerpt,
    evidence_strength: item.evidenceStrength,
    claim_type: item.claimType,
    needs_author_review: item.needsAuthorReview,
    notes: item.notes,
    extraction_metadata: {}
  }));

  if (rows.length > 0) {
    const { error } = await supabase.from("evidence_items").insert(rows);
    if (error) {
      return { ok: false, mode: "supabase", message: `Evidence save failed: ${error.message}` };
    }
  }

  await appendAuditLog(projectId, "evidence items saved", "Evidence matrix saved to Supabase.", userId);
  revalidatePath(`/projects/${projectId}`);
  return { ok: true, mode: "supabase", message: "Evidence items saved to Supabase." };
}

export async function saveManuscriptSectionsAction(projectId: string, sections: ManuscriptSection[]): Promise<PersistenceActionResult> {
  const { supabase, userId, message } = await requireSupabaseUser();
  if (!supabase || !userId) {
    return { ok: false, mode: "mock", message };
  }

  const rows = sections.map((section) => ({
    ...(isUuid(section.id) ? { id: section.id } : {}),
    user_id: userId,
    project_id: projectId,
    section_name: section.name,
    draft_text: section.draftText,
    linked_evidence_count: section.linkedEvidenceCount,
    unsupported_claim_count: section.unsupportedClaimCount,
    author_review_status: section.authorReviewStatus,
    metadata: {},
    updated_at: new Date().toISOString()
  }));

  const { error } = await supabase.from("manuscript_sections").upsert(rows, { onConflict: "project_id,section_name" });
  if (error) {
    return { ok: false, mode: "supabase", message: `Section save failed: ${error.message}` };
  }

  await appendAuditLog(projectId, "manuscript sections saved", "Manuscript sections saved to Supabase.", userId);
  revalidatePath(`/projects/${projectId}`);
  return { ok: true, mode: "supabase", message: "Manuscript sections saved to Supabase." };
}

export async function saveSourceDocumentsAction(projectId: string, sources: SourceDocument[]): Promise<PersistenceActionResult> {
  const { supabase, userId, message } = await requireSupabaseUser();
  if (!supabase || !userId) {
    return { ok: false, mode: "mock", message };
  }

  const persistedIds = sources.filter((source) => isUuid(source.id)).map((source) => source.id);
  const deleteQuery = supabase.from("source_documents").delete().eq("project_id", projectId).eq("user_id", userId);
  const { error: deleteError } = persistedIds.length > 0
    ? await deleteQuery.not("id", "in", `(${persistedIds.join(",")})`)
    : await deleteQuery;

  if (deleteError) {
    return { ok: false, mode: "supabase", message: `Source library save failed during replacement: ${deleteError.message}` };
  }

  const rows = sources.map((source) => ({
    ...(isUuid(source.id) ? { id: source.id } : {}),
    user_id: userId,
    project_id: projectId,
    title: source.title,
    authors: source.authors,
    year: source.year,
    doi: source.doi,
    url: source.url,
    venue: source.venue,
    source_type: source.sourceType,
    verification_status: source.verificationStatus,
    author_verified: source.authorVerified,
    notes: source.notes,
    storage_path: source.storagePath ?? null,
    file_name: source.fileName ?? null,
    file_mime_type: source.fileMimeType ?? null,
    file_size: source.fileSize ?? null,
    ingestion_status: source.ingestionStatus,
    chunk_count: source.chunkCount,
    last_ingested_at: source.lastIngestedAt ?? null,
    metadata: {}
  }));

  if (rows.length > 0) {
    const { error } = await supabase.from("source_documents").upsert(rows, { onConflict: "id" });
    if (error) {
      return { ok: false, mode: "supabase", message: `Source library save failed: ${error.message}` };
    }
  }

  await appendAuditLog(projectId, "source library saved", "Source metadata records saved to Supabase.", userId);
  revalidatePath(`/projects/${projectId}`);
  return { ok: true, mode: "supabase", message: "Source library saved to Supabase." };
}

export async function extractManuscriptIntakeAction(projectId: string, formData: FormData): Promise<PersistenceActionResult<ManuscriptIntakeResult>> {
  try {
    const file = formData.get("file");
    const pastedText = String(formData.get("manuscriptText") ?? "").trim();
    const now = new Date().toISOString();

    if (file instanceof File && file.size > 0) {
      const fileType = inferDocumentFileType(file.name, file.type);
      const format = fileType === "DOC" ? "Unsupported" : inferManuscriptFormat(file.name, file.type);
      const source = createManuscriptUploadSource(projectId, file, now);
      const articleType = String(formData.get("articleType") ?? "");
      const researchField = String(formData.get("researchField") ?? "");

      if (fileType === "DOC") {
        const result = createNotConfiguredIntakeResult(projectId, "Unsupported", { ...source, ingestionStatus: "Needs Review" });
        result.message = unsupportedDocMessage;
        result.warnings = [unsupportedDocMessage];
        const persisted = await persistManuscriptUpload({ projectId, result, file, source: result.sourceDocument });
        return { ok: false, mode: persisted.mode, data: persisted.result, message: persisted.message };
      }

      if (format === "Unsupported") {
        return {
          ok: false,
          mode: "mock",
          message: "Unsupported manuscript file type. Paste text or upload TXT/Markdown for now."
        };
      }

      const extraction = await extractDocumentFile(file);
      if (extraction.extractionStatus === "Unsupported" || extraction.extractionStatus === "Failed Safely" || extraction.extractionStatus === "No Selectable Text") {
        const result = createNotConfiguredIntakeResult(projectId, format, { ...source, ingestionStatus: extraction.extractionStatus === "No Selectable Text" ? "Needs Review" : "Failed" });
        result.status = extraction.extractionStatus === "No Selectable Text" ? "Needs Review" : "Failed";
        result.message = extraction.errorMessage ?? extraction.warnings[0] ?? "Document extraction failed safely.";
        result.warnings = extraction.warnings;
        result.documentExtraction = extraction;
        const persisted = await persistManuscriptUpload({ projectId, result, file, source: result.sourceDocument });
        return { ok: false, mode: persisted.mode, data: persisted.result, message: persisted.message };
      }

      const parsed = parseManuscriptText({
        projectId,
        text: extraction.extractedText,
        method: "Upload",
        format,
        articleType,
        researchField,
        documentExtraction: extraction,
        sourceDocument: { ...source, ingestionStatus: extraction.extractionStatus === "Extracted" ? "Extracted" : "Needs Review", lastIngestedAt: now }
      });
      const persisted = await persistManuscriptUpload({ projectId, result: parsed, file, source: parsed.sourceDocument, rawText: extraction.extractedText });
      return { ok: parsed.status === "Extracted", mode: persisted.mode, data: persisted.result, message: persisted.message };
    }

    if (pastedText) {
      const articleType = String(formData.get("articleType") ?? "");
      const researchField = String(formData.get("researchField") ?? "");
      const parsed = parseManuscriptText({
        projectId,
        text: pastedText,
        method: "Paste",
        format: "Pasted text",
        articleType,
        researchField
      });
      const persisted = await persistManuscriptUpload({ projectId, result: parsed, rawText: pastedText });
      return { ok: parsed.status === "Extracted", mode: persisted.mode, data: persisted.result, message: persisted.message };
    }

    return {
      ok: false,
      mode: "mock",
      message: "Paste manuscript text or choose a TXT, Markdown, DOCX, or PDF file before extraction."
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown manuscript intake error";
    const requestFailed = /failed to fetch|networkerror|body|payload|request|storage|fetch/i.test(message);
    return {
      ok: false,
      mode: "mock",
      message: requestFailed
        ? `The upload request failed. Check file size, local server status, and storage policies. Details: ${message}. Uploaded manuscripts are not submitted to any journal.`
        : `Manuscript intake failed safely: ${message}. Uploaded manuscripts are not submitted to any journal.`
    };
  }
}

export async function ingestSourceFileAction(projectId: string, formData: FormData): Promise<PersistenceActionResult<IngestedSourcePayload>> {
  try {
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) {
      return { ok: false, mode: "mock", message: "Choose a PDF, TXT, CSV, or Markdown/notes file before starting ingestion." };
    }

    const maxFileSize = 10 * 1024 * 1024;
    if (file.size > maxFileSize) {
      return { ok: false, mode: "mock", message: "Upload is limited to 10 MB in the MVP ingestion pipeline." };
    }

    if (isDocxFile(file.name, file.type)) {
      return { ok: false, mode: "mock", message: docxNotConfiguredMessage };
    }

    if (isUnsupportedUpload(file.name, file.type)) {
      return { ok: false, mode: "mock", message: unsupportedFileMessage };
    }

    const now = new Date().toISOString();
    const sourceId = crypto.randomUUID();
    const sourceType = inferSourceType(file.name, file.type);
    const chunkSize = parseBoundedInteger(String(formData.get("chunkSize") ?? ""), 1200, 300, 4000);
    const overlap = parseBoundedInteger(String(formData.get("overlap") ?? ""), 120, 0, Math.floor(chunkSize / 2));
    const title = String(formData.get("title") ?? "").trim() || file.name.replace(/\.[^.]+$/, "");
    const source: SourceDocument = {
      id: sourceId,
      projectId,
      title,
      authors: String(formData.get("authors") ?? "").trim(),
      year: String(formData.get("year") ?? "").trim(),
      doi: String(formData.get("doi") ?? "").trim(),
      url: String(formData.get("url") ?? "").trim(),
      venue: String(formData.get("venue") ?? "").trim(),
      sourceType,
      verificationStatus: "Needs Review",
      authorVerified: false,
      notes: String(formData.get("notes") ?? "").trim(),
      fileName: file.name,
      fileMimeType: file.type || "application/octet-stream",
      fileSize: file.size,
      ingestionStatus: "Registered",
      chunkCount: 0,
      createdAt: now,
      updatedAt: now
    };

  const textExtraction = new MvpTextExtractionService();
  const metadataExtraction = new MvpMetadataExtractionService();
  const chunking = new MvpChunkingService();
  const extracted = await textExtraction.extractText({ sourceDocument: source, file });
  const metadata = await metadataExtraction.extractMetadata({ sourceDocument: source, rawText: extracted.data?.text });
  const metadataPatch = metadata.data ?? {};
  const sourceForChunking: SourceDocument = {
    ...source,
    ...metadataPatch,
    title: metadataPatch.title ?? source.title,
    ingestionStatus: extracted.status === "completed" ? "Extracted" : sourceType === "PDF" ? "Needs Review" : "Failed",
    lastIngestedAt: now,
    updatedAt: now
  };

  const chunks = extracted.data?.text
    ? (await chunking.chunkText({ sourceDocument: sourceForChunking, text: extracted.data.text, chunkSize, overlap })).data ?? []
    : [];

  const finalSource: SourceDocument = {
    ...sourceForChunking,
    ingestionStatus: chunks.length > 0 ? "Chunked" : sourceForChunking.ingestionStatus,
    chunkCount: chunks.length,
    lastIngestedAt: now,
    updatedAt: now
  };

  const { supabase, userId, message } = await requireSupabaseUser();
  if (!supabase || !userId) {
    return {
      ok: chunks.length > 0,
      mode: "mock",
      data: { source: finalSource, chunks },
      message: chunks.length > 0
        ? `Demo mode: ${chunks.length} chunks created locally from ${file.name}. ${message}`
        : `${extracted.message} ${message}`.trim()
    };
  }

  const storagePath = `${userId}/${projectId}/${sourceId}/${sanitizeFileName(file.name)}`;
  const upload = await supabase.storage.from("source-documents").upload(storagePath, file, {
    contentType: file.type || "application/octet-stream",
    upsert: false
  });

  if (upload.error) {
    await appendAuditLog(projectId, "source upload failed", `Storage upload failed for ${file.name}: ${upload.error.message}`, userId);
    return { ok: false, mode: "supabase", message: `Source upload failed: ${upload.error.message}` };
  }

  const storedSource: SourceDocument = {
    ...finalSource,
    userId,
    storagePath,
    ingestionStatus: finalSource.ingestionStatus
  };

  const { data: insertedSource, error: sourceError } = await supabase
    .from("source_documents")
    .insert({
      id: storedSource.id,
      user_id: userId,
      project_id: projectId,
      title: storedSource.title,
      authors: storedSource.authors,
      year: storedSource.year,
      doi: storedSource.doi,
      url: storedSource.url,
      venue: storedSource.venue,
      source_type: storedSource.sourceType,
      verification_status: storedSource.verificationStatus,
      author_verified: storedSource.authorVerified,
      notes: storedSource.notes,
      storage_path: storedSource.storagePath ?? null,
      file_name: storedSource.fileName ?? null,
      file_mime_type: storedSource.fileMimeType ?? null,
      file_size: storedSource.fileSize ?? null,
      ingestion_status: storedSource.ingestionStatus,
      chunk_count: storedSource.chunkCount,
      last_ingested_at: storedSource.lastIngestedAt ?? null,
      metadata: {
        extraction: extracted.data?.metadata ?? {},
        upload_error: null
      },
      created_at: storedSource.createdAt,
      updated_at: storedSource.updatedAt
    })
    .select("*")
    .single();

  if (sourceError || !insertedSource) {
    return { ok: false, mode: "supabase", message: `Source registration failed: ${sourceError?.message ?? "No row returned"}` };
  }

  let insertedChunks: DocumentChunk[] = [];
  if (chunks.length > 0) {
    const { data: chunkRows, error: chunkError } = await supabase
      .from("document_chunks")
      .insert(chunks.map((chunk) => ({
        id: chunk.id,
        user_id: userId,
        project_id: projectId,
        source_document_id: insertedSource.id,
        chunk_index: chunk.chunkIndex,
        content: chunk.content,
        page_number: chunk.pageNumber ?? null,
        section_heading: chunk.sectionHeading ?? null,
        token_count: chunk.tokenCount ?? null,
        embedding_status: "Not started",
        metadata: chunk.metadata
      })))
      .select("*");

    if (chunkError) {
      await supabase.from("source_documents").update({ ingestion_status: "Failed", chunk_count: 0 }).eq("id", insertedSource.id).eq("user_id", userId);
      await appendAuditLog(projectId, "source chunking failed", `Chunk storage failed for ${file.name}: ${chunkError.message}`, userId);
      return { ok: false, mode: "supabase", message: `Chunk storage failed: ${chunkError.message}` };
    }

    insertedChunks = chunkRows?.map(mapDocumentChunk) ?? [];
  }

  await supabase.from("rag_runs").insert({
    user_id: userId,
    project_id: projectId,
    source_document_id: insertedSource.id,
    run_type: "ingestion",
    status: insertedChunks.length > 0 ? "Completed" : storedSource.ingestionStatus === "Failed" ? "Failed" : "Completed",
    input: { file_name: file.name, source_type: sourceType, chunk_size: chunkSize, overlap },
    output: { chunk_count: insertedChunks.length, extraction_kind: extracted.data?.extractionKind ?? null },
    message: insertedChunks.length > 0 ? `${insertedChunks.length} chunks created from uploaded source.` : extracted.message
  });

  await appendAuditLog(projectId, "source ingested", `${file.name} registered${insertedChunks.length > 0 ? ` and chunked into ${insertedChunks.length} chunks` : "; extraction needs review"}.`, userId);
  revalidatePath(`/projects/${projectId}`);

    return {
      ok: true,
      mode: "supabase",
      data: { source: mapSourceDocument(insertedSource), chunks: insertedChunks },
      message: insertedChunks.length > 0 ? `Uploaded and chunked ${file.name} into ${insertedChunks.length} chunks.` : extracted.message
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown ingestion error";
    return {
      ok: false,
      mode: "mock",
      message: `Source ingestion failed safely: ${message}. No research content was generated or submitted.`
    };
  }
}

function createManuscriptUploadSource(projectId: string, file: File, now: string): SourceDocument {
  return {
    id: crypto.randomUUID(),
    projectId,
    title: file.name.replace(/\.[^.]+$/, "") || file.name,
    authors: "",
    year: "",
    doi: "",
    url: "",
    venue: "",
    sourceType: "Manuscript Upload",
    verificationStatus: "Needs Review",
    authorVerified: false,
    notes: "Manuscript upload for deterministic section extraction. Extracted sections require author review.",
    fileName: file.name,
    fileMimeType: file.type || "application/octet-stream",
    fileSize: file.size,
    ingestionStatus: "Registered",
    chunkCount: 0,
    createdAt: now,
    updatedAt: now
  };
}

async function persistManuscriptUpload(input: ManuscriptUploadPersistenceInput): Promise<{ mode: PersistenceMode; result: ManuscriptIntakeResult; message: string }> {
  const { supabase, userId, message } = await requireSupabaseUser();
  if (!supabase || !userId) {
    return { mode: "mock", result: input.result, message: `${input.result.message} ${message}`.trim() };
  }

  let source = input.source;
  let storagePath: string | undefined;

  if (source && input.file) {
    storagePath = `${userId}/${input.projectId}/manuscript-intake/${source.id}/${sanitizeFileName(input.file.name)}`;
    const upload = await supabase.storage.from("source-documents").upload(storagePath, input.file, {
      contentType: input.file.type || "application/octet-stream",
      upsert: false
    });

    if (upload.error) {
      await appendAuditLog(input.projectId, "manuscript upload failed", `Storage upload failed for ${input.file.name}: ${upload.error.message}`, userId);
      const blocked = /policy|row-level|rls|permission|forbidden|unauthorized/i.test(upload.error.message);
      const safeMessage = blocked
        ? "File upload was blocked by storage policy. Check Supabase Storage policies for source-documents."
        : `Manuscript upload failed safely: ${upload.error.message}. Paste text or upload TXT/Markdown for now.`;
      return {
        mode: "supabase",
        result: input.result,
        message: safeMessage
      };
    }

    source = { ...source, userId, storagePath, ingestionStatus: input.result.status === "Extracted" ? "Extracted" : "Needs Review", updatedAt: new Date().toISOString() };
    await supabase.from("source_documents").upsert({
      id: source.id,
      user_id: userId,
      project_id: input.projectId,
      title: source.title,
      authors: source.authors,
      year: source.year,
      doi: source.doi,
      url: source.url,
      venue: source.venue,
      source_type: source.sourceType,
      verification_status: source.verificationStatus,
      author_verified: source.authorVerified,
      notes: source.notes,
      storage_path: storagePath,
      file_name: source.fileName ?? null,
      file_mime_type: source.fileMimeType ?? null,
      file_size: source.fileSize ?? null,
      ingestion_status: source.ingestionStatus,
      chunk_count: 0,
      last_ingested_at: input.result.status === "Extracted" ? new Date().toISOString() : null,
      metadata: {
        manuscript_intake: true,
        extraction_status: input.result.status,
        extraction_format: input.result.format
      },
      created_at: source.createdAt,
      updated_at: source.updatedAt
    }, { onConflict: "id" });
  }

  const uploadInsert = await supabase.from("manuscript_uploads").insert({
    id: input.result.id,
    user_id: userId,
    project_id: input.projectId,
    source_document_id: source?.id ?? null,
    method: input.result.method,
    file_format: input.result.format,
    file_name: input.file?.name ?? null,
    file_mime_type: input.file?.type || null,
    file_size: input.file?.size ?? null,
    storage_path: storagePath ?? null,
    extraction_status: input.result.status,
    extraction_message: input.result.message,
    warnings: input.result.warnings,
    detected_sections: input.result.detectedSections.map((section) => ({
      id: section.id,
      original_heading: section.originalHeading ?? section.originalName,
      normalized_section_type: section.normalizedSectionType,
      status: section.status,
      confidence: section.confidence,
      extraction_basis: section.extractionBasis,
      warning: section.warning ?? null,
      order: section.order
    })),
    confidence_summary: input.result.confidenceSummary ?? {},
    citation_metadata: input.result.citationMetadata ?? {},
    expected_missing_sections: input.result.expectedMissingSections ?? [],
    extraction_mode: input.result.extractionMode ?? "deterministic_smart",
    metadata: {
      section_count: input.result.detectedSections.length,
      has_raw_text: Boolean(input.rawText),
      extraction_mode: input.result.extractionMode ?? "deterministic_smart",
      confidence_summary: input.result.confidenceSummary ?? {},
      citation_metadata: input.result.citationMetadata ?? {},
      expected_missing_sections: input.result.expectedMissingSections ?? [],
      detected_sections: input.result.detectedSections.map((section) => ({
        id: section.id,
        original_heading: section.originalHeading ?? section.originalName,
        normalized_section_type: section.normalizedSectionType,
        status: section.status,
        confidence: section.confidence,
        extraction_basis: section.extractionBasis,
        warning: section.warning ?? null,
        order: section.order
      }))
    }
  });

  if (uploadInsert.error) {
    await appendAuditLog(input.projectId, "manuscript intake persistence failed", uploadInsert.error.message, userId);
  }

  if (input.result.rawReferenceBlock) {
    await supabase.from("raw_reference_blocks").insert({
      id: input.result.rawReferenceBlock.id,
      user_id: userId,
      project_id: input.projectId,
      manuscript_upload_id: input.result.id,
      raw_text: input.result.rawReferenceBlock.rawText,
      parser_status: input.result.rawReferenceBlock.parserStatus,
      citation_patterns: input.result.rawReferenceBlock.citationPatterns ?? [],
      metadata: {
        prepared_for_future_doi_lookup: true,
        citation_patterns: input.result.rawReferenceBlock.citationPatterns ?? []
      }
    });
  }

  await appendAuditLog(
    input.projectId,
    input.file ? "manuscript uploaded" : "manuscript pasted",
    input.result.status === "Extracted"
      ? `${input.result.detectedSections.length} manuscript section(s) extracted for author review.`
      : input.result.message,
    userId
  );

  revalidatePath(`/projects/${input.projectId}`);

  return {
    mode: "supabase",
    result: { ...input.result, sourceDocument: source },
    message: input.result.message
  };
}

export async function generateEmbeddingsForSourceAction(projectId: string, sourceDocumentId: string, fallbackChunks: DocumentChunk[]): Promise<PersistenceActionResult<EmbeddingBatchPayload>> {
  return generateChunkEmbeddings(projectId, fallbackChunks.filter((chunk) => chunk.sourceDocumentId === sourceDocumentId), sourceDocumentId);
}

export async function generateEmbeddingsForProjectAction(projectId: string, fallbackChunks: DocumentChunk[]): Promise<PersistenceActionResult<EmbeddingBatchPayload>> {
  return generateChunkEmbeddings(projectId, fallbackChunks);
}

export async function runRetrievalQueryAction(
  projectId: string,
  query: string,
  method: "vector" | "keyword" | "hybrid",
  fallbackSources: SourceDocument[],
  fallbackChunks: DocumentChunk[]
): Promise<PersistenceActionResult<RetrievalActionPayload>> {
  const normalizedQuery = query.trim();
  if (!normalizedQuery) {
    return {
      ok: false,
      mode: "mock",
      message: "Enter a research query before running retrieval.",
      data: { matches: [], contextPacket: buildContextPacket("", []) }
    };
  }

  const { supabase, userId, message } = await requireSupabaseUser();
  if (!supabase || !userId) {
    const matches = await runDemoRetrieval(normalizedQuery, method, fallbackSources, fallbackChunks);
    return {
      ok: true,
      mode: "mock",
      data: { matches, contextPacket: buildContextPacket(normalizedQuery, matches) },
      message: `Demo retrieval returned ${matches.length} source-grounded chunks. ${message}`
    };
  }

  const service = new SupabaseRetrievalService(getDefaultEmbeddingProvider());
  const result = method === "vector"
    ? await service.vectorSearch({ projectId, query: normalizedQuery, limit: 8 })
    : method === "keyword"
      ? await service.keywordSearch({ projectId, query: normalizedQuery, limit: 8 })
      : await service.hybridSearch({ projectId, query: normalizedQuery, limit: 8 });

  const matches = result.data ?? [];
  const contextPacket = buildContextPacket(normalizedQuery, matches);

  await supabase.from("rag_runs").insert({
    user_id: userId,
    project_id: projectId,
    run_type: "retrieval",
    status: result.status === "completed" ? "Completed" : result.status === "failed" ? "Failed" : "Not configured",
    input: { query: normalizedQuery, method },
    output: { match_count: matches.length, context_packet_warning_count: contextPacket.warnings.length },
    message: result.message
  });
  await appendAuditLog(projectId, "retrieval run", `${method} retrieval returned ${matches.length} chunks for author review.`, userId);
  revalidatePath(`/projects/${projectId}`);

  return {
    ok: result.status === "completed",
    mode: "supabase",
    data: { matches, contextPacket },
    message: result.status === "completed" ? `Retrieval returned ${matches.length} chunks.` : result.message
  };
}

export async function runJournalComplianceReviewAction(projectId: string, profileId: string, sections: ManuscriptSection[], aiDisclosure?: AiUseDisclosureRecord, journalRecord?: JournalMetadataRecord): Promise<PersistenceActionResult<JournalComplianceReview>> {
  const record = journalRecord ?? getJournalRecord(profileId.replace(/^journal-db-/, ""));
  const profile = record ? journalRecordToProfile(record) : journalProfiles.find((item) => item.id === profileId) ?? journalProfiles[2];
  const result = runJournalComplianceAgent({ projectId, profile, journalRecord: record, sections, aiDisclosure });
  if (!result.data) {
    return { ok: false, mode: "mock", message: result.message };
  }

  const review = result.data;
  const { supabase, userId, message } = await requireSupabaseUser();
  if (!supabase || !userId) {
    return { ok: true, mode: "mock", data: review, message: `${result.message} ${message}`.trim() };
  }

  const { data: reviewRow, error: reviewError } = await supabase
    .from("journal_compliance_reviews")
    .insert({
      id: review.id,
      user_id: userId,
      project_id: projectId,
      journal_profile_key: profile.id,
      journal_profile_name: record?.name ?? profile.name,
      status: review.status,
      summary: review.summary,
      issue_count: review.issueCount,
      metadata: {
        publisher_style: profile.publisherStyle,
        ai_disclosure_status: aiDisclosure?.status ?? "Not Run",
        selected_journal_id: record?.id ?? null,
        selected_journal_name: record?.name ?? null,
        verification_status: record?.verificationStatus ?? null,
        last_verified_date: record?.lastVerifiedDate ?? null,
        needs_author_confirmation: record?.needsAuthorConfirmation ?? true
      }
    })
    .select("*")
    .single();

  if (reviewError || !reviewRow) {
    return { ok: false, mode: "supabase", message: `Journal compliance review save failed: ${reviewError?.message ?? "No row returned"}` };
  }

  const issueRows = review.issues.map((issue) => ({
    id: issue.id,
    user_id: userId,
    project_id: projectId,
    review_id: reviewRow.id,
    requirement_key: issue.requirementKey,
    requirement_name: issue.requirementName,
    status: issue.status,
    severity: issue.severity,
    explanation: issue.explanation,
    recommended_action: issue.recommendedAction,
    profile_source: issue.profileSource,
    resolved: issue.resolved,
    metadata: {
      source_url: issue.sourceUrl ?? null,
      last_checked_date: issue.lastCheckedDate ?? null,
      verification_status: issue.verificationStatus ?? null,
      needs_author_confirmation: true
    }
  }));

  const { data: insertedIssues, error: issueError } = await supabase
    .from("journal_compliance_issues")
    .insert(issueRows)
    .select("*");

  if (issueError) {
    return { ok: false, mode: "supabase", message: `Journal compliance issue save failed: ${issueError.message}` };
  }

  await appendAuditLog(projectId, "journal compliance review run", result.message, userId);
  for (const issue of review.issues.filter((item) => item.status === "Missing" || item.status === "Needs Review")) {
    await appendAuditLog(projectId, "compliance issue created", `${issue.requirementName}: ${issue.status}.`, userId);
  }

  revalidatePath(`/projects/${projectId}`);
  const mappedIssues = insertedIssues?.map(mapJournalComplianceIssue) ?? [];
  return {
    ok: true,
    mode: "supabase",
    data: mapJournalComplianceReview(reviewRow, mappedIssues),
    message: result.message
  };
}

export async function updateComplianceIssueStatusAction(projectId: string, issueId: string, status: ComplianceStatus): Promise<PersistenceActionResult<JournalComplianceIssue>> {
  const { supabase, userId, message } = await requireSupabaseUser();
  if (!supabase || !userId) {
    return { ok: false, mode: "mock", message };
  }

  const { data, error } = await supabase
    .from("journal_compliance_issues")
    .update({
      status,
      resolved: status === "Complete" || status === "Not Applicable",
      updated_at: new Date().toISOString()
    })
    .eq("id", issueId)
    .eq("project_id", projectId)
    .eq("user_id", userId)
    .select("*")
    .single();

  if (error || !data) {
    return { ok: false, mode: "supabase", message: `Compliance issue update failed: ${error?.message ?? "No row returned"}` };
  }

  if (status === "Complete" || status === "Not Applicable") {
    await appendAuditLog(projectId, "compliance issue resolved", `${data.requirement_name} marked ${status}.`, userId);
  }

  revalidatePath(`/projects/${projectId}`);
  return { ok: true, mode: "supabase", data: mapJournalComplianceIssue(data), message: "Compliance issue updated." };
}

export async function runIntegrityReviewAction(input: IntegrityReviewActionInput): Promise<PersistenceActionResult<IntegrityReviewResult>> {
  const review = runIntegrityAgentReview(input);
  const { supabase, userId, message } = await requireSupabaseUser();
  if (!supabase || !userId) {
    return { ok: true, mode: "mock", data: review, message: `Deterministic integrity review completed. ${message}` };
  }

  const { data, error } = await supabase
    .from("integrity_reviews")
    .insert({
      id: review.id,
      user_id: userId,
      project_id: input.projectId,
      review_type: review.reviewType,
      status: review.status,
      issues: review.issues,
      summary: {
        score: review.score,
        scoreExplanation: review.scoreExplanation,
        severitySummary: review.severitySummary,
        categorySummary: review.categorySummary
      },
      integrity_score: review.score,
      score_explanation: review.scoreExplanation,
      severity_summary: review.severitySummary,
      category_summary: review.categorySummary
    })
    .select("*")
    .single();

  if (error || !data) {
    return { ok: false, mode: "supabase", message: `Integrity review save failed: ${error?.message ?? "No row returned"}` };
  }

  await appendAuditLog(input.projectId, "integrity review run", `Deterministic integrity review completed with score ${review.score}/100 and ${review.issues.length} issues.`, userId);
  revalidatePath(`/projects/${input.projectId}`);

  return {
    ok: true,
    mode: "supabase",
    data: mapIntegrityReview(data),
    message: `Deterministic integrity review completed with score ${review.score}/100.`
  };
}

export async function saveAiDisclosureAction(input: SaveAiDisclosureInput): Promise<PersistenceActionResult<AiUseDisclosureRecord>> {
  const generated = generateAiUseDisclosureStatement(input.answers);
  const record: AiUseDisclosureRecord = {
    ...input,
    draftStatement: input.draftStatement.trim() || generated.statement,
    warnings: generated.warnings,
    updatedAt: new Date().toISOString()
  };
  const { supabase, userId, message } = await requireSupabaseUser();
  if (!supabase || !userId) {
    return { ok: true, mode: "mock", data: record, message: `AI-use disclosure updated locally. ${message}` };
  }

  const { data, error } = await supabase
    .from("ai_use_disclosures")
    .upsert({
      ...(isUuid(record.id) ? { id: record.id } : {}),
      user_id: userId,
      project_id: record.projectId,
      status: record.status,
      answers: record.answers,
      draft_statement: record.draftStatement,
      warnings: record.warnings,
      updated_at: record.updatedAt
    }, { onConflict: "project_id,user_id" })
    .select("*")
    .single();

  if (error || !data) {
    return { ok: false, mode: "supabase", message: `AI-use disclosure save failed: ${error?.message ?? "No row returned"}` };
  }

  const auditAction = input.auditAction ?? (record.status === "Approved" ? "disclosure approved" : "disclosure updated");
  await appendAuditLog(record.projectId, auditAction, `AI-use disclosure status is ${record.status}.`, userId);
  revalidatePath(`/projects/${record.projectId}`);

  return {
    ok: true,
    mode: "supabase",
    data: mapAiDisclosure(data),
    message: "AI-use disclosure saved to Supabase."
  };
}

export async function runReviewerRiskSimulationAction(input: ReviewerRiskSimulationActionInput): Promise<PersistenceActionResult<ReviewerRiskSimulationResult>> {
  const review = runReviewerRiskSimulation({
    ...input,
    researchFieldProfile: getResearchFieldProfile(input.project.researchField)
  });
  const { supabase, userId, message } = await requireSupabaseUser();
  if (!supabase || !userId) {
    return { ok: true, mode: "mock", data: review, message: `Reviewer Risk Simulation generated locally. ${message}` };
  }

  const { data, error } = await supabase
    .from("reviewer_risk_simulations")
    .insert({
      id: review.id,
      user_id: userId,
      project_id: input.project.id,
      review_type: review.reviewType,
      reviewer_readiness_score: review.score,
      score_explanation: review.scoreExplanation,
      risks: review.risks,
      severity_summary: review.severitySummary,
      category_summary: review.categorySummary
    })
    .select("*")
    .single();

  if (error || !data) {
    return { ok: false, mode: "supabase", message: `Reviewer risk simulation save failed: ${error?.message ?? "No row returned"}` };
  }

  await appendAuditLog(input.project.id, "reviewer risk simulation generated", `Reviewer Risk Simulation generated with score ${review.score}/100 and ${review.risks.length} risks.`, userId);
  revalidatePath(`/projects/${input.project.id}`);

  return {
    ok: true,
    mode: "supabase",
    data: mapReviewerRiskSimulation(data),
    message: `Reviewer Risk Simulation generated with score ${review.score}/100.`
  };
}

export async function runClaimRiskScoringAction(input: ClaimRiskScoringActionInput): Promise<PersistenceActionResult<ClaimRiskScore[]>> {
  const scores = scoreClaims(input);
  const { supabase, userId, message } = await requireSupabaseUser();
  if (!supabase || !userId) {
    return { ok: true, mode: "mock", data: scores, message: `Claim Risk Score generated locally for ${scores.length} evidence rows. ${message}` };
  }

  const { error: deleteError } = await supabase
    .from("claim_risk_scores")
    .delete()
    .eq("project_id", input.projectId)
    .eq("user_id", userId);

  if (deleteError) {
    return { ok: false, mode: "supabase", message: `Claim risk refresh failed during replacement: ${deleteError.message}` };
  }

  if (scores.length === 0) {
    await appendAuditLog(input.projectId, "claim risk scoring refreshed", "Claim Risk Score refreshed with no evidence rows available.", userId);
    revalidatePath(`/projects/${input.projectId}`);
    return { ok: true, mode: "supabase", data: [], message: "Claim Risk Score refreshed with no evidence rows available." };
  }

  const { data, error } = await supabase
    .from("claim_risk_scores")
    .insert(scores.map((score) => ({
      id: score.id,
      user_id: userId,
      project_id: input.projectId,
      evidence_item_id: score.evidenceItemId,
      claim_text: score.claimText,
      risk_score: score.score,
      risk_level: score.level,
      risk_categories: score.categories,
      risk_explanation: score.riskExplanation,
      evidence_basis: score.evidenceBasis,
      recommended_author_action: score.recommendedAuthorAction,
      author_verification_status: score.authorVerificationStatus,
      linked_source_metadata: score.linkedSourceMetadata
    })))
    .select("*");

  if (error || !data) {
    return { ok: false, mode: "supabase", message: `Claim risk save failed: ${error?.message ?? "No rows returned"}` };
  }

  await appendAuditLog(input.projectId, "claim risk scoring generated", `Claim Risk Score generated for ${scores.length} evidence rows.`, userId);
  revalidatePath(`/projects/${input.projectId}`);

  return {
    ok: true,
    mode: "supabase",
    data: data.map(mapClaimRiskScore),
    message: `Claim Risk Score generated for ${scores.length} evidence rows.`
  };
}

export async function runReproducibilityReviewAction(input: ReproducibilityReviewActionInput): Promise<PersistenceActionResult<ReproducibilityReviewResult>> {
  const journalProfile = journalProfiles.find((item) => item.id === input.journalProfileId) ?? journalProfiles[2];
  const review = runMethodsReproducibilityReview({
    projectId: input.project.id,
    sections: input.sections,
    sourceDocuments: input.sourceDocuments,
    evidenceItems: input.evidenceItems,
    researchFieldProfile: getResearchFieldProfile(input.project.researchField),
    journalProfile,
    auditEvents: input.auditEvents,
    evidencePassport: input.evidencePassport,
    integrityReview: input.integrityReview
  });

  const { supabase, userId, message } = await requireSupabaseUser();
  if (!supabase || !userId) {
    return { ok: true, mode: "mock", data: review, message: `Methods Reproducibility Checker generated locally. ${message}` };
  }

  const { data, error } = await supabase
    .from("methods_reproducibility_reviews")
    .insert({
      id: review.id,
      user_id: userId,
      project_id: input.project.id,
      review_type: review.reviewType,
      status: review.status,
      reproducibility_score: review.score,
      score_explanation: review.scoreExplanation,
      issues: review.issues,
      checklist: review.checklist,
      field_profile_checks: review.fieldProfileChecks,
      severity_summary: review.severitySummary,
      category_summary: review.categorySummary,
      review
    })
    .select("*")
    .single();

  if (error || !data) {
    return { ok: false, mode: "supabase", message: `Reproducibility review save failed: ${error?.message ?? "No row returned"}` };
  }

  await appendAuditLog(input.project.id, "reproducibility review generated", `Methods Reproducibility Checker generated with score ${review.score}/100 and ${review.issues.length} issues.`, userId);
  revalidatePath(`/projects/${input.project.id}`);

  return {
    ok: true,
    mode: "supabase",
    data: mapReproducibilityReview(data),
    message: `Methods Reproducibility Checker generated with score ${review.score}/100.`
  };
}

export async function runDataValidationAction(input: DataValidationActionInput): Promise<PersistenceActionResult<DataValidationResult>> {
  const review = runDataToClaimValidation(input);
  const { supabase, userId, message } = await requireSupabaseUser();
  if (!supabase || !userId) {
    return { ok: true, mode: "mock", data: review, message: `Data-to-Claim Validator generated locally. ${message}` };
  }

  const { data, error } = await supabase
    .from("data_validation_reviews")
    .insert({
      id: review.id,
      user_id: userId,
      project_id: input.projectId,
      review_type: review.reviewType,
      validation_score: review.score,
      score_explanation: review.scoreExplanation,
      items: review.items,
      status_summary: review.statusSummary,
      severity_summary: review.severitySummary,
      review
    })
    .select("*")
    .single();

  if (error || !data) {
    return { ok: false, mode: "supabase", message: `Data validation save failed: ${error?.message ?? "No row returned"}` };
  }

  await appendAuditLog(input.projectId, "data validation generated", `Data-to-Claim Validator generated with score ${review.score}/100 and ${review.items.length} validation items.`, userId);
  revalidatePath(`/projects/${input.projectId}`);

  return {
    ok: true,
    mode: "supabase",
    data: mapDataValidationResult(data),
    message: `Data-to-Claim Validator generated with score ${review.score}/100.`
  };
}

export async function runContradictionReviewAction(input: ContradictionReviewActionInput): Promise<PersistenceActionResult<ContradictionReviewResult>> {
  const review = runContradictionReview(input);
  const { supabase, userId, message } = await requireSupabaseUser();
  if (!supabase || !userId) {
    return { ok: true, mode: "mock", data: review, message: `Contradictory Evidence Finder generated locally. ${message}` };
  }

  const { data, error } = await supabase
    .from("contradiction_reviews")
    .insert({
      id: review.id,
      user_id: userId,
      project_id: input.projectId,
      review_type: review.reviewType,
      contradiction_score: review.score,
      score_explanation: review.scoreExplanation,
      items: review.items,
      status_summary: review.statusSummary,
      severity_summary: review.severitySummary,
      review
    })
    .select("*")
    .single();

  if (error || !data) {
    return { ok: false, mode: "supabase", message: `Contradiction review save failed: ${error?.message ?? "No row returned"}` };
  }

  await appendAuditLog(input.projectId, "contradiction review generated", `Contradictory Evidence Finder generated with score ${review.score}/100 and ${review.items.length} risk items.`, userId);
  revalidatePath(`/projects/${input.projectId}`);

  return {
    ok: true,
    mode: "supabase",
    data: mapContradictionReview(data),
    message: `Contradictory Evidence Finder generated with score ${review.score}/100.`
  };
}

export async function runRejectionRiskMapAction(input: RejectionRiskMapActionInput): Promise<PersistenceActionResult<RejectionRiskMapResult>> {
  const journalProfile = journalProfiles.find((item) => item.id === input.journalProfileId) ?? journalProfiles[2];
  const researchFieldProfile = getResearchFieldProfile(input.project.researchField);
  const review = runJournalRejectionRiskMap({
    project: input.project,
    journalProfile,
    researchFieldProfile,
    sections: input.sections,
    evidenceItems: input.evidenceItems,
    sourceDocuments: input.sourceDocuments,
    aiDisclosure: input.aiDisclosure,
    complianceReview: input.complianceReview,
    integrityReview: input.integrityReview,
    reviewerRiskSimulation: input.reviewerRiskSimulation,
    claimRiskScores: input.claimRiskScores,
    reproducibilityReview: input.reproducibilityReview,
    dataValidationResult: input.dataValidationResult,
    contradictionReview: input.contradictionReview,
    evidencePassport: input.evidencePassport,
    exportPack: input.exportPack,
    auditEvents: input.auditEvents
  });
  const { supabase, userId, message } = await requireSupabaseUser();
  if (!supabase || !userId) {
    return { ok: true, mode: "mock", data: review, message: `Journal Rejection Risk Map generated locally. ${message}` };
  }

  const { data, error } = await supabase
    .from("rejection_risk_maps")
    .insert({
      id: review.id,
      user_id: userId,
      project_id: input.project.id,
      review_type: review.reviewType,
      rejection_risk_score: review.score,
      score_explanation: review.scoreExplanation,
      items: review.items,
      severity_summary: review.severitySummary,
      category_summary: review.categorySummary,
      status_summary: review.statusSummary,
      review
    })
    .select("*")
    .single();

  if (error || !data) {
    return { ok: false, mode: "supabase", message: `Rejection risk map save failed: ${error?.message ?? "No row returned"}` };
  }

  await appendAuditLog(input.project.id, "rejection risk map generated", `Journal Rejection Risk Map generated with score ${review.score}/100 and ${review.items.length} risk items.`, userId);
  revalidatePath(`/projects/${input.project.id}`);

  return {
    ok: true,
    mode: "supabase",
    data: mapRejectionRiskMap(data),
    message: `Journal Rejection Risk Map generated with score ${review.score}/100.`
  };
}

export async function runDraftingAgentAction(input: DraftingAgentActionInput): Promise<PersistenceActionResult<DraftAgentOutput>> {
  const output = await runDraftingAgent(input);
  const { supabase, userId, message } = await requireSupabaseUser();
  if (!supabase || !userId) {
    return { ok: true, mode: "mock", data: output, message: `Drafting Agent evaluated locally. ${message}` };
  }

  const { data, error } = await supabase
    .from("draft_agent_outputs")
    .insert(toDraftAgentOutputRow(output, userId))
    .select("*")
    .single();

  if (error || !data) {
    return { ok: false, mode: "supabase", message: `Drafting Agent output save failed: ${error?.message ?? "No row returned"}` };
  }

  await appendAuditLog(input.project.id, "draft generated", `Drafting Agent ${output.status === "Refused" ? "refused drafting" : "generated draft"} for ${output.section}.`, userId);
  revalidatePath(`/projects/${input.project.id}`);

  return {
    ok: true,
    mode: "supabase",
    data: mapDraftAgentOutput(data),
    message: output.status === "Refused" ? "Drafting Agent did not produce manuscript text. Review readiness details." : "Drafting Agent output saved as Needs Review."
  };
}

export async function saveDraftAgentOutputAction(output: DraftAgentOutput, auditAction: "draft accepted" | "draft edited" | "draft rejected"): Promise<PersistenceActionResult<DraftAgentOutput>> {
  const { supabase, userId, message } = await requireSupabaseUser();
  if (!supabase || !userId) {
    return { ok: true, mode: "mock", data: output, message: `Draft Agent output updated locally. ${message}` };
  }

  const { data, error } = await supabase
    .from("draft_agent_outputs")
    .upsert(toDraftAgentOutputRow(output, userId), { onConflict: "id" })
    .select("*")
    .single();

  if (error || !data) {
    return { ok: false, mode: "supabase", message: `Draft Agent output update failed: ${error?.message ?? "No row returned"}` };
  }

  await appendAuditLog(output.projectId, auditAction, `Drafting Agent output for ${output.section} marked ${output.status}.`, userId);
  revalidatePath(`/projects/${output.projectId}`);

  return {
    ok: true,
    mode: "supabase",
    data: mapDraftAgentOutput(data),
    message: `Draft Agent output ${output.status.toLowerCase()} and saved.`
  };
}

export async function generateEvidencePassportAction(input: EvidencePassportActionInput): Promise<PersistenceActionResult<EvidencePassport>> {
  const journalProfile = journalProfiles.find((item) => item.id === input.journalProfileId) ?? journalProfiles[2];
  const researchFieldProfile = getResearchFieldProfile(input.project.researchField);
  const passport = generateEvidencePassport({
    project: input.project,
    journalProfile,
    researchFieldProfile,
    aiDisclosure: input.aiDisclosure,
    sourceDocuments: input.sourceDocuments,
    documentChunks: input.documentChunks,
    evidenceItems: input.evidenceItems,
    contextPacket: input.contextPacket,
    evidenceProposals: input.evidenceProposals,
    complianceReview: input.complianceReview,
    integrityReview: input.integrityReview,
    claimRiskScores: input.claimRiskScores,
    auditEvents: input.auditEvents,
    exportAudience: input.exportAudience
  });

  const { supabase, userId, message } = await requireSupabaseUser();
  if (!supabase || !userId) {
    return { ok: true, mode: "mock", data: passport, message: `Evidence Passport generated locally. ${message}` };
  }

  const { data, error } = await supabase
    .from("evidence_passports")
    .insert({
      id: passport.id,
      user_id: userId,
      project_id: input.project.id,
      status: passport.status,
      export_audience: passport.exportAudience,
      scores: passport.scores,
      report: passport
    })
    .select("*")
    .single();

  if (error || !data) {
    return { ok: false, mode: "supabase", message: `Evidence Passport save failed: ${error?.message ?? "No row returned"}` };
  }

  await appendAuditLog(input.project.id, "evidence passport generated", `Evidence Passport generated for ${passport.exportAudience} with status ${passport.status}.`, userId);
  revalidatePath(`/projects/${input.project.id}`);

  return {
    ok: true,
    mode: "supabase",
    data: mapEvidencePassport(data),
    message: `Evidence Passport generated for ${passport.exportAudience}.`
  };
}

export async function appendAuditLogAction(projectId: string, event: Pick<AuditLogEvent, "action" | "details" | "actor">): Promise<PersistenceActionResult> {
  const { supabase, userId, message } = await requireSupabaseUser();
  if (!supabase || !userId) {
    return { ok: false, mode: "mock", message };
  }

  const result = await appendAuditLog(projectId, event.action, event.details, userId, event.actor);
  if (!result.ok) {
    return result;
  }

  revalidatePath(`/projects/${projectId}`);
  return { ok: true, mode: "supabase", message: "Audit event saved to Supabase." };
}

async function generateChunkEmbeddings(projectId: string, fallbackChunks: DocumentChunk[], sourceDocumentId?: string): Promise<PersistenceActionResult<EmbeddingBatchPayload>> {
  const { supabase, userId, message } = await requireSupabaseUser();
  if (!supabase || !userId) {
    const provider = new MockEmbeddingProvider();
    const updatedChunks = await Promise.all(fallbackChunks.map(async (chunk) => {
      const embedding = await provider.embed({ text: chunk.content });
      return {
        ...chunk,
        embeddingStatus: embedding.embedding ? "Embedded" as const : "Failed" as const,
        embeddingModel: embedding.model,
        embeddingDimensions: embedding.dimensions
      };
    }));
    const embeddedCount = updatedChunks.filter((chunk) => chunk.embeddingStatus === "Embedded").length;
    const failedCount = updatedChunks.filter((chunk) => chunk.embeddingStatus === "Failed").length;
    return {
      ok: embeddedCount > 0,
      mode: "mock",
      data: { chunks: updatedChunks, embeddedCount, failedCount, message: "Deterministic demo embeddings created locally." },
      message: `Demo mode: ${embeddedCount} chunks embedded locally with deterministic mock vectors. ${message}`
    };
  }

  let query = supabase
    .from("document_chunks")
    .select("*")
    .eq("project_id", projectId)
    .eq("user_id", userId);
  if (sourceDocumentId) {
    query = query.eq("source_document_id", sourceDocumentId);
  }

  const { data, error } = await query.order("chunk_index", { ascending: true });
  if (error || !data) {
    return { ok: false, mode: "supabase", message: `Chunk load failed before embedding: ${error?.message ?? "No rows returned"}` };
  }

  const chunks = data.map(mapDocumentChunk).filter((chunk) => chunk.embeddingStatus !== "Embedded");
  if (chunks.length === 0) {
    return {
      ok: true,
      mode: "supabase",
      data: { chunks: data.map(mapDocumentChunk), embeddedCount: 0, failedCount: 0, message: "All selected chunks were already embedded." },
      message: "All selected chunks were already embedded."
    };
  }

  const retrieval = new SupabaseRetrievalService(getDefaultEmbeddingProvider());
  const updatedChunks: DocumentChunk[] = [];
  let failedCount = 0;

  for (const chunk of chunks) {
    const result = await retrieval.createAndStoreChunkEmbedding(chunk);
    if (result.data) {
      updatedChunks.push(result.data);
    } else {
      failedCount += 1;
      updatedChunks.push({ ...chunk, embeddingStatus: "Failed" });
    }
  }

  const embeddedCount = updatedChunks.filter((chunk) => chunk.embeddingStatus === "Embedded").length;
  await supabase.from("rag_runs").insert({
    user_id: userId,
    project_id: projectId,
    source_document_id: sourceDocumentId ?? null,
    run_type: "embedding",
    status: failedCount > 0 && embeddedCount === 0 ? "Failed" : "Completed",
    input: { source_document_id: sourceDocumentId ?? null, selected_chunk_count: chunks.length },
    output: { embedded_count: embeddedCount, failed_count: failedCount },
    message: `${embeddedCount} chunks embedded; ${failedCount} failed.`
  });
  await appendAuditLog(projectId, "embedding generation", `${embeddedCount} chunks embedded; ${failedCount} failed.`, userId);
  revalidatePath(`/projects/${projectId}`);

  return {
    ok: embeddedCount > 0 || failedCount === 0,
    mode: "supabase",
    data: { chunks: updatedChunks, embeddedCount, failedCount, message: `${embeddedCount} chunks embedded; ${failedCount} failed.` },
    message: `${embeddedCount} chunks embedded; ${failedCount} failed.`
  };
}

async function runDemoRetrieval(query: string, method: "vector" | "keyword" | "hybrid", sources: SourceDocument[], chunks: DocumentChunk[]) {
  const provider = new MockEmbeddingProvider();
  const matches = chunks.map((chunk): RetrievalMatch => {
    const source = sources.find((item) => item.id === chunk.sourceDocumentId);
    return {
      chunk,
      source: {
        id: source?.id ?? chunk.sourceDocumentId,
        title: source?.title ?? "Unregistered source",
        authors: source?.authors ?? "",
        year: source?.year ?? "",
        doi: source?.doi ?? "",
        url: source?.url ?? "",
        venue: source?.venue ?? "",
        sourceType: source?.sourceType ?? "Manual",
        verificationStatus: source?.verificationStatus ?? "Needs Review",
        authorVerified: source?.authorVerified ?? false
      },
      score: 0,
      matchType: method === "keyword" ? "keyword" : "vector",
      evidenceExcerpt: chunk.content.slice(0, 600)
    };
  });

  if (method === "keyword") {
    return keywordFallbackSearch(query, matches, 8);
  }

  const queryEmbedding = (await provider.embed({ text: query })).embedding ?? [];
  const indexedMatches = await Promise.all(matches.map(async (match) => ({
    ...match,
    embedding: (await provider.embed({ text: match.chunk.content })).embedding ?? []
  })));
  const vectorMatches = deterministicVectorSearch(queryEmbedding, indexedMatches, 8);

  if (method === "vector") {
    return vectorMatches;
  }

  const keywordMatches = keywordFallbackSearch(query, matches, 8);
  const merged = new Map<string, RetrievalMatch>();
  vectorMatches.forEach((match) => merged.set(match.chunk.id, { ...match, score: match.score * 0.65, matchType: "hybrid" }));
  keywordMatches.forEach((match) => {
    const existing = merged.get(match.chunk.id);
    merged.set(match.chunk.id, { ...match, score: (existing?.score ?? 0) + match.score * 0.35, matchType: "hybrid" });
  });
  return Array.from(merged.values()).sort((left, right) => right.score - left.score).slice(0, 8);
}

function parseBoundedInteger(value: string, fallback: number, min: number, max: number) {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

function sanitizeFileName(fileName: string) {
  return fileName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 180);
}

function toDraftAgentOutputRow(output: DraftAgentOutput, userId: string) {
  return {
    ...(isUuid(output.id) ? { id: output.id } : {}),
    user_id: userId,
    project_id: output.projectId,
    section: output.section,
    status: output.status,
    label: output.label,
    draft_text: output.draftText,
    warnings: output.warnings,
    readiness_checklist: output.readinessChecklist,
    evidence_ids: output.evidenceIds,
    source_references: output.sourceReferences,
    provider_status: output.providerStatus,
    provider_message: output.providerMessage,
    output,
    updated_at: output.updatedAt
  };
}

async function appendAuditLog(projectId: string, action: string, details: string, userId: string, actor = "Author"): Promise<PersistenceActionResult> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, mode: "mock", message: "Supabase environment variables are not configured." };
  }

  const { error } = await supabase.from("audit_logs").insert({
    user_id: userId,
    project_id: projectId,
    action,
    actor,
    details,
    payload: {}
  });

  if (error) {
    return { ok: false, mode: "supabase", message: `Audit log save failed: ${error.message}` };
  }

  return { ok: true, mode: "supabase", message: "Audit event saved." };
}

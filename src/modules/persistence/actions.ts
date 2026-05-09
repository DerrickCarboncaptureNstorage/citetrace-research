"use server";

import { revalidatePath } from "next/cache";
import type { AuditLogEvent, DocumentChunk, EvidenceItem, ManuscriptProject, ManuscriptSection, PersistenceMode, SourceDocument } from "@/modules/core/types";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { journalProfiles } from "@/modules/journals/profiles";
import type { NewProjectInput } from "@/modules/projects/schemas";
import { initialManuscriptSections } from "@/modules/projects/mock-data";
import { MvpChunkingService, MvpMetadataExtractionService, MvpTextExtractionService, inferSourceType } from "@/modules/rag/ingestion";
import { mapDocumentChunk, mapProject, mapSourceDocument } from "./mappers";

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
      message: "Please sign in to save CiteTrace projects and evidence to Supabase."
    };
  }

  return { supabase, userId: data.user.id, message: "" };
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export async function createProjectAction(input: NewProjectInput): Promise<PersistenceActionResult<ManuscriptProject>> {
  const { supabase, userId, message } = await requireSupabaseUser();
  const profile = journalProfiles.find((item) => item.name === input.targetJournal) ?? journalProfiles[2];

  if (!supabase || !userId) {
    return { ok: false, mode: "mock", message };
  }

  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("manuscript_projects")
    .insert({
      user_id: userId,
      title: input.title,
      research_field: input.researchField,
      article_type: input.articleType,
      abstract_or_idea: input.objective,
      target_journal: input.targetJournal,
      journal_profile_key: profile.id,
      keywords: input.keywords.split(",").map((keyword) => keyword.trim()).filter(Boolean),
      status: "Planning",
      metadata: {
        author_notes: input.authorNotes ?? "",
        uploaded_source_availability: input.uploadedSourceAvailability,
        data_availability: input.dataAvailability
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
    details: "Project created from CiteTrace MVP form.",
    payload: { source: "new_project_form" }
  });

  revalidatePath("/dashboard");
  return { ok: true, mode: "supabase", data: project, message: "Project saved to Supabase." };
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

export async function ingestSourceFileAction(projectId: string, formData: FormData): Promise<PersistenceActionResult<IngestedSourcePayload>> {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, mode: "mock", message: "Choose a PDF, TXT, CSV, or Markdown/notes file before starting ingestion." };
  }

  const maxFileSize = 10 * 1024 * 1024;
  if (file.size > maxFileSize) {
    return { ok: false, mode: "mock", message: "Upload is limited to 10 MB in the MVP ingestion pipeline." };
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
        embedding_status: "Not embedded",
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

function parseBoundedInteger(value: string, fallback: number, min: number, max: number) {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

function sanitizeFileName(fileName: string) {
  return fileName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 180);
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

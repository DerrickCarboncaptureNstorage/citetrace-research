"use server";

import { revalidatePath } from "next/cache";
import type { AuditLogEvent, EvidenceItem, ManuscriptProject, ManuscriptSection, PersistenceMode, SourceDocument } from "@/modules/core/types";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { journalProfiles } from "@/modules/journals/profiles";
import type { NewProjectInput } from "@/modules/projects/schemas";
import { initialManuscriptSections } from "@/modules/projects/mock-data";
import { mapProject } from "./mappers";

type PersistenceActionResult<T = unknown> = {
  ok: boolean;
  mode: PersistenceMode;
  data?: T;
  message: string;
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

  const { error: deleteError } = await supabase.from("source_documents").delete().eq("project_id", projectId).eq("user_id", userId);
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
    metadata: {}
  }));

  if (rows.length > 0) {
    const { error } = await supabase.from("source_documents").insert(rows);
    if (error) {
      return { ok: false, mode: "supabase", message: `Source library save failed: ${error.message}` };
    }
  }

  await appendAuditLog(projectId, "source library saved", "Source metadata records saved to Supabase.", userId);
  revalidatePath(`/projects/${projectId}`);
  return { ok: true, mode: "supabase", message: "Source library saved to Supabase." };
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

import type { AuditLogEvent, EvidenceItem, ManuscriptProject, ManuscriptSection, PersistenceResult, SourceDocument } from "@/modules/core/types";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { initialEvidenceItems, initialManuscriptSections, mockAuditEvents, mockProjects, mockSourceDocuments } from "@/modules/projects/mock-data";
import { mapAuditEvent, mapEvidenceItem, mapProject, mapSection, mapSourceDocument } from "./mappers";

const fallbackNotice = "Supabase is not configured or is unavailable. Showing safe demo data; changes remain local to this MVP session.";

function fallback<T>(data: T, notice = fallbackNotice): PersistenceResult<T> {
  return { data, mode: "mock", notice };
}

async function getSupabaseReadClient() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { supabase: null, notice: fallbackNotice };
  }

  const { data } = await supabase.auth.getUser();
  if (!data.user) {
    return {
      supabase: null,
      notice: "Supabase is configured, but no authenticated user is available yet. Showing safe demo data until auth is enabled."
    };
  }

  return { supabase, notice: "" };
}

export async function listProjects(): Promise<PersistenceResult<ManuscriptProject[]>> {
  const { supabase, notice } = await getSupabaseReadClient();
  if (!supabase) {
    return fallback(mockProjects, notice);
  }

  const { data, error } = await supabase
    .from("manuscript_projects")
    .select("*")
    .eq("user_id", (await supabase.auth.getUser()).data.user?.id ?? "")
    .order("updated_at", { ascending: false });

  if (error || !data) {
    return fallback(mockProjects, error?.message ? `Supabase project load failed: ${error.message}. Showing safe demo data.` : fallbackNotice);
  }

  return { data: data.map(mapProject), mode: "supabase" };
}

export async function getProject(projectId: string): Promise<PersistenceResult<ManuscriptProject | null>> {
  const { supabase, notice } = await getSupabaseReadClient();
  if (!supabase) {
    return fallback(mockProjects.find((project) => project.id === projectId) ?? null, notice);
  }

  const { data, error } = await supabase
    .from("manuscript_projects")
    .select("*")
    .eq("id", projectId)
    .eq("user_id", (await supabase.auth.getUser()).data.user?.id ?? "")
    .maybeSingle();

  if (error) {
    return fallback(mockProjects.find((project) => project.id === projectId) ?? null, `Supabase project load failed: ${error.message}. Showing safe demo data when available.`);
  }

  return { data: data ? mapProject(data) : null, mode: "supabase" };
}

export async function getProjectWorkspace(projectId: string): Promise<PersistenceResult<{
  evidenceItems: EvidenceItem[];
  sections: ManuscriptSection[];
  auditEvents: AuditLogEvent[];
  sourceDocuments: SourceDocument[];
}>> {
  const { supabase, notice } = await getSupabaseReadClient();
  if (!supabase) {
    return fallback({
      evidenceItems: initialEvidenceItems,
      sections: initialManuscriptSections,
      auditEvents: mockAuditEvents,
      sourceDocuments: mockSourceDocuments
    }, notice);
  }

  const [evidence, sections, audit, sources] = await Promise.all([
    supabase.from("evidence_items").select("*").eq("project_id", projectId).order("created_at", { ascending: true }),
    supabase.from("manuscript_sections").select("*").eq("project_id", projectId).order("created_at", { ascending: true }),
    supabase.from("audit_logs").select("*").eq("project_id", projectId).order("created_at", { ascending: false }),
    supabase.from("source_documents").select("*").eq("project_id", projectId).order("created_at", { ascending: false })
  ]);

  if (evidence.error || sections.error || audit.error || sources.error) {
    const message = evidence.error?.message ?? sections.error?.message ?? audit.error?.message ?? sources.error?.message ?? "Unknown Supabase workspace load error";
    return fallback({
      evidenceItems: initialEvidenceItems,
      sections: initialManuscriptSections,
      auditEvents: mockAuditEvents,
      sourceDocuments: mockSourceDocuments
    }, `Supabase workspace load failed: ${message}. Showing safe demo data.`);
  }

  return {
    data: {
      evidenceItems: evidence.data?.map(mapEvidenceItem) ?? [],
      sections: sections.data && sections.data.length > 0 ? sections.data.map(mapSection) : initialManuscriptSections,
      auditEvents: audit.data?.map(mapAuditEvent) ?? [],
      sourceDocuments: sources.data?.map(mapSourceDocument) ?? []
    },
    mode: "supabase"
  };
}

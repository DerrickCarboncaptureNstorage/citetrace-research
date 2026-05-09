import type { AiUseDisclosureRecord, AuditLogEvent, ClaimRiskScore, ContradictionReviewResult, DataValidationResult, DocumentChunk, DraftAgentOutput, EvidenceItem, EvidencePassport, IntegrityReviewResult, JournalComplianceReview, ManuscriptProject, ManuscriptSection, PersistenceResult, RagPipelineStatus, RejectionRiskMapResult, ReproducibilityReviewResult, ReviewerRiskSimulationResult, SourceDocument } from "@/modules/core/types";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { initialEvidenceItems, initialManuscriptSections, mockAuditEvents, mockProjects, mockSourceDocuments } from "@/modules/projects/mock-data";
import { mapAiDisclosure, mapAuditEvent, mapClaimRiskScore, mapContradictionReview, mapDataValidationResult, mapDocumentChunk, mapDraftAgentOutput, mapEvidenceItem, mapEvidencePassport, mapIntegrityReview, mapJournalComplianceIssue, mapJournalComplianceReview, mapProject, mapRagRun, mapRejectionRiskMap, mapReproducibilityReview, mapReviewerRiskSimulation, mapSection, mapSourceDocument } from "./mappers";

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
  documentChunks: DocumentChunk[];
  complianceReview?: JournalComplianceReview;
  aiDisclosure?: AiUseDisclosureRecord;
  integrityReview?: IntegrityReviewResult;
  reviewerRiskSimulation?: ReviewerRiskSimulationResult;
  evidencePassport?: EvidencePassport;
  claimRiskScores: ClaimRiskScore[];
  reproducibilityReview?: ReproducibilityReviewResult;
  dataValidationResult?: DataValidationResult;
  contradictionReview?: ContradictionReviewResult;
  rejectionRiskMap?: RejectionRiskMapResult;
  draftAgentOutputs: DraftAgentOutput[];
  ragPipelineStatus: RagPipelineStatus;
}>> {
  const { supabase, notice } = await getSupabaseReadClient();
  if (!supabase) {
    return fallback({
      evidenceItems: initialEvidenceItems,
      sections: initialManuscriptSections,
      auditEvents: mockAuditEvents,
      sourceDocuments: mockSourceDocuments,
      documentChunks: [],
      complianceReview: undefined,
      aiDisclosure: undefined,
      integrityReview: undefined,
      reviewerRiskSimulation: undefined,
      evidencePassport: undefined,
      claimRiskScores: [],
      reproducibilityReview: undefined,
      dataValidationResult: undefined,
      contradictionReview: undefined,
      rejectionRiskMap: undefined,
      draftAgentOutputs: [],
      ragPipelineStatus: emptyRagPipelineStatus()
    }, notice);
  }

  const [evidence, sections, audit, sources, chunks, latestRun, complianceReviews, aiDisclosures, integrityReviews, reviewerRiskSimulations, evidencePassports, claimRiskScores, reproducibilityReviews, dataValidationReviews, contradictionReviews, rejectionRiskMaps, draftAgentOutputs] = await Promise.all([
    supabase.from("evidence_items").select("*").eq("project_id", projectId).order("created_at", { ascending: true }),
    supabase.from("manuscript_sections").select("*").eq("project_id", projectId).order("created_at", { ascending: true }),
    supabase.from("audit_logs").select("*").eq("project_id", projectId).order("created_at", { ascending: false }),
    supabase.from("source_documents").select("*").eq("project_id", projectId).order("created_at", { ascending: false }),
    supabase.from("document_chunks").select("*").eq("project_id", projectId).order("chunk_index", { ascending: true }),
    supabase.from("rag_runs").select("*").eq("project_id", projectId).order("created_at", { ascending: false }).limit(1),
    supabase.from("journal_compliance_reviews").select("*").eq("project_id", projectId).order("created_at", { ascending: false }).limit(1),
    supabase.from("ai_use_disclosures").select("*").eq("project_id", projectId).order("updated_at", { ascending: false }).limit(1),
    supabase.from("integrity_reviews").select("*").eq("project_id", projectId).order("created_at", { ascending: false }).limit(1),
    supabase.from("reviewer_risk_simulations").select("*").eq("project_id", projectId).order("created_at", { ascending: false }).limit(1),
    supabase.from("evidence_passports").select("*").eq("project_id", projectId).order("created_at", { ascending: false }).limit(1),
    supabase.from("claim_risk_scores").select("*").eq("project_id", projectId).order("risk_score", { ascending: false }),
    supabase.from("methods_reproducibility_reviews").select("*").eq("project_id", projectId).order("created_at", { ascending: false }).limit(1),
    supabase.from("data_validation_reviews").select("*").eq("project_id", projectId).order("created_at", { ascending: false }).limit(1),
    supabase.from("contradiction_reviews").select("*").eq("project_id", projectId).order("created_at", { ascending: false }).limit(1),
    supabase.from("rejection_risk_maps").select("*").eq("project_id", projectId).order("created_at", { ascending: false }).limit(1),
    supabase.from("draft_agent_outputs").select("*").eq("project_id", projectId).order("created_at", { ascending: false }).limit(10)
  ]);

  if (evidence.error || sections.error || audit.error || sources.error || chunks.error || latestRun.error || complianceReviews.error || aiDisclosures.error || integrityReviews.error || reviewerRiskSimulations.error || evidencePassports.error || claimRiskScores.error || reproducibilityReviews.error || dataValidationReviews.error || contradictionReviews.error || rejectionRiskMaps.error || draftAgentOutputs.error) {
    const message = evidence.error?.message ?? sections.error?.message ?? audit.error?.message ?? sources.error?.message ?? chunks.error?.message ?? latestRun.error?.message ?? complianceReviews.error?.message ?? aiDisclosures.error?.message ?? integrityReviews.error?.message ?? reviewerRiskSimulations.error?.message ?? evidencePassports.error?.message ?? claimRiskScores.error?.message ?? reproducibilityReviews.error?.message ?? dataValidationReviews.error?.message ?? contradictionReviews.error?.message ?? rejectionRiskMaps.error?.message ?? draftAgentOutputs.error?.message ?? "Unknown Supabase workspace load error";
    return fallback({
      evidenceItems: initialEvidenceItems,
      sections: initialManuscriptSections,
      auditEvents: mockAuditEvents,
      sourceDocuments: mockSourceDocuments,
      documentChunks: [],
      complianceReview: undefined,
      aiDisclosure: undefined,
      integrityReview: undefined,
      reviewerRiskSimulation: undefined,
      evidencePassport: undefined,
      claimRiskScores: [],
      reproducibilityReview: undefined,
      dataValidationResult: undefined,
      contradictionReview: undefined,
      rejectionRiskMap: undefined,
      draftAgentOutputs: [],
      ragPipelineStatus: emptyRagPipelineStatus()
    }, `Supabase workspace load failed: ${message}. Showing safe demo data.`);
  }

  const chunkRows = chunks.data ?? [];
  const sourceRows = sources.data ?? [];
  const latestRagRun = latestRun.data?.[0] ? mapRagRun(latestRun.data[0]) : undefined;
  const chunkCount = chunkRows.length;
  const sourceCount = sourceRows.length;
  const anyExtracted = sourceRows.some((source) => source.ingestion_status === "Extracted" || source.ingestion_status === "Chunked");
  const anyChunked = sourceRows.some((source) => source.ingestion_status === "Chunked") || chunkCount > 0;
  const anyFailed = sourceRows.some((source) => source.ingestion_status === "Failed");
  const latestComplianceReviewRow = complianceReviews.data?.[0];
  let complianceReview: JournalComplianceReview | undefined;

  if (latestComplianceReviewRow) {
    const { data: issueRows } = await supabase
      .from("journal_compliance_issues")
      .select("*")
      .eq("review_id", latestComplianceReviewRow.id)
      .order("created_at", { ascending: true });
    const issues = issueRows?.map(mapJournalComplianceIssue) ?? [];
    complianceReview = mapJournalComplianceReview(latestComplianceReviewRow, issues);
  }

  return {
    data: {
      evidenceItems: evidence.data?.map(mapEvidenceItem) ?? [],
      sections: sections.data && sections.data.length > 0 ? sections.data.map(mapSection) : initialManuscriptSections,
      auditEvents: audit.data?.map(mapAuditEvent) ?? [],
      sourceDocuments: sourceRows.map(mapSourceDocument),
      documentChunks: chunkRows.map(mapDocumentChunk),
      complianceReview,
      aiDisclosure: aiDisclosures.data?.[0] ? mapAiDisclosure(aiDisclosures.data[0]) : undefined,
      integrityReview: integrityReviews.data?.[0] ? mapIntegrityReview(integrityReviews.data[0]) : undefined,
      reviewerRiskSimulation: reviewerRiskSimulations.data?.[0] ? mapReviewerRiskSimulation(reviewerRiskSimulations.data[0]) : undefined,
      evidencePassport: evidencePassports.data?.[0] ? mapEvidencePassport(evidencePassports.data[0]) : undefined,
      claimRiskScores: claimRiskScores.data?.map(mapClaimRiskScore) ?? [],
      reproducibilityReview: reproducibilityReviews.data?.[0] ? mapReproducibilityReview(reproducibilityReviews.data[0]) : undefined,
      dataValidationResult: dataValidationReviews.data?.[0] ? mapDataValidationResult(dataValidationReviews.data[0]) : undefined,
      contradictionReview: contradictionReviews.data?.[0] ? mapContradictionReview(contradictionReviews.data[0]) : undefined,
      rejectionRiskMap: rejectionRiskMaps.data?.[0] ? mapRejectionRiskMap(rejectionRiskMaps.data[0]) : undefined,
      draftAgentOutputs: draftAgentOutputs.data?.map(mapDraftAgentOutput) ?? [],
      ragPipelineStatus: {
        sourceCount,
        chunkCount,
        embeddedChunkCount: chunkRows.filter((chunk) => chunk.embedding_status === "Embedded").length,
        unembeddedChunkCount: chunkRows.filter((chunk) => chunk.embedding_status !== "Embedded" && chunk.embedding_status !== "Failed").length,
        failedEmbeddingCount: chunkRows.filter((chunk) => chunk.embedding_status === "Failed").length,
        latestRun: latestRagRun,
        ingestionStatus: latestRagRun?.runType === "ingestion" ? latestRagRun.status : anyFailed ? "Failed" : anyExtracted ? "Completed" : sourceCount > 0 ? "Queued" : "Not configured",
        chunkingStatus: anyFailed && !anyChunked ? "Failed" : anyChunked ? "Completed" : sourceCount > 0 ? "Queued" : "Not configured",
        embeddingStatus: chunkRows.some((chunk) => chunk.embedding_status === "Embedded")
          ? "Completed"
          : chunkRows.some((chunk) => chunk.embedding_status === "Failed")
            ? "Failed"
            : chunkRows.length > 0
              ? "Queued"
              : "Not configured",
        retrievalStatus: latestRagRun?.runType === "retrieval" || latestRagRun?.runType === "context_packet" ? latestRagRun.status : "Not configured"
      }
    },
    mode: "supabase"
  };
}

function emptyRagPipelineStatus(): RagPipelineStatus {
  return {
    sourceCount: 0,
    chunkCount: 0,
    embeddedChunkCount: 0,
    unembeddedChunkCount: 0,
    failedEmbeddingCount: 0,
    ingestionStatus: "Not configured",
    chunkingStatus: "Not configured",
    embeddingStatus: "Not configured",
    retrievalStatus: "Not configured"
  };
}

"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  AlertTriangle,
  Bot,
  ChevronDown,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Database,
  Eye,
  FileArchive,
  FileCheck2,
  FileDown,
  FileText,
  FileUp,
  Gauge,
  History,
  LayoutDashboard,
  ListChecks,
  Network,
  Plus,
  Printer,
  Search,
  ShieldCheck,
  Sparkles,
  TableProperties,
  Upload
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricCard, ScoreCard } from "@/components/ui/enterprise";
import { Notice } from "@/components/ui/notice";
import { cn, formatDate } from "@/lib/utils";
import { calculateManuscriptRiskScore, type ManuscriptRiskScore } from "@/modules/assurance/manuscript-risk";
import { buildClaimAuditIssues, type ClaimAuditIssue } from "@/modules/assurance/claim-audit";
import { getResearchCategoryProfile } from "@/modules/categories/profiles";
import type { AiDisclosureAnswers, AiDisclosureStatus, AiUseDisclosureRecord, AuditLogEvent, ChecklistItem, ClaimRiskLevel, ClaimRiskScore, ComplianceStatus, ContradictionReviewResult, ContradictionStatus, DataValidationResult, DataValidationStatus, DetectedManuscriptSection, DocumentChunk, DraftAgentOutput, DraftReadinessStatus, DraftSection, EvidenceItem, EvidencePassport, EvidencePassportAudience, EvidenceProposal, IntegrityCategory, IntegrityReviewResult, IssueSeverity, JournalComplianceReview, JournalMetadataRecord, ManuscriptIntakeResult, ManuscriptProject, RagPipelineStatus, RejectionRiskCategory, RejectionRiskMapResult, RejectionRiskStatus, ReproducibilityCategory, ReproducibilityReviewResult, ResearchIntegrityExportPack, ReviewerRiskCategory, ReviewerRiskSimulationResult, RetrievalMatch, SourceGroundedContextPacket, ManuscriptSection, PersistenceMode, ReviewStatus, SourceDocument, SourceIngestionStatus, SourceType, SourceVerificationStatus } from "@/modules/core/types";
import { runEvidenceAgent, proposalToEvidenceItem, validateEvidenceProposal } from "@/modules/agents/evidence-agent";
import { runIntegrityAgentReview } from "@/modules/integrity/integrity-checker";
import { defaultAiDisclosureAnswers, deriveAiDisclosureStatus, generateAiUseDisclosureStatement, getAiUseLabels } from "@/modules/disclosure/ai-disclosure";
import { generateResearchIntegrityExportPack } from "@/modules/export-pack/export-pack";
import { summarizeClaimRisks } from "@/modules/claim-risk/claim-risk";
import { draftSections, evaluateDraftReadiness } from "@/modules/drafting/drafting-agent";
import { getResearchFieldProfile } from "@/modules/fields/profiles";
import { buildJournalChecklist } from "@/modules/journals/checklist";
import { journalProfiles } from "@/modules/journals/profiles";
import { getJournalRecord, journalDatabaseRecords, journalRecordToProfile, publisherRecords, searchJournalRecords } from "@/modules/journals/database";
import type { JournalProfile } from "@/modules/core/types";
import { appendAuditLogAction, extractManuscriptIntakeAction, generateEmbeddingsForProjectAction, generateEmbeddingsForSourceAction, generateEvidencePassportAction, ingestSourceFileAction, runClaimRiskScoringAction, runContradictionReviewAction, runDataValidationAction, runDraftingAgentAction, runIntegrityReviewAction, runJournalComplianceReviewAction, runRejectionRiskMapAction, runReproducibilityReviewAction, runRetrievalQueryAction, runReviewerRiskSimulationAction, saveAiDisclosureAction, saveDraftAgentOutputAction, saveEvidenceItemsAction, saveManuscriptSectionsAction, saveProjectJournalSelectionAction, saveSourceDocumentsAction, updateComplianceIssueStatusAction } from "@/modules/persistence/actions";

const workspaceNavGroups = [
  { label: "Project", tabs: ["Overview", "Manuscript Intake", "Manuscript Sections", "Drafting Agent", "Audit Log"] },
  { label: "Sources & Retrieval", tabs: ["Source Library", "RAG Pipeline", "Evidence Agent"] },
  { label: "Evidence & Claims", tabs: ["Evidence Matrix", "Claim Audit", "Data Validator", "Contradictions"] },
  { label: "Compliance & Review", tabs: ["AI Disclosure", "Journal Finder", "Journal Compliance", "Journal Checklist", "Reproducibility", "Integrity Review", "Reviewer Risk", "Rejection Risk"] },
  { label: "Export & Assurance", tabs: ["Evidence Passport", "Export Pack", "Seal Report"] }
] as const;
type Tab = (typeof workspaceNavGroups)[number]["tabs"][number];

const tabIcons: Record<Tab, React.ComponentType<{ className?: string }>> = {
  Overview: LayoutDashboard,
  "Source Library": Upload,
  "RAG Pipeline": Network,
  "Evidence Agent": Bot,
  "Drafting Agent": Bot,
  "Manuscript Intake": FileUp,
  "AI Disclosure": Sparkles,
  "Journal Finder": Search,
  "Journal Compliance": ClipboardCheck,
  "Journal Checklist": ListChecks,
  "Evidence Matrix": TableProperties,
  "Claim Audit": FileCheck2,
  "Data Validator": Database,
  Contradictions: AlertTriangle,
  "Manuscript Sections": FileText,
  Reproducibility: ClipboardCheck,
  "Integrity Review": ShieldCheck,
  "Reviewer Risk": AlertTriangle,
  "Rejection Risk": AlertTriangle,
  "Evidence Passport": FileArchive,
  "Export Pack": FileDown,
  "Seal Report": FileArchive,
  "Audit Log": History
};

const tabDescriptions: Record<Tab, string> = {
  Overview: "Project details, journal profile, and MVP readiness signals.",
  "Source Library": "Source metadata, upload registration, ingestion status, and chunk review.",
  "RAG Pipeline": "Chunk, embedding, retrieval, and context packet foundation.",
  "Evidence Agent": "Draft evidence proposals from retrieved context for author review.",
  "Drafting Agent": "Evidence-grounded draft readiness and author-reviewed outputs.",
  "Manuscript Intake": "Upload or paste an existing manuscript, then review deterministic section extraction before saving.",
  "AI Disclosure": "Structured AI-use questionnaire and draft disclosure status.",
  "Journal Finder": "Publisher and journal metadata search with source URLs, verification status, and author confirmation requirements.",
  "Journal Compliance": "Deterministic review against selected journal profile requirements.",
  "Journal Checklist": "Checklist view of profile-driven journal preparation items.",
  "Evidence Matrix": "Manual claim-to-source evidence table and claim risk scoring.",
  "Claim Audit": "Manuscript claim-checking workflow for unsupported, weak, and incomplete claim evidence.",
  "Data Validator": "Deterministic data-to-claim support and traceability checks.",
  Contradictions: "Contradiction-risk and balance guidance from available evidence.",
  "Manuscript Sections": "Section editor, author review status, and unsupported claim counts.",
  Reproducibility: "Methods, data, software, and field-profile reproducibility checks.",
  "Integrity Review": "Research integrity score, categories, and recommended fixes.",
  "Reviewer Risk": "Deterministic reviewer-readiness observations and action list.",
  "Rejection Risk": "Pre-submission desk and reviewer rejection risk guidance.",
  "Evidence Passport": "Claim-to-source audit report for project assurance.",
  "Export Pack": "Print-ready research integrity support document.",
  "Seal Report": "Export-ready manuscript readiness report foundation.",
  "Audit Log": "Chronological record of project, evidence, review, and export actions."
};

const inputClass = "w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-mineral focus:ring-2 focus:ring-cyan-100";
export const manuscriptUploadLimitBytes = 15 * 1024 * 1024;
export const manuscriptUploadLimitLabel = "15 MB";
export const manuscriptUploadRequestFailureMessage = "The upload request failed. Check file size, local server status, and storage policies.";

export function WorkspaceClient({
  project,
  profile,
  initialEvidenceItems,
  initialSections,
  initialAuditEvents,
  initialSourceDocuments,
  initialDocumentChunks,
  initialComplianceReview,
  initialAiDisclosure,
  initialIntegrityReview,
  initialReviewerRiskSimulation,
  initialEvidencePassport,
  initialClaimRiskScores,
  initialReproducibilityReview,
  initialDataValidationResult,
  initialContradictionReview,
  initialRejectionRiskMap,
  initialDraftAgentOutputs,
  initialRagPipelineStatus,
  persistenceMode,
  persistenceNotice
}: {
  project: ManuscriptProject;
  profile: JournalProfile;
  initialEvidenceItems: EvidenceItem[];
  initialSections: ManuscriptSection[];
  initialAuditEvents: AuditLogEvent[];
  initialSourceDocuments: SourceDocument[];
  initialDocumentChunks: DocumentChunk[];
  initialComplianceReview?: JournalComplianceReview;
  initialAiDisclosure?: AiUseDisclosureRecord;
  initialIntegrityReview?: IntegrityReviewResult;
  initialReviewerRiskSimulation?: ReviewerRiskSimulationResult;
  initialEvidencePassport?: EvidencePassport;
  initialClaimRiskScores: ClaimRiskScore[];
  initialReproducibilityReview?: ReproducibilityReviewResult;
  initialDataValidationResult?: DataValidationResult;
  initialContradictionReview?: ContradictionReviewResult;
  initialRejectionRiskMap?: RejectionRiskMapResult;
  initialDraftAgentOutputs: DraftAgentOutput[];
  initialRagPipelineStatus: RagPipelineStatus;
  persistenceMode: PersistenceMode;
  persistenceNotice?: string;
}) {
  const [activeTab, setActiveTab] = useState<Tab>("Overview");
  const [evidenceItems, setEvidenceItems] = useState<EvidenceItem[]>(initialEvidenceItems);
  const [sections, setSections] = useState<ManuscriptSection[]>(initialSections);
  const [auditEvents, setAuditEvents] = useState<AuditLogEvent[]>(initialAuditEvents);
  const [sourceDocuments, setSourceDocuments] = useState<SourceDocument[]>(initialSourceDocuments);
  const [documentChunks, setDocumentChunks] = useState<DocumentChunk[]>(initialDocumentChunks);
  const [retrievalMatches, setRetrievalMatches] = useState<RetrievalMatch[]>([]);
  const [contextPacket, setContextPacket] = useState<SourceGroundedContextPacket | null>(null);
  const [evidenceProposals, setEvidenceProposals] = useState<EvidenceProposal[]>([]);
  const [rejectedProposalReasons, setRejectedProposalReasons] = useState<Array<{ matchId: string; reason: string }>>([]);
  const [complianceProfileId, setComplianceProfileId] = useState(profile.id);
  const [selectedJournalRecord, setSelectedJournalRecord] = useState<JournalMetadataRecord | undefined>(() => getJournalRecord(project.selectedJournalId) ?? getJournalRecord(profile.id.replace(/^journal-db-/, "")));
  const [complianceReview, setComplianceReview] = useState<JournalComplianceReview | undefined>(initialComplianceReview);
  const [aiDisclosure, setAiDisclosure] = useState<AiUseDisclosureRecord | undefined>(initialAiDisclosure);
  const [evidencePassport, setEvidencePassport] = useState<EvidencePassport | undefined>(initialEvidencePassport);
  const [claimRiskScores, setClaimRiskScores] = useState<ClaimRiskScore[]>(initialClaimRiskScores);
  const [reproducibilityReview, setReproducibilityReview] = useState<ReproducibilityReviewResult | undefined>(initialReproducibilityReview);
  const [dataValidationResult, setDataValidationResult] = useState<DataValidationResult | undefined>(initialDataValidationResult);
  const [contradictionReview, setContradictionReview] = useState<ContradictionReviewResult | undefined>(initialContradictionReview);
  const [reviewerRiskSimulation, setReviewerRiskSimulation] = useState<ReviewerRiskSimulationResult | undefined>(initialReviewerRiskSimulation);
  const [rejectionRiskMap, setRejectionRiskMap] = useState<RejectionRiskMapResult | undefined>(initialRejectionRiskMap);
  const [draftAgentOutputs, setDraftAgentOutputs] = useState<DraftAgentOutput[]>(initialDraftAgentOutputs);
  const [exportPack, setExportPack] = useState<ResearchIntegrityExportPack | undefined>();
  const [integrityReview, setIntegrityReview] = useState<IntegrityReviewResult>(() => initialIntegrityReview ?? runIntegrityAgentReview({
    projectId: project.id,
    evidenceItems: initialEvidenceItems,
    sections: initialSections,
    checklistItems: buildJournalChecklist(profile, initialSections),
    sourceDocuments: initialSourceDocuments,
    documentChunks: initialDocumentChunks,
    complianceReview: initialComplianceReview,
    auditEvents: initialAuditEvents
  }));
  const [statusMessage, setStatusMessage] = useState<string | null>(persistenceNotice ?? null);
  const [isPending, startTransition] = useTransition();

  const currentJournalProfile = useMemo(() => selectedJournalRecord ? journalRecordToProfile(selectedJournalRecord) : journalProfiles.find((item) => item.id === complianceProfileId) ?? profile, [complianceProfileId, profile, selectedJournalRecord]);
  const checklistItems = useMemo(() => buildJournalChecklist(currentJournalProfile, sections), [currentJournalProfile, sections]);
  const researchCategoryProfile = useMemo(() => getResearchCategoryProfile(project.researchCategory ?? project.researchField), [project.researchCategory, project.researchField]);
  const manuscriptRiskScore = useMemo(() => calculateManuscriptRiskScore({ evidenceItems, sections, checklistItems }), [evidenceItems, sections, checklistItems]);
  const claimAuditIssues = useMemo(() => buildClaimAuditIssues(evidenceItems), [evidenceItems]);
  const ragPipelineStatus = useMemo(() => deriveRagPipelineStatus(initialRagPipelineStatus, sourceDocuments, documentChunks), [initialRagPipelineStatus, sourceDocuments, documentChunks]);

  const addAudit = (action: string, details: string, persist = true) => {
    const event = { id: crypto.randomUUID(), action, actor: "Author", details, createdAt: new Date().toISOString(), projectId: project.id };
    setAuditEvents((events) => [
      event,
      ...events
    ]);
    if (persist && persistenceMode === "supabase") {
      startTransition(async () => {
        const result = await appendAuditLogAction(project.id, event);
        if (!result.ok) {
          setStatusMessage(result.message);
        }
      });
    }
  };

  const saveEvidence = () => {
    startTransition(async () => {
      const result = await saveEvidenceItemsAction(project.id, evidenceItems);
      setStatusMessage(result.message);
      if (result.ok) {
        addAudit("evidence items saved", "Evidence matrix saved.", false);
      }
    });
  };

  const saveSections = () => {
    startTransition(async () => {
      const result = await saveManuscriptSectionsAction(project.id, sections);
      setStatusMessage(result.message);
      if (result.ok) {
        addAudit("manuscript sections saved", "Manuscript sections saved.", false);
      }
    });
  };

  const saveSectionsSnapshot = (nextSections: ManuscriptSection[], acceptedCount: number) => {
    setSections(nextSections);
    if (persistenceMode !== "supabase") {
      setStatusMessage(`Demo mode: ${acceptedCount} extracted section(s) saved locally for author review.`);
      addAudit("extracted sections saved locally", `${acceptedCount} extracted manuscript section(s) saved locally as Needs Review.`);
      return;
    }
    startTransition(async () => {
      const result = await saveManuscriptSectionsAction(project.id, nextSections);
      setStatusMessage(result.message);
      if (result.ok) {
        addAudit("extracted sections saved", `${acceptedCount} extracted manuscript section(s) saved to Supabase as Needs Review.`, false);
      }
    });
  };

  const saveSources = () => {
    startTransition(async () => {
      const result = await saveSourceDocumentsAction(project.id, sourceDocuments);
      setStatusMessage(result.message);
      if (result.ok) {
        addAudit("source library saved", "Source metadata records saved.", false);
      }
    });
  };

  const mergeUpdatedChunks = (updatedChunks: DocumentChunk[]) => {
    const updated = new Map(updatedChunks.map((chunk) => [chunk.id, chunk]));
    const merged = documentChunks.map((chunk) => updated.get(chunk.id) ?? chunk);
    const newChunks = updatedChunks.filter((chunk) => !documentChunks.some((existing) => existing.id === chunk.id));
    setDocumentChunks([...newChunks, ...merged]);
  };

  const embedSource = (sourceDocumentId: string) => {
    startTransition(async () => {
      const result = await generateEmbeddingsForSourceAction(project.id, sourceDocumentId, documentChunks);
      setStatusMessage(result.message);
      if (result.data) {
        mergeUpdatedChunks(result.data.chunks);
        addAudit("embedding generation", result.data.message, false);
      }
    });
  };

  const embedProject = () => {
    startTransition(async () => {
      const result = await generateEmbeddingsForProjectAction(project.id, documentChunks);
      setStatusMessage(result.message);
      if (result.data) {
        mergeUpdatedChunks(result.data.chunks);
        addAudit("project embedding generation", result.data.message, false);
      }
    });
  };

  const runRetrieval = (query: string, method: "vector" | "keyword" | "hybrid") => {
    startTransition(async () => {
      const result = await runRetrievalQueryAction(project.id, query, method, sourceDocuments, documentChunks);
      setStatusMessage(result.message);
      if (result.data) {
        setRetrievalMatches(result.data.matches);
        setContextPacket(result.data.contextPacket);
        addAudit("retrieval run", `${method} retrieval returned ${result.data.matches.length} chunks for author review.`, false);
      }
    });
  };

  const runEvidenceProposalGeneration = () => {
    const result = runEvidenceAgent({ projectId: project.id, matches: retrievalMatches, contextPacket });
    setStatusMessage(result.message);
    if (result.data) {
      setEvidenceProposals(result.data.proposals);
      setRejectedProposalReasons(result.data.rejected);
      addAudit("evidence agent run", result.message);
      result.data.proposals.forEach((proposal) => {
        addAudit("proposed evidence item created", `Draft proposal created from ${proposal.sourceTitle}.`);
      });
    }
  };

  const updateEvidenceProposal = (id: string, patch: Partial<EvidenceProposal>, audit = false) => {
    setEvidenceProposals(evidenceProposals.map((proposal) => (proposal.id === id ? { ...proposal, ...patch } : proposal)));
    if (audit) {
      addAudit("evidence item edited", "Draft Evidence Agent proposal edited before Evidence Matrix acceptance.");
    }
  };

  const acceptEvidenceProposal = (proposal: EvidenceProposal) => {
    const validation = validateEvidenceProposal(proposal);
    if (!validation.valid) {
      setStatusMessage(validation.errors.join(" "));
      return;
    }

    const evidenceItem = proposalToEvidenceItem(validation.normalized);
    setEvidenceItems([evidenceItem, ...evidenceItems]);
    setEvidenceProposals(evidenceProposals.map((item) => (item.id === proposal.id ? { ...validation.normalized, status: "Accepted" } : item)));
    setStatusMessage("Draft evidence item accepted into the Evidence Matrix for author verification.");
    addAudit("evidence item accepted", `Evidence proposal from ${proposal.sourceTitle} added to the Evidence Matrix.`);
  };

  const rejectEvidenceProposal = (proposal: EvidenceProposal) => {
    setEvidenceProposals(evidenceProposals.map((item) => (item.id === proposal.id ? { ...item, status: "Rejected" } : item)));
    setStatusMessage("Evidence proposal rejected. It was not added to the Evidence Matrix.");
    addAudit("evidence item rejected", `Evidence proposal from ${proposal.sourceTitle} rejected before acceptance.`);
  };

  const upsertDraftOutput = (output: DraftAgentOutput) => {
    setDraftAgentOutputs((outputs) => [output, ...outputs.filter((item) => item.id !== output.id)]);
  };

  const runDraftingAgent = (section: DraftSection, authorNotes: string) => {
    startTransition(async () => {
      const result = await runDraftingAgentAction({
        project,
        section,
        evidenceItems,
        sourceDocuments,
        claimRiskScores,
        dataValidationResult,
        contradictionReview,
        authorNotes
      });
      setStatusMessage(result.message);
      if (result.data) {
        upsertDraftOutput(result.data);
        addAudit("draft generated", `Drafting Agent evaluated ${section} with status ${result.data.status}.`, false);
      }
    });
  };

  const saveDraftOutput = (output: DraftAgentOutput, auditAction: "draft accepted" | "draft edited" | "draft rejected") => {
    upsertDraftOutput(output);
    addAudit(auditAction, `Drafting Agent output for ${output.section} marked ${output.status}.`, false);
    startTransition(async () => {
      const result = await saveDraftAgentOutputAction(output, auditAction);
      setStatusMessage(result.message);
      if (result.data) {
        upsertDraftOutput(result.data);
      }
    });
  };

  const acceptDraftOutput = (output: DraftAgentOutput) => {
    if (!output.draftText.trim() || output.status === "Refused" || output.providerStatus !== "Configured") {
      setStatusMessage("Only configured-provider draft text can be accepted into manuscript sections. Demo placeholders must not be treated as manuscript text.");
      return;
    }

    const sectionName = draftSectionToManuscriptSection(output.section);
    const updatedAt = new Date().toISOString();
    setSections((current) => current.map((section) => section.name === sectionName ? {
      ...section,
      draftText: output.draftText,
      linkedEvidenceCount: output.evidenceIds.length,
      unsupportedClaimCount: 0,
      authorReviewStatus: "Needs Review",
      lastUpdated: updatedAt
    } : section));
    saveDraftOutput({ ...output, status: "Accepted", updatedAt }, "draft accepted");
  };

  const editDraftOutput = (output: DraftAgentOutput, draftText: string) => {
    saveDraftOutput({ ...output, draftText: ensureDraftLabel(draftText), status: "Edited", updatedAt: new Date().toISOString() }, "draft edited");
  };

  const rejectDraftOutput = (output: DraftAgentOutput) => {
    saveDraftOutput({ ...output, status: "Rejected", updatedAt: new Date().toISOString() }, "draft rejected");
  };

  const changeComplianceProfile = (profileId: string) => {
    const selected = journalProfiles.find((item) => item.id === profileId) ?? profile;
    setSelectedJournalRecord(undefined);
    setComplianceProfileId(selected.id);
    setStatusMessage(`Journal compliance review profile changed to ${selected.name}. Run a new review to update results.`);
    addAudit("journal profile changed", `Compliance review profile changed to ${selected.name}.`);
  };

  const selectJournalRecord = (record: JournalMetadataRecord) => {
    setSelectedJournalRecord(record);
    setComplianceProfileId(`journal-db-${record.id}`);
    setStatusMessage(`${record.name} selected. Needs author confirmation before submission.`);
    addAudit("journal record selected", `${record.name} selected from Journal Finder. Author confirmation is required before submission.`);
    startTransition(async () => {
      const result = await saveProjectJournalSelectionAction(project.id, record.id);
      setStatusMessage(result.message);
    });
  };

  const runComplianceReview = () => {
    startTransition(async () => {
      const result = await runJournalComplianceReviewAction(project.id, complianceProfileId, sections, aiDisclosure, selectedJournalRecord);
      setStatusMessage(result.message);
      if (result.data) {
        setComplianceReview(result.data);
        addAudit("journal compliance review run", result.message, false);
        result.data.issues
          .filter((issue) => issue.status === "Missing" || issue.status === "Needs Review")
          .forEach((issue) => addAudit("compliance issue created", `${issue.requirementName}: ${issue.status}.`, false));
      }
    });
  };

  const saveAiDisclosure = (record: AiUseDisclosureRecord, auditAction?: "disclosure questionnaire completed" | "disclosure draft generated" | "disclosure approved" | "disclosure updated") => {
    setAiDisclosure(record);
    addAudit(auditAction ?? "disclosure updated", `AI-use disclosure status is ${record.status}.`, false);
    startTransition(async () => {
      const result = await saveAiDisclosureAction({ ...record, auditAction });
      setStatusMessage(result.message);
      if (result.data) {
        setAiDisclosure(result.data);
      }
    });
  };

  const updateComplianceIssue = (issueId: string, status: ComplianceStatus) => {
    if (!complianceReview) return;

    const updatedIssues = complianceReview.issues.map((issue) => (
      issue.id === issueId
        ? { ...issue, status, resolved: status === "Complete" || status === "Not Applicable", updatedAt: new Date().toISOString() }
        : issue
    ));
    setComplianceReview({ ...complianceReview, issues: updatedIssues });
    if (status === "Complete" || status === "Not Applicable") {
      addAudit("compliance issue resolved", `Compliance issue marked ${status}.`, false);
    }

    if (persistenceMode === "supabase") {
      startTransition(async () => {
        const result = await updateComplianceIssueStatusAction(project.id, issueId, status);
        setStatusMessage(result.message);
      });
    } else {
      setStatusMessage("Compliance issue updated locally in demo mode.");
    }
  };

  const runIntegrityReview = () => {
    startTransition(async () => {
      const result = await runIntegrityReviewAction({
        projectId: project.id,
        evidenceItems,
        sections,
        checklistItems,
        sourceDocuments,
        documentChunks,
        retrievalMatches,
        contextPacket,
        complianceReview,
        auditEvents
      });
      setStatusMessage(result.message);
      if (result.data) {
        setIntegrityReview(result.data);
        addAudit("integrity review run", `Deterministic integrity review completed with score ${result.data.score}/100.`, false);
      }
    });
  };

  const generatePassport = (exportAudience: EvidencePassportAudience) => {
    startTransition(async () => {
      const result = await generateEvidencePassportAction({
        project,
        journalProfileId: complianceProfileId,
        aiDisclosure,
        sourceDocuments,
        documentChunks,
        evidenceItems,
        contextPacket,
        evidenceProposals,
        complianceReview,
        integrityReview,
        claimRiskScores,
        auditEvents,
        exportAudience
      });
      setStatusMessage(result.message);
      if (result.data) {
        setEvidencePassport(result.data);
        addAudit("evidence passport generated", `Evidence Passport generated for ${result.data.exportAudience} with status ${result.data.status}.`, false);
      }
    });
  };

  const runReviewerRisk = () => {
    startTransition(async () => {
      const result = await runReviewerRiskSimulationAction({
        project,
        sections,
        evidenceItems,
        sourceDocuments,
        evidencePassport,
        aiDisclosure,
        complianceReview,
        integrityReview,
        auditEvents
      });
      setStatusMessage(result.message);
      if (result.data) {
        setReviewerRiskSimulation(result.data);
        addAudit("reviewer risk simulation generated", `Reviewer Risk Simulation generated with score ${result.data.score}/100 and ${result.data.risks.length} risks.`, false);
      }
    });
  };

  const runClaimRiskScoring = () => {
    startTransition(async () => {
      const result = await runClaimRiskScoringAction({
        projectId: project.id,
        evidenceItems,
        sourceDocuments,
        complianceReview,
        integrityReview,
        reviewerRiskSimulation,
        aiDisclosure
      });
      setStatusMessage(result.message);
      if (result.data) {
        setClaimRiskScores(result.data);
        addAudit("claim risk scoring generated", `Claim Risk Score generated for ${result.data.length} evidence rows.`, false);
      }
    });
  };

  const runReproducibilityReview = () => {
    startTransition(async () => {
      const result = await runReproducibilityReviewAction({
        project,
        journalProfileId: complianceProfileId,
        sections,
        sourceDocuments,
        evidenceItems,
        auditEvents,
        evidencePassport,
        integrityReview
      });
      setStatusMessage(result.message);
      if (result.data) {
        setReproducibilityReview(result.data);
        addAudit("reproducibility review generated", `Methods Reproducibility Checker generated with score ${result.data.score}/100 and ${result.data.issues.length} issues.`, false);
      }
    });
  };

  const runDataValidation = () => {
    startTransition(async () => {
      const result = await runDataValidationAction({
        projectId: project.id,
        sourceDocuments,
        evidenceItems,
        sections,
        evidencePassport,
        claimRiskScores,
        reproducibilityReview,
        auditEvents
      });
      setStatusMessage(result.message);
      if (result.data) {
        setDataValidationResult(result.data);
        addAudit("data validation generated", `Data-to-Claim Validator generated with score ${result.data.score}/100 and ${result.data.items.length} validation items.`, false);
      }
    });
  };

  const runContradictions = () => {
    startTransition(async () => {
      const result = await runContradictionReviewAction({
        projectId: project.id,
        evidenceItems,
        sourceDocuments,
        documentChunks,
        contextPacket,
        evidenceProposals,
        claimRiskScores,
        dataValidationResult,
        sections
      });
      setStatusMessage(result.message);
      if (result.data) {
        setContradictionReview(result.data);
        addAudit("contradiction review generated", `Contradictory Evidence Finder generated with score ${result.data.score}/100 and ${result.data.items.length} risk items.`, false);
      }
    });
  };

  const runRejectionRiskMap = () => {
    startTransition(async () => {
      const result = await runRejectionRiskMapAction({
        project,
        journalProfileId: complianceProfileId,
        sections,
        evidenceItems,
        sourceDocuments,
        aiDisclosure,
        complianceReview,
        integrityReview,
        reviewerRiskSimulation,
        claimRiskScores,
        reproducibilityReview,
        dataValidationResult,
        contradictionReview,
        evidencePassport,
        exportPack,
        auditEvents
      });
      setStatusMessage(result.message);
      if (result.data) {
        setRejectionRiskMap(result.data);
        addAudit("rejection risk map generated", `Journal Rejection Risk Map generated with score ${result.data.score}/100 and ${result.data.items.length} risk items.`, false);
      }
    });
  };

  const previewExportPack = () => {
    const pack = generateResearchIntegrityExportPack({
      project,
      journalProfile: currentJournalProfile,
      researchFieldProfile: getResearchFieldProfile(project.researchField),
      sourceDocuments,
      documentChunks,
      evidenceItems,
      evidencePassport,
      aiDisclosure,
      complianceReview,
      integrityReview,
      auditEvents
    });
    setExportPack(pack);
    setStatusMessage("Research Integrity Export Pack preview generated. Review before printing or sharing.");
    addAudit("export pack previewed", "Research Integrity Export Pack preview generated for author review.");
  };

  const printExportPack = () => {
    if (!exportPack) {
      previewExportPack();
    }
    addAudit("export pack generated", "Research Integrity Export Pack sent to browser print/save as PDF.");
    window.setTimeout(() => window.print(), 50);
  };

  const copyExportPackSummary = () => {
    const pack = exportPack ?? generateResearchIntegrityExportPack({
      project,
      journalProfile: currentJournalProfile,
      researchFieldProfile: getResearchFieldProfile(project.researchField),
      sourceDocuments,
      documentChunks,
      evidenceItems,
      evidencePassport,
      aiDisclosure,
      complianceReview,
      integrityReview,
      auditEvents
    });
    setExportPack(pack);
    if (!navigator.clipboard) {
      setStatusMessage("Clipboard API is unavailable in this browser. Preview generated instead.");
      return;
    }
    navigator.clipboard.writeText(pack.summaryText)
      .then(() => {
        setStatusMessage("Export Pack summary copied to clipboard.");
        addAudit("export pack summary copied", "Research Integrity Export Pack summary copied to clipboard.");
      })
      .catch(() => setStatusMessage("Clipboard copy failed. The export summary is still visible in the preview."));
  };

  const verifiedEvidenceCount = evidenceItems.filter((item) => !item.needsAuthorReview && item.evidenceStrength !== "Unsupported").length;
  const evidenceCoverage = evidenceItems.length === 0 ? 0 : Math.round((verifiedEvidenceCount / evidenceItems.length) * 100);
  const claimRiskSummary = summarizeClaimRisks(claimRiskScores);
  const missingChecklistItems = checklistItems.filter((item) => item.status === "Missing").length;
  const approvedSections = sections.filter((section) => section.authorReviewStatus === "Approved").length;
  const ActiveIcon = tabIcons[activeTab];

  return (
    <div className="space-y-4">
      <Notice title={persistenceMode === "supabase" ? "Supabase persistence" : "Demo fallback mode"} tone={persistenceMode === "supabase" ? "safety" : "info"} className="no-print">
        {statusMessage ?? (persistenceMode === "supabase" ? "This workspace loaded from Supabase." : "Supabase is unavailable; changes are local to this MVP session.")}
      </Notice>
      <ProjectReadinessHeader
        project={project}
        manuscriptRiskScore={manuscriptRiskScore}
        evidenceCoverage={evidenceCoverage}
        averageClaimRisk={claimRiskSummary.averageScore}
        complianceStatus={complianceReview?.status ?? (missingChecklistItems > 0 ? "Needs Review" : "Complete")}
        reproducibilityStatus={reproducibilityReview?.status ?? "Needs Review"}
        exportStatus={exportPack ? "Ready for preview" : evidencePassport ? "Passport ready" : "Not started"}
      />
      <div className="grid gap-4 xl:grid-cols-[264px_minmax(0,1fr)_264px]">
        <WorkspaceSidebar activeTab={activeTab} onSelect={setActiveTab} />
        <section className="min-w-0" aria-labelledby="workspace-module-title">
          <div className="mb-4 rounded-lg border border-slate-200 bg-white p-4 shadow-panel sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-mineral/20 bg-cyan-50 text-mineral">
                  {ActiveIcon ? <ActiveIcon className="h-5 w-5" /> : null}
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Workspace module</p>
                  <h2 id="workspace-module-title" className="mt-1 text-xl font-semibold text-ink sm:text-2xl">{activeTab}</h2>
                  <p className="mt-1 text-sm leading-6 text-slate-600">{tabDescriptions[activeTab]}</p>
                </div>
              </div>
              <Badge tone="info">Deterministic guidance only</Badge>
            </div>
          </div>
          <div>
            {activeTab === "Overview" ? <Overview project={project} profile={currentJournalProfile} checklistItems={checklistItems} issueCount={integrityReview.issues.length} researchCategoryProfile={researchCategoryProfile} manuscriptRiskScore={manuscriptRiskScore} /> : null}
            {activeTab === "Manuscript Intake" ? <ManuscriptIntakePanel project={project} sections={sections} sourceDocuments={sourceDocuments} setSourceDocuments={setSourceDocuments} onSaveAcceptedSections={saveSectionsSnapshot} onAudit={addAudit} isPending={isPending} startTransition={startTransition} setStatusMessage={setStatusMessage} persistenceMode={persistenceMode} /> : null}
            {activeTab === "Source Library" ? <SourceLibrary projectId={project.id} sources={sourceDocuments} chunks={documentChunks} setSources={setSourceDocuments} setChunks={setDocumentChunks} onAudit={addAudit} onSave={saveSources} onEmbedSource={embedSource} isSaving={isPending} startTransition={startTransition} setStatusMessage={setStatusMessage} persistenceMode={persistenceMode} /> : null}
            {activeTab === "RAG Pipeline" ? <RagPipelinePanel status={ragPipelineStatus} sourceCount={sourceDocuments.length} chunks={documentChunks} matches={retrievalMatches} contextPacket={contextPacket} onEmbedProject={embedProject} onRunRetrieval={runRetrieval} isPending={isPending} persistenceMode={persistenceMode} /> : null}
            {activeTab === "Evidence Agent" ? <EvidenceAgentPanel matches={retrievalMatches} contextPacket={contextPacket} proposals={evidenceProposals} rejected={rejectedProposalReasons} onRun={runEvidenceProposalGeneration} onUpdate={updateEvidenceProposal} onAccept={acceptEvidenceProposal} onReject={rejectEvidenceProposal} /> : null}
            {activeTab === "Drafting Agent" ? <DraftingAgentPanel project={project} outputs={draftAgentOutputs} evidenceItems={evidenceItems} sourceDocuments={sourceDocuments} claimRiskScores={claimRiskScores} dataValidationResult={dataValidationResult} contradictionReview={contradictionReview} onGenerate={runDraftingAgent} onAccept={acceptDraftOutput} onEdit={editDraftOutput} onReject={rejectDraftOutput} isPending={isPending} /> : null}
            {activeTab === "AI Disclosure" ? <AiDisclosurePanel projectId={project.id} disclosure={aiDisclosure} onSave={saveAiDisclosure} isSaving={isPending} /> : null}
            {activeTab === "Journal Finder" ? <JournalFinderPanel selectedRecord={selectedJournalRecord} onSelect={selectJournalRecord} /> : null}
            {activeTab === "Journal Compliance" ? <JournalCompliancePanel profileId={complianceProfileId} selectedRecord={selectedJournalRecord} review={complianceReview} aiDisclosure={aiDisclosure} isPending={isPending} onProfileChange={changeComplianceProfile} onRun={runComplianceReview} onUpdateIssue={updateComplianceIssue} /> : null}
            {activeTab === "Journal Checklist" ? <JournalChecklist items={checklistItems} /> : null}
            {activeTab === "Evidence Matrix" ? <EvidenceMatrix items={evidenceItems} claimRiskScores={claimRiskScores} setItems={setEvidenceItems} onAudit={addAudit} onSave={saveEvidence} onScoreClaims={runClaimRiskScoring} isSaving={isPending} persistenceMode={persistenceMode} /> : null}
            {activeTab === "Claim Audit" ? <ClaimAuditPanel issues={claimAuditIssues} evidenceItems={evidenceItems} manuscriptRiskScore={manuscriptRiskScore} /> : null}
            {activeTab === "Data Validator" ? <DataValidatorPanel result={dataValidationResult} onRun={runDataValidation} isPending={isPending} /> : null}
            {activeTab === "Contradictions" ? <ContradictionsPanel review={contradictionReview} onRun={runContradictions} isPending={isPending} /> : null}
            {activeTab === "Manuscript Sections" ? <SectionEditor sections={sections} setSections={setSections} onAudit={addAudit} onSave={saveSections} isSaving={isPending} persistenceMode={persistenceMode} /> : null}
            {activeTab === "Reproducibility" ? <ReproducibilityPanel review={reproducibilityReview} fieldProfile={getResearchFieldProfile(project.researchField)} onRun={runReproducibilityReview} isPending={isPending} /> : null}
            {activeTab === "Integrity Review" ? <IntegrityReview review={integrityReview} researchCategoryProfile={researchCategoryProfile} manuscriptRiskScore={manuscriptRiskScore} onRun={runIntegrityReview} isPending={isPending} /> : null}
            {activeTab === "Reviewer Risk" ? <ReviewerRiskPanel review={reviewerRiskSimulation} onRun={runReviewerRisk} isPending={isPending} /> : null}
            {activeTab === "Rejection Risk" ? <RejectionRiskPanel map={rejectionRiskMap} onRun={runRejectionRiskMap} isPending={isPending} /> : null}
            {activeTab === "Evidence Passport" ? <EvidencePassportPanel passport={evidencePassport} claimRiskScores={claimRiskScores} onGenerate={generatePassport} isPending={isPending} /> : null}
            {activeTab === "Export Pack" ? <ExportPackPanel pack={exportPack} onPreview={previewExportPack} onPrint={printExportPack} onCopy={copyExportPackSummary} /> : null}
            {activeTab === "Seal Report" ? <SealReportPanel project={project} researchCategoryProfile={researchCategoryProfile} manuscriptRiskScore={manuscriptRiskScore} evidenceItems={evidenceItems} checklistItems={checklistItems} auditEvents={auditEvents} /> : null}
            {activeTab === "Audit Log" ? <AuditLog events={auditEvents} /> : null}
          </div>
        </section>
        <WorkspaceReadinessRail
          sourceCount={sourceDocuments.length}
          evidenceCount={evidenceItems.length}
          approvedSections={approvedSections}
          sectionCount={sections.length}
          integrityIssueCount={integrityReview.issues.length}
          missingChecklistItems={missingChecklistItems}
          claimRiskSummary={claimRiskSummary}
          aiDisclosureStatus={aiDisclosure?.status ?? "Not Started"}
          passportStatus={evidencePassport?.status ?? "Needs Review"}
        />
      </div>
    </div>
  );
}

function ProjectReadinessHeader({
  project,
  manuscriptRiskScore,
  evidenceCoverage,
  averageClaimRisk,
  complianceStatus,
  reproducibilityStatus,
  exportStatus
}: {
  project: ManuscriptProject;
  manuscriptRiskScore: ManuscriptRiskScore;
  evidenceCoverage: number;
  averageClaimRisk: number;
  complianceStatus: string;
  reproducibilityStatus: string;
  exportStatus: string;
}) {
  return (
    <Card className="no-print overflow-hidden">
      <CardBody>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <Badge tone="info">Project readiness</Badge>
            <h2 className="mt-2 text-xl font-semibold text-ink sm:text-2xl">Readiness snapshot</h2>
            <p className="mt-1.5 max-w-3xl text-sm leading-6 text-slate-600">
              {(project.researchCategory ?? project.researchField)} - {project.articleType} - {project.targetJournal}
            </p>
          </div>
          <Notice title="Author responsibility" tone="safety" className="lg:max-w-sm">
            Author verification required. ScholaSeal does not guarantee publication or peer-review acceptance.
          </Notice>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
          <MetricCard label="Manuscript risk" value={`${manuscriptRiskScore.score}/100`} detail={`${manuscriptRiskScore.level} deterministic risk.`} icon={AlertTriangle} tone={manuscriptRiskScore.level === "Critical" || manuscriptRiskScore.level === "High" ? "danger" : manuscriptRiskScore.level === "Medium" ? "warn" : "good"} />
          <MetricCard label="Evidence coverage" value={`${evidenceCoverage}%`} detail="Verified, non-unsupported evidence rows." icon={ShieldCheck} tone={evidenceCoverage >= 80 ? "good" : evidenceCoverage >= 40 ? "warn" : "info"} />
          <MetricCard label="Claim risk" value={averageClaimRisk} detail="Average deterministic claim risk score." icon={Gauge} tone={averageClaimRisk >= 70 ? "danger" : averageClaimRisk >= 40 ? "warn" : "good"} />
          <MetricCard label="Compliance" value={complianceStatus} detail="Journal profile review status." icon={ClipboardCheck} tone={complianceStatus === "Complete" ? "good" : "warn"} />
          <MetricCard label="Reproducibility" value={reproducibilityStatus} detail="Methods guidance status." icon={ListChecks} tone={reproducibilityStatus === "Complete" ? "good" : "warn"} />
          <MetricCard label="Export readiness" value={exportStatus} detail="Passport and Export Pack state." icon={FileDown} tone={exportStatus === "Ready for preview" ? "good" : "neutral"} />
        </div>
      </CardBody>
    </Card>
  );
}

function WorkspaceSidebar({ activeTab, onSelect }: { activeTab: Tab; onSelect: (tab: Tab) => void }) {
  return (
    <aside className="no-print xl:sticky xl:top-20 xl:self-start" aria-label="Workspace navigation">
      <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-panel">
        <div className="border-b border-slate-100 px-2 pb-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Workspace modules</p>
          <p className="mt-1 text-xs text-slate-600">Grouped for scalable review.</p>
        </div>
        <nav className="mt-3 flex gap-3 overflow-x-auto pb-1 xl:block xl:space-y-3 xl:overflow-visible xl:pb-0">
          {workspaceNavGroups.map((group) => (
            <div key={group.label} className="min-w-[220px] shrink-0 xl:min-w-0">
              <p className="px-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{group.label}</p>
              <div className="mt-2 grid gap-1">
                {group.tabs.map((tab) => {
                  const Icon = tabIcons[tab];
                  const isActive = activeTab === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      aria-label={tab}
                      aria-current={isActive ? "page" : undefined}
                      onClick={() => onSelect(tab)}
                      className={cn(
                        "flex min-h-9 w-full items-center gap-2 rounded-md px-3 py-1.5 text-left text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mineral",
                        isActive ? "bg-ink text-white shadow-sm" : "text-slate-600 hover:bg-slate-100 hover:text-ink"
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{tab}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>
    </aside>
  );
}

function WorkspaceReadinessRail({
  sourceCount,
  evidenceCount,
  approvedSections,
  sectionCount,
  integrityIssueCount,
  missingChecklistItems,
  claimRiskSummary,
  aiDisclosureStatus,
  passportStatus
}: {
  sourceCount: number;
  evidenceCount: number;
  approvedSections: number;
  sectionCount: number;
  integrityIssueCount: number;
  missingChecklistItems: number;
  claimRiskSummary: ReturnType<typeof summarizeClaimRisks>;
  aiDisclosureStatus: AiDisclosureStatus;
  passportStatus: string;
}) {
  const sectionScore = sectionCount === 0 ? 0 : Math.round((approvedSections / sectionCount) * 100);

  return (
    <aside className="no-print grid gap-4 md:grid-cols-2 xl:sticky xl:top-20 xl:block xl:space-y-4 xl:self-start" aria-label="Project readiness summary">
      <Card>
        <CardHeader>
          <h2 className="text-base font-semibold text-ink">Readiness summary</h2>
          <p className="mt-1 text-sm leading-6 text-slate-600">Deterministic guidance only.</p>
        </CardHeader>
        <CardBody className="grid gap-3">
          <Metric icon={<Upload className="h-4 w-4" />} label="Sources" value={String(sourceCount)} />
          <Metric icon={<TableProperties className="h-4 w-4" />} label="Evidence rows" value={String(evidenceCount)} />
          <Metric icon={<AlertTriangle className="h-4 w-4" />} label="Integrity issues" value={String(integrityIssueCount)} />
          <Metric icon={<ListChecks className="h-4 w-4" />} label="Missing checklist" value={String(missingChecklistItems)} />
          <Metric icon={<Sparkles className="h-4 w-4" />} label="AI disclosure" value={aiDisclosureStatus} />
        </CardBody>
      </Card>
      <ScoreCard label="Approved sections" score={sectionScore} explanation={`${approvedSections} of ${sectionCount} manuscript sections approved by the author.`} tone={sectionScore >= 80 ? "good" : sectionScore >= 40 ? "warn" : "info"} />
      <Card>
        <CardBody>
          <h2 className="text-sm font-semibold text-ink">Claim risk mix</h2>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            <Badge tone="good">Low {claimRiskSummary.low}</Badge>
            <Badge tone="warn">Medium {claimRiskSummary.medium}</Badge>
            <Badge tone="danger">High {claimRiskSummary.high + claimRiskSummary.critical}</Badge>
            <Badge tone="neutral">Total {claimRiskSummary.totalClaims}</Badge>
          </div>
          <p className="mt-4 text-sm leading-6 text-slate-600">Evidence Passport: {passportStatus}</p>
        </CardBody>
      </Card>
    </aside>
  );
}

function Overview({
  project,
  profile,
  checklistItems,
  issueCount,
  researchCategoryProfile,
  manuscriptRiskScore
}: {
  project: ManuscriptProject;
  profile: JournalProfile;
  checklistItems: ChecklistItem[];
  issueCount: number;
  researchCategoryProfile: ReturnType<typeof getResearchCategoryProfile>;
  manuscriptRiskScore: ManuscriptRiskScore;
}) {
  const missingChecklistItems = checklistItems.filter((item) => item.status === "Missing").length;

  return (
    <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-xl font-semibold">{project.title}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">{project.abstractOrIdea}</p>
            </div>
            <Badge tone={project.status === "Drafting" ? "warn" : "neutral"} className="w-fit">{project.status}</Badge>
          </div>
        </CardHeader>
        <CardBody>
          <div className="grid gap-3 text-sm text-slate-700">
            <div><strong className="text-ink">Research category:</strong> {researchCategoryProfile.name}</div>
            <div><strong className="text-ink">Article type:</strong> {project.articleType}</div>
            <div><strong className="text-ink">Target journal:</strong> {project.targetJournal}</div>
            <div><strong className="text-ink">Updated:</strong> {formatDate(project.updatedAt)}</div>
            <div className="flex flex-wrap gap-2">{project.keywords.map((keyword) => <Badge key={keyword}>{keyword}</Badge>)}</div>
          </div>
          <Notice title="Universal category profile" tone="info" className="mt-5">
            {researchCategoryProfile.description} Category guidance is generic and does not create scientific facts, journal rules, or manuscript claims.
          </Notice>
        </CardBody>
      </Card>
      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold">MVP readiness</h2>
          <p className="mt-1 text-sm text-slate-600">Local rule checks and checklist status for the current working session.</p>
        </CardHeader>
        <CardBody>
          <div className="grid gap-4">
            <Metric icon={<Gauge className="h-4 w-4" />} label="Manuscript Risk Score" value={`${manuscriptRiskScore.score}/100`} />
            <Metric icon={<ListChecks className="h-4 w-4" />} label="Checklist items" value={String(checklistItems.length)} />
            <Metric icon={<AlertTriangle className="h-4 w-4" />} label="Missing checklist items" value={String(missingChecklistItems)} />
            <Metric icon={<ShieldCheck className="h-4 w-4" />} label="Deterministic issues" value={String(issueCount)} />
            <Metric icon={<ClipboardCheck className="h-4 w-4" />} label="Journal profile" value={profile.publisherStyle} />
          </div>
          <Notice title="Submission boundary" tone="warning" className="mt-5">
            Do not submit without human review, source verification, and journal-specific disclosure.
          </Notice>
        </CardBody>
      </Card>
      <Card className="lg:col-span-2">
        <CardHeader>
          <h2 className="text-xl font-semibold">Research category profile</h2>
          <p className="mt-1 text-sm text-slate-600">Starter category-level guidance for manuscript assurance. Specialist discipline packs can be expanded later.</p>
        </CardHeader>
        <CardBody>
          <div className="grid gap-4 md:grid-cols-2">
            <ProfileList title="Common article types" items={researchCategoryProfile.commonArticleTypes} />
            <ProfileList title="Typical manuscript sections" items={researchCategoryProfile.typicalManuscriptSections} />
            <ProfileList title="Common evidence types" items={researchCategoryProfile.commonEvidenceTypes} />
            <ProfileList title="Common integrity risks" items={researchCategoryProfile.commonIntegrityRisks} tone="warn" />
            <ProfileList title="Journal compliance concerns" items={researchCategoryProfile.commonJournalComplianceConcerns} />
            <ProfileList title="Author warnings" items={researchCategoryProfile.recommendedAuthorWarnings} tone="safety" />
          </div>
        </CardBody>
      </Card>
    </div>
  );
}

function ProfileList({ title, items, tone = "info" }: { title: string; items: string[]; tone?: "info" | "warn" | "safety" }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      <div className="mt-3 flex flex-wrap gap-2">
        {items.map((item) => <Badge key={item} tone={tone === "warn" ? "warn" : tone === "safety" ? "danger" : "info"}>{item}</Badge>)}
      </div>
    </div>
  );
}

function Metric({ icon, label, value }: { icon: React.ReactElement; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-md border border-slate-200 p-3">
      <span className="flex items-center gap-2 text-sm text-slate-600">{icon}{label}</span>
      <span className="text-right font-semibold">{value}</span>
    </div>
  );
}

function ManuscriptIntakePanel({
  project,
  sections,
  sourceDocuments,
  setSourceDocuments,
  onSaveAcceptedSections,
  onAudit,
  isPending,
  startTransition,
  setStatusMessage,
  persistenceMode
}: {
  project: ManuscriptProject;
  sections: ManuscriptSection[];
  sourceDocuments: SourceDocument[];
  setSourceDocuments: (sources: SourceDocument[]) => void;
  onSaveAcceptedSections: (sections: ManuscriptSection[], acceptedCount: number) => void;
  onAudit: (action: string, details: string) => void;
  isPending: boolean;
  startTransition: React.TransitionStartFunction;
  setStatusMessage: (message: string | null) => void;
  persistenceMode: PersistenceMode;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pastedText, setPastedText] = useState("");
  const [detectedSections, setDetectedSections] = useState<DetectedManuscriptSection[]>([]);
  const [intakeResult, setIntakeResult] = useState<ManuscriptIntakeResult | null>(null);
  const [intakeError, setIntakeError] = useState<string | null>(null);
  const [manualName, setManualName] = useState("Introduction");
  const [manualText, setManualText] = useState("");
  const [sectionFilter, setSectionFilter] = useState("All");
  const [selectedSectionIds, setSelectedSectionIds] = useState<string[]>([]);
  const [selectedUpload, setSelectedUpload] = useState<{ name: string; type: string; support: string; warning?: string } | null>(null);
  const visibleSections = detectedSections.filter((section) => {
    if (sectionFilter === "All") return true;
    if (sectionFilter === "Custom sections") return section.normalizedSectionType === "Custom Section";
    if (sectionFilter === "Missing expected sections") return section.status === "Missing / Needs Author Review";
    if (sectionFilter === "Needs Review") return section.status === "Pending Review" || section.authorReviewStatus === "Needs Review";
    return section.confidence === sectionFilter.replace(" confidence", "");
  });

  const runExtraction = () => {
    const file = fileInputRef.current?.files?.[0];
    if (!file && !pastedText.trim()) {
      const message = "Paste manuscript text or choose a DOCX, PDF, TXT, or Markdown file before extraction.";
      setIntakeError(message);
      setStatusMessage(message);
      return;
    }

    if (file && !validateManuscriptUploadSize(file)) {
      const message = `File is too large for Manuscript Intake. Maximum supported upload is ${manuscriptUploadLimitLabel}. Paste extracted text manually or upload a smaller DOCX/TXT/Markdown/PDF file.`;
      setIntakeError(message);
      setStatusMessage(message);
      return;
    }

    const formData = new FormData();
    if (file) formData.set("file", file);
    if (pastedText.trim()) formData.set("manuscriptText", pastedText);
    formData.set("articleType", project.articleType);
    formData.set("researchField", project.researchField);

    startTransition(async () => {
      try {
        setIntakeError(null);
        const result = await extractManuscriptIntakeAction(project.id, formData);
        setStatusMessage(result.message);
        if (result.data) {
          setIntakeResult(result.data);
          setDetectedSections(result.data.detectedSections);
          if (result.data.sourceDocument) {
            setSourceDocuments([result.data.sourceDocument, ...sourceDocuments.filter((source) => source.id !== result.data?.sourceDocument?.id)]);
          }
          const auditAction = file ? "manuscript uploaded" : "manuscript pasted";
          onAudit(auditAction, result.data.status === "Extracted" ? `${result.data.detectedSections.length} section(s) extracted for author review.` : result.data.message);
        }
        if (!result.ok) setIntakeError(result.message);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown manuscript intake error";
        const requestFailed = /failed to fetch|networkerror|load failed|body|payload|request/i.test(message);
        const safeMessage = requestFailed
          ? `${manuscriptUploadRequestFailureMessage} Details: ${message}. Uploaded manuscripts are not submitted to any journal.`
          : `Manuscript intake failed safely: ${message}. Uploaded manuscripts are not submitted to any journal.`;
        setIntakeError(safeMessage);
        setStatusMessage(safeMessage);
        onAudit("extraction failed", safeMessage);
      }
    });
  };

  const clearFailedUpload = () => {
    if (fileInputRef.current) fileInputRef.current.value = "";
    setSelectedUpload(null);
    setIntakeError(null);
    setStatusMessage("Failed upload cleared. Paste extracted text manually or choose another file.");
  };

  const updateSection = (id: string, patch: Partial<DetectedManuscriptSection>) => {
    setDetectedSections(detectedSections.map((section) => (section.id === id ? { ...section, ...patch } : section)));
  };

  const addManualSection = () => {
    if (!manualName.trim() || !manualText.trim()) {
      setIntakeError("Add a section name and text before adding a manual manuscript section.");
      return;
    }
    const section: DetectedManuscriptSection = {
      id: crypto.randomUUID(),
      projectId: project.id,
      originalName: manualName.trim(),
      originalHeading: manualName.trim(),
      name: manualName.trim(),
      normalizedSectionType: "Custom Section",
      text: manualText.trim(),
      status: "Pending Review",
      authorReviewStatus: "Needs Review",
      confidence: "High",
      source: "Manual section",
      extractionBasis: "Manually pasted by the author.",
      order: detectedSections.length + 1,
      notes: "Manually pasted section. Author review required."
    };
    setDetectedSections([section, ...detectedSections]);
    setManualName("Introduction");
    setManualText("");
    onAudit("manual manuscript section added", `${section.name} added for author review.`);
  };

  const saveAcceptedSections = () => {
    const accepted = detectedSections.filter((section) => section.status === "Accepted" && section.text.trim());
    if (accepted.length === 0) {
      const message = "Accept at least one detected section before saving to Manuscript Sections.";
      setIntakeError(message);
      setStatusMessage(message);
      return;
    }
    const nextSections = mergeAcceptedSections(sections, accepted);
    onSaveAcceptedSections(nextSections, accepted.length);
    onAudit("sections extracted", `${accepted.length} accepted extracted section(s) saved as Needs Review.`);
  };

  const bulkAcceptHighConfidence = () => {
    setDetectedSections(detectedSections.map((section) => section.confidence === "High" && section.text.trim() ? { ...section, status: "Accepted", authorReviewStatus: "Needs Review" } : section));
    onAudit("sections bulk accepted", "High-confidence extracted sections marked accepted for author review.");
  };

  const markAllNeedsReview = () => {
    setDetectedSections(detectedSections.map((section) => ({ ...section, status: section.text.trim() ? "Pending Review" : section.status, authorReviewStatus: "Needs Review" })));
    onAudit("sections marked needs review", "Extracted sections marked Needs Review.");
  };

  const rejectSelected = () => {
    setDetectedSections(detectedSections.map((section) => selectedSectionIds.includes(section.id) ? { ...section, status: "Rejected" } : section));
    onAudit("section rejected", `${selectedSectionIds.length} selected section(s) rejected from manuscript intake.`);
    setSelectedSectionIds([]);
  };

  const moveSection = (id: string, direction: -1 | 1) => {
    const current = [...detectedSections].sort((a, b) => a.order - b.order);
    const index = current.findIndex((section) => section.id === id);
    const nextIndex = index + direction;
    if (index < 0 || nextIndex < 0 || nextIndex >= current.length) return;
    [current[index], current[nextIndex]] = [current[nextIndex], current[index]];
    setDetectedSections(current.map((section, orderIndex) => ({ ...section, order: orderIndex + 1 })));
  };

  const mergeSelected = () => {
    const selected = detectedSections.filter((section) => selectedSectionIds.includes(section.id)).sort((a, b) => a.order - b.order);
    if (selected.length < 2) {
      setIntakeError("Select at least two sections before merging.");
      return;
    }
    const first = selected[0];
    const merged: DetectedManuscriptSection = {
      ...first,
      id: crypto.randomUUID(),
      name: selected.map((section) => section.name).join(" / "),
      originalHeading: selected.map((section) => section.originalHeading ?? section.originalName).join(" / "),
      normalizedSectionType: selected.every((section) => section.normalizedSectionType === first.normalizedSectionType) ? first.normalizedSectionType : "Custom Section",
      text: selected.map((section) => section.text).join("\n\n"),
      confidence: selected.some((section) => section.confidence === "Low") ? "Low" : "Medium",
      extractionBasis: "Merged manually by the author from selected extracted sections.",
      warning: "Merged section requires author review.",
      status: "Pending Review",
      authorReviewStatus: "Needs Review"
    };
    setDetectedSections([merged, ...detectedSections.filter((section) => !selectedSectionIds.includes(section.id))].sort((a, b) => a.order - b.order).map((section, index) => ({ ...section, order: index + 1 })));
    setSelectedSectionIds([]);
    onAudit("sections merged", `${selected.length} extracted sections merged for author review.`);
  };

  const splitSection = (section: DetectedManuscriptSection) => {
    const parts = section.text.split(/\n{2,}/).map((part) => part.trim()).filter(Boolean);
    if (parts.length < 2) {
      setIntakeError("This section does not contain a blank-line split point. Edit manually or paste sections separately.");
      return;
    }
    const splitSections = parts.map((part, index): DetectedManuscriptSection => ({
      ...section,
      id: crypto.randomUUID(),
      name: `${section.name} ${index + 1}`,
      text: part,
      confidence: "Low",
      extractionBasis: "Split manually from an extracted section using blank-line boundaries.",
      warning: "Split section requires author review.",
      status: "Pending Review",
      authorReviewStatus: "Needs Review",
      order: section.order + index / 10
    }));
    setDetectedSections([...detectedSections.filter((item) => item.id !== section.id), ...splitSections].sort((a, b) => a.order - b.order).map((item, index) => ({ ...item, order: index + 1 })));
    onAudit("section split", `${section.name} split into ${splitSections.length} sections for author review.`);
  };

  return (
    <div className="grid gap-5">
      <Notice title="Manuscript intake boundary" tone="safety">
        Uploaded manuscripts are not submitted to any journal. Extracted sections require author review. ScholaSeal does not guarantee publication or peer-review acceptance.
      </Notice>
      <Notice title="Smart extraction boundary" tone="info">
        Smart extraction structures existing manuscript text. It does not write, submit, verify, or generate the manuscript. No claim extraction or manuscript generation runs during intake.
      </Notice>

      {intakeError ? (
        <Notice title="Manuscript intake did not complete" tone="warning">
          {intakeError}
        </Notice>
      ) : null}

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-semibold">Upload or paste manuscript</h2>
              <p className="mt-1 text-sm text-slate-600">TXT, Markdown, CSV-like text, and pasted text are parsed directly with deterministic smart extraction. DOCX/PDF extraction is safely gated in the MVP.</p>
            </div>
            <Badge tone={persistenceMode === "supabase" ? "good" : "warn"}>{persistenceMode === "supabase" ? "Supabase metadata" : "Demo fallback"}</Badge>
          </div>
        </CardHeader>
        <CardBody>
          <div className="mb-4 grid gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700 sm:grid-cols-4">
            <div><strong className="text-ink">DOCX:</strong> supported</div>
            <div><strong className="text-ink">TXT/Markdown:</strong> supported</div>
            <div><strong className="text-ink">PDF:</strong> selectable text only</div>
            <div><strong className="text-ink">DOC/scanned PDF:</strong> unsupported</div>
          </div>
          <div className="grid gap-4 lg:grid-cols-[0.85fr_1.15fr]">
            <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4">
              <FileUp className="h-6 w-6 text-mineral" />
              <h3 className="mt-3 font-semibold text-ink">DOCX, PDF, TXT, or Markdown</h3>
              <p className="mt-1 text-sm leading-6 text-slate-600">DOCX, TXT, Markdown, and selectable PDF text are extracted server-side. DOC and scanned/image-only PDFs fail safely. ScholaSeal will not fake extracted text.</p>
              <input
                ref={fileInputRef}
                className="mt-4 block w-full text-sm text-slate-700 file:mr-4 file:rounded-md file:border-0 file:bg-ink file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white"
                type="file"
                accept=".docx,.pdf,.txt,.md,.markdown,.doc,text/plain,text/markdown,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  const description = describeManuscriptUpload(file);
                  setSelectedUpload(description);
                  if (file && !validateManuscriptUploadSize(file)) {
                    const message = `File is too large for Manuscript Intake. Maximum supported upload is ${manuscriptUploadLimitLabel}. Paste extracted text manually or upload a smaller DOCX/TXT/Markdown/PDF file.`;
                    setIntakeError(message);
                    setStatusMessage(message);
                  } else if (description) {
                    setIntakeError(null);
                  }
                }}
              />
              {selectedUpload ? (
                <div className="mt-3 rounded-md border border-slate-200 bg-white p-3 text-sm text-slate-700">
                  <div><strong className="text-ink">Selected:</strong> {selectedUpload.name}</div>
                  <div><strong className="text-ink">Support:</strong> {selectedUpload.support}</div>
                  {selectedUpload.warning ? <div className="mt-1 text-amber-700">{selectedUpload.warning}</div> : null}
                </div>
              ) : null}
            </div>
            <Field label="Paste full manuscript text">
              <textarea className={inputClass} rows={9} value={pastedText} onChange={(event) => setPastedText(event.target.value)} placeholder="Paste title, abstract, sections, references, and declarations. Extracted sections will be marked Needs Review." />
            </Field>
          </div>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-600">Guided by article type: {project.articleType}; field profile: {project.researchField}.</p>
            <div className="flex flex-col gap-2 sm:flex-row">
            <Button type="button" onClick={runExtraction} disabled={isPending || (!selectedUpload && !pastedText.trim())} className="w-full sm:w-auto">
              <FileText className="h-4 w-4" />
              {isPending ? "Extracting..." : "Extract sections"}
            </Button>
            <Button type="button" variant="secondary" onClick={clearFailedUpload} className="w-full sm:w-auto">
              Clear failed upload
            </Button>
            </div>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold">Paste individual section manually</h2>
          <p className="mt-1 text-sm text-slate-600">Use this when automatic heading detection misses a section or when you want to provide one section at a time.</p>
        </CardHeader>
        <CardBody>
          <div className="grid gap-4 lg:grid-cols-[0.45fr_1fr]">
            <Field label="Section name">
              <input className={inputClass} value={manualName} onChange={(event) => setManualName(event.target.value)} />
            </Field>
            <Field label="Section text">
              <textarea className={inputClass} rows={4} value={manualText} onChange={(event) => setManualText(event.target.value)} />
            </Field>
          </div>
          <div className="mt-4 flex justify-end">
            <Button type="button" variant="secondary" onClick={addManualSection}>
              <Plus className="h-4 w-4" />
              Add manual section
            </Button>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-semibold">Detected sections</h2>
              <p className="mt-1 text-sm text-slate-600">Review, edit, accept, reject, or rename sections before saving them into the manuscript editor.</p>
            </div>
            <Button type="button" onClick={saveAcceptedSections} disabled={isPending || detectedSections.length === 0} className="w-full sm:w-auto">
              Save accepted sections
            </Button>
          </div>
        </CardHeader>
        <CardBody>
          {intakeResult ? (
            <div className="mb-4 grid gap-3 rounded-md border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700 sm:grid-cols-3">
              <div><strong className="text-ink">Status:</strong> {intakeResult.status}</div>
              <div><strong className="text-ink">Format:</strong> {intakeResult.format}</div>
              <div><strong className="text-ink">Sections:</strong> {detectedSections.length}</div>
              {intakeResult.documentExtraction ? <div className="sm:col-span-3"><strong className="text-ink">File extraction:</strong> {intakeResult.documentExtraction.extractionStatus} via {intakeResult.documentExtraction.extractionMethod}</div> : null}
              <div><strong className="text-ink">High:</strong> {intakeResult.confidenceSummary?.High ?? 0}</div>
              <div><strong className="text-ink">Medium:</strong> {intakeResult.confidenceSummary?.Medium ?? 0}</div>
              <div><strong className="text-ink">Low:</strong> {intakeResult.confidenceSummary?.Low ?? 0}</div>
              <div className="sm:col-span-3"><strong className="text-ink">Citations:</strong> {intakeResult.citationMetadata?.inTextCitationCount ?? 0} pattern(s) detected as metadata only; needs verification.</div>
              {intakeResult.rawReferenceBlock ? <div className="sm:col-span-3"><strong className="text-ink">References:</strong> Raw reference block detected for future DOI lookup.</div> : null}
              {intakeResult.documentExtraction?.detectedHeadings.length ? <div className="sm:col-span-3"><strong className="text-ink">Detected headings:</strong> {intakeResult.documentExtraction.detectedHeadings.map((heading) => heading.text).join(", ")}</div> : null}
              {intakeResult.documentExtraction?.extractedText ? <div className="sm:col-span-3"><strong className="text-ink">Extracted text preview:</strong> {intakeResult.documentExtraction.extractedText.slice(0, 500)}{intakeResult.documentExtraction.extractedText.length > 500 ? "..." : ""}</div> : null}
              {intakeResult.expectedMissingSections?.length ? <div className="sm:col-span-3"><strong className="text-ink">Missing expected sections:</strong> {intakeResult.expectedMissingSections.map((section) => section.name).join(", ")}</div> : null}
              {intakeResult.warnings.map((warning) => <div key={warning} className="sm:col-span-3"><strong className="text-ink">Warning:</strong> {warning}</div>)}
            </div>
          ) : null}
          {detectedSections.length > 0 ? (
            <div className="mb-4 grid gap-3 rounded-lg border border-slate-200 bg-white p-3">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
                <Field label="Filter detected sections">
                  <select className={inputClass} value={sectionFilter} onChange={(event) => setSectionFilter(event.target.value)}>
                    {["All", "High confidence", "Medium confidence", "Low confidence", "Needs Review", "Custom sections", "Missing expected sections"].map((value) => <option key={value}>{value}</option>)}
                  </select>
                </Field>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="secondary" onClick={bulkAcceptHighConfidence}>Accept high confidence</Button>
                  <Button type="button" variant="secondary" onClick={markAllNeedsReview}>Mark all Needs Review</Button>
                  <Button type="button" variant="secondary" onClick={mergeSelected}>Merge selected</Button>
                  <Button type="button" variant="subtle" onClick={rejectSelected} disabled={selectedSectionIds.length === 0}>Reject selected</Button>
                </div>
              </div>
              <p className="text-sm text-slate-600">Outline order is preserved from the manuscript where possible. Missing expected sections are flags only; ScholaSeal does not generate their text.</p>
            </div>
          ) : null}
          {detectedSections.length === 0 ? (
            <EmptyState title="No detected manuscript sections yet" description="Upload or paste manuscript text, or add a section manually. DOCX/PDF extraction returns a safe not-configured notice in the MVP." />
          ) : (
            <div className="grid gap-4">
              {visibleSections.map((section) => (
                <div key={section.id} className="rounded-lg border border-slate-200 bg-white p-4">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <label className="flex items-center gap-2 text-sm font-medium text-slate-600">
                      <input
                        type="checkbox"
                        checked={selectedSectionIds.includes(section.id)}
                        onChange={(event) => setSelectedSectionIds(event.target.checked ? [...selectedSectionIds, section.id] : selectedSectionIds.filter((id) => id !== section.id))}
                      />
                      Select
                    </label>
                    <div className="grid flex-1 gap-3 sm:grid-cols-[0.4fr_1fr]">
                      <Field label="Section name">
                        <input className={inputClass} value={section.name} onChange={(event) => updateSection(section.id, { name: event.target.value })} />
                      </Field>
                      <Field label="Extracted text">
                        <textarea className={inputClass} rows={5} value={section.text} onChange={(event) => updateSection(section.id, { text: event.target.value })} />
                      </Field>
                    </div>
                    <div className="flex flex-wrap gap-2 lg:max-w-48">
                      <Badge tone={section.status === "Accepted" ? "good" : section.status === "Rejected" ? "danger" : "warn"}>{section.status}</Badge>
                      <Badge tone="info">{section.authorReviewStatus}</Badge>
                      <Badge tone="neutral">{section.confidence} confidence</Badge>
                      <Badge tone={section.normalizedSectionType === "Custom Section" ? "warn" : "info"}>{section.normalizedSectionType}</Badge>
                    </div>
                  </div>
                  <div className="mt-3 grid gap-2 rounded-md border border-slate-100 bg-slate-50 p-3 text-xs leading-5 text-slate-600 sm:grid-cols-2">
                    <div><strong className="text-ink">Original heading:</strong> {section.originalHeading || section.originalName || "None detected"}</div>
                    <div><strong className="text-ink">Order:</strong> {section.order}</div>
                    <div className="sm:col-span-2"><strong className="text-ink">Extraction basis:</strong> {section.extractionBasis}</div>
                    {section.warning ? <div className="sm:col-span-2"><strong className="text-ink">Warning:</strong> {section.warning}</div> : null}
                  </div>
                  <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:justify-end">
                    <Button type="button" variant="subtle" onClick={() => moveSection(section.id, -1)}>Move up</Button>
                    <Button type="button" variant="subtle" onClick={() => moveSection(section.id, 1)}>Move down</Button>
                    <Button type="button" variant="secondary" onClick={() => splitSection(section)}>Split</Button>
                    <Button type="button" variant="subtle" onClick={() => {
                      updateSection(section.id, { status: "Rejected" });
                      onAudit("section rejected", `${section.name} rejected from manuscript intake.`);
                    }}>Reject</Button>
                    <Button type="button" variant="secondary" onClick={() => {
                      updateSection(section.id, { status: "Pending Review" });
                      onAudit("section updated", `${section.name} returned to pending review.`);
                    }}>Needs review</Button>
                    <Button type="button" onClick={() => {
                      updateSection(section.id, { status: "Accepted", authorReviewStatus: "Needs Review" });
                      onAudit("section accepted", `${section.name} accepted for manuscript section save.`);
                    }}>Accept</Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}

function JournalFinderPanel({
  selectedRecord,
  onSelect
}: {
  selectedRecord?: JournalMetadataRecord;
  onSelect: (record: JournalMetadataRecord) => void;
}) {
  const [query, setQuery] = useState("");
  const [publisherFilter, setPublisherFilter] = useState("All publishers");
  const filteredRecords = useMemo(() => {
    const byQuery = searchJournalRecords(query);
    if (publisherFilter === "All publishers") return byQuery;
    return byQuery.filter((record) => record.publisherName === publisherFilter);
  }, [query, publisherFilter]);

  return (
    <div className="grid gap-5">
      <Notice title="Journal rules require author confirmation" tone="safety">
        Journal Finder stores publisher-level starter metadata with source URLs, last checked dates, and verification status. Do not submit without checking the current target journal author instructions.
      </Notice>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2 className="text-xl font-semibold">Journal Finder</h2>
              <p className="mt-1 text-sm text-slate-600">Search manually curated publisher starter records. Crossref, OpenAlex, and DOAJ lookup interfaces are prepared but not connected in the MVP.</p>
            </div>
            {selectedRecord ? (
              <Badge tone="warn">Selected: {selectedRecord.publisherName}</Badge>
            ) : (
              <Badge tone="neutral">Generic fallback active</Badge>
            )}
          </div>
        </CardHeader>
        <CardBody>
          <div className="grid gap-3 lg:grid-cols-[1fr_260px]">
            <Field label="Search journal or publisher metadata">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input className={cn(inputClass, "pl-9")} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search Elsevier, IEEE, PLOS, computer science, open science..." />
              </div>
            </Field>
            <Field label="Publisher">
              <select className={inputClass} value={publisherFilter} onChange={(event) => setPublisherFilter(event.target.value)}>
                <option>All publishers</option>
                {publisherRecords.map((publisher) => <option key={publisher.id}>{publisher.name}</option>)}
              </select>
            </Field>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <MetricCard label="Starter records" value={String(journalDatabaseRecords.length)} detail="Major publishers only" />
            <MetricCard label="Verification mode" value="Author confirm" detail="No rule is treated as automatically current" />
            <MetricCard label="Lookup providers" value="3 prepared" detail="Crossref, OpenAlex, DOAJ interfaces" />
          </div>
        </CardBody>
      </Card>

      <div className="grid gap-4">
        {filteredRecords.length === 0 ? (
          <EmptyState title="No journal metadata records found" description="Try another publisher, discipline, ISSN, or journal-name search. Generic journal profile fallback remains available." />
        ) : filteredRecords.map((record) => (
          <Card key={record.id}>
            <CardHeader>
              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-semibold text-ink">{record.name}</h3>
                    {selectedRecord?.id === record.id ? <Badge tone="good">Selected</Badge> : null}
                  </div>
                  <p className="mt-1 text-sm text-slate-600">{record.publisherName} - {record.discipline} - {record.category}</p>
                </div>
                <div className="flex flex-wrap gap-2 lg:justify-end">
                  <Badge tone={journalVerificationTone(record.verificationStatus)}>{record.verificationStatus}</Badge>
                  <Badge tone="info">{record.confidenceLevel} confidence</Badge>
                </div>
              </div>
            </CardHeader>
            <CardBody>
              <div className="grid gap-4 xl:grid-cols-[1fr_0.85fr]">
                <div>
                  <div className="grid gap-3 text-sm text-slate-700 sm:grid-cols-2">
                    <div><strong className="text-ink">ISSN:</strong> {record.issn ?? "Not stored in starter record"}</div>
                    <div><strong className="text-ink">eISSN:</strong> {record.eissn ?? "Not stored in starter record"}</div>
                    <div><strong className="text-ink">Last checked:</strong> {record.lastVerifiedDate}</div>
                    <div><strong className="text-ink">Author confirmation:</strong> Required before submission</div>
                  </div>
                  <div className="mt-4 grid gap-2 text-sm">
                    <a className="font-medium text-mineral underline-offset-4 hover:underline" href={record.authorGuidelinesUrl} target="_blank" rel="noreferrer">Author guidelines source</a>
                    <a className="font-medium text-mineral underline-offset-4 hover:underline" href={record.aiPolicyUrl} target="_blank" rel="noreferrer">AI policy source</a>
                  </div>
                  <div className="mt-4 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm leading-6 text-amber-900">
                    Needs author confirmation before submission. ScholaSeal does not claim these journal rules are current and does not predict acceptance.
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <h4 className="font-semibold text-ink">Requirement signals</h4>
                  <div className="mt-3 grid gap-2">
                    {record.requirements.slice(0, 6).map((requirement) => (
                      <div key={requirement.id} className="flex items-start justify-between gap-3 rounded-md bg-white p-2 text-sm">
                        <div>
                          <div className="font-medium text-ink">{requirement.requirementName}</div>
                          <div className="text-xs text-slate-500">Checked {requirement.lastCheckedDate}</div>
                        </div>
                        <Badge tone={requirement.applicability === "Required" ? "danger" : requirement.applicability === "Unknown" ? "neutral" : "warn"}>{requirement.applicability}</Badge>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-slate-600">{record.referenceStyleNote}</p>
                <Button type="button" onClick={() => onSelect(record)} className="w-full sm:w-auto">
                  <ClipboardCheck className="h-4 w-4" />
                  Use for compliance
                </Button>
              </div>
            </CardBody>
          </Card>
        ))}
      </div>
    </div>
  );
}

function SourceLibrary({
  projectId,
  sources,
  chunks,
  setSources,
  setChunks,
  onAudit,
  onSave,
  onEmbedSource,
  isSaving,
  startTransition,
  setStatusMessage,
  persistenceMode
}: {
  projectId: string;
  sources: SourceDocument[];
  chunks: DocumentChunk[];
  setSources: (sources: SourceDocument[]) => void;
  setChunks: (chunks: DocumentChunk[]) => void;
  onAudit: (action: string, details: string) => void;
  onSave: () => void;
  onEmbedSource: (sourceDocumentId: string) => void;
  isSaving: boolean;
  startTransition: React.TransitionStartFunction;
  setStatusMessage: (message: string | null) => void;
  persistenceMode: PersistenceMode;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [expandedSourceId, setExpandedSourceId] = useState<string | null>(null);
  const [chunkSize, setChunkSize] = useState(1200);
  const [overlap, setOverlap] = useState(120);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [draft, setDraft] = useState<Omit<SourceDocument, "id" | "createdAt" | "updatedAt">>({
    title: "",
    authors: "",
    year: "",
    doi: "",
    url: "",
    venue: "",
    sourceType: "Manual",
    verificationStatus: "Unverified",
    authorVerified: false,
    notes: "",
    ingestionStatus: "Registered",
    chunkCount: 0
  });

  const addSource = () => {
    const now = new Date().toISOString();
    const source: SourceDocument = {
      ...draft,
      id: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now
    };
    setSources([source, ...sources]);
    setDraft({
      title: "",
      authors: "",
      year: "",
      doi: "",
      url: "",
      venue: "",
      sourceType: "Manual",
      verificationStatus: "Unverified",
      authorVerified: false,
      notes: "",
      ingestionStatus: "Registered",
      chunkCount: 0
    });
    onAudit("source metadata added", "Manual source metadata row added for author verification.");
  };

  const updateSource = (id: string, patch: Partial<SourceDocument>) => {
    setSources(sources.map((source) => (source.id === id ? { ...source, ...patch, updatedAt: new Date().toISOString() } : source)));
  };

  const uploadSource = () => {
    const file = fileInputRef.current?.files?.[0];
    if (!file) {
      const message = "Choose a PDF, TXT, CSV, or Markdown/notes file before starting ingestion.";
      setUploadError(message);
      setStatusMessage(message);
      return;
    }

    if (isDocxUpload(file)) {
      const message = "DOCX extraction is not configured yet. Upload TXT, CSV, Markdown, or PDF metadata for now.";
      setUploadError(message);
      setStatusMessage(message);
      return;
    }

    const formData = new FormData();
    formData.set("file", file);
    formData.set("title", draft.title);
    formData.set("authors", draft.authors);
    formData.set("year", draft.year);
    formData.set("doi", draft.doi);
    formData.set("url", draft.url);
    formData.set("venue", draft.venue);
    formData.set("notes", draft.notes);
    formData.set("chunkSize", String(chunkSize));
    formData.set("overlap", String(overlap));

    startTransition(async () => {
      try {
        setUploadError(null);
        const result = await ingestSourceFileAction(projectId, formData);
        setStatusMessage(result.message);
        if (!result.ok) {
          setUploadError(result.message);
          onAudit("source ingestion failed", `${file.name} could not be ingested: ${result.message}`);
          return;
        }
        if (result.data) {
          const nextSource = result.data.source;
          const nextChunks = result.data.chunks;
          setSources([nextSource, ...sources.filter((source) => source.id !== nextSource.id)]);
          setChunks([...nextChunks, ...chunks.filter((chunk) => chunk.sourceDocumentId !== nextSource.id)]);
          onAudit("source ingestion run", `${file.name} processed with ${nextChunks.length} extracted chunks.`);
          if (fileInputRef.current) {
            fileInputRef.current.value = "";
          }
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown upload error";
        const safeMessage = `Source upload failed safely: ${message}. No research content was generated or submitted.`;
        setUploadError(safeMessage);
        setStatusMessage(safeMessage);
        onAudit("source ingestion failed", `${file.name} could not be ingested: ${safeMessage}`);
      }
    });
  };

  return (
    <div className="grid gap-5">
      <Notice title="Author verification required" tone="warning">
        Uploaded TXT, CSV, and Markdown/notes can be extracted and chunked for retrieval preparation. PDF metadata can be registered while extraction is gated. DOCX extraction is not configured yet. ScholaSeal will not fake extracted document text.
      </Notice>

      {uploadError ? (
        <Notice title="Source upload did not complete" tone="warning">
          {uploadError}
        </Notice>
      ) : null}

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-semibold">Upload and ingest source</h2>
              <p className="mt-1 text-sm text-slate-600">Register a file, extract text where supported, and create retrieval-ready chunks without generating claims.</p>
            </div>
            <Badge tone={persistenceMode === "supabase" ? "good" : "warn"}>{persistenceMode === "supabase" ? "Supabase storage" : "Demo local processing"}</Badge>
          </div>
        </CardHeader>
        <CardBody>
          <div className="grid gap-4 lg:grid-cols-[1fr_0.8fr]">
            <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4">
              <FileUp className="h-6 w-6 text-mineral" />
              <h3 className="mt-3 font-semibold text-ink">PDF metadata, TXT, CSV, Markdown, or notes</h3>
              <p className="mt-1 text-sm leading-6 text-slate-600">Text-based files are extracted and chunked. PDFs are uploaded/registered, then marked for review until PDF parsing is configured. DOCX files are rejected with a safe notice.</p>
              <input ref={fileInputRef} className="mt-4 block w-full text-sm text-slate-700 file:mr-4 file:rounded-md file:border-0 file:bg-ink file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white" type="file" accept=".pdf,.txt,.csv,.md,.markdown,.doc,.docx,text/plain,text/csv,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" />
            </div>
            <div className="grid gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Chunk size">
                  <input className={inputClass} type="number" min={300} max={4000} value={chunkSize} onChange={(event) => setChunkSize(Number(event.target.value))} />
                </Field>
                <Field label="Overlap">
                  <input className={inputClass} type="number" min={0} max={Math.floor(chunkSize / 2)} value={overlap} onChange={(event) => setOverlap(Number(event.target.value))} />
                </Field>
              </div>
              <Notice title="Responsible AI boundary" tone="safety">
                Ingestion prepares source-grounded chunks only. It does not infer conclusions, draft manuscript claims, or validate citations.
              </Notice>
              <Button type="button" onClick={uploadSource} disabled={isSaving} className="w-full">
                <Upload className="h-4 w-4" />
                {isSaving ? "Processing..." : "Upload and chunk source"}
              </Button>
            </div>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-semibold">Source library</h2>
              <p className="mt-1 text-sm text-slate-600">Add verified source metadata manually. Do not add invented papers, DOIs, URLs, or unsupported source details.</p>
            </div>
            <Button type="button" variant="secondary" onClick={onSave} disabled={isSaving} className="w-full sm:w-auto">
              {isSaving ? "Saving..." : persistenceMode === "supabase" ? "Save sources to Supabase" : "Save local changes"}
            </Button>
          </div>
        </CardHeader>
        <CardBody>
          <div className="grid gap-4 lg:grid-cols-2">
            <Field label="Title">
              <input className={inputClass} value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
            </Field>
            <Field label="Authors">
              <input className={inputClass} value={draft.authors} onChange={(event) => setDraft({ ...draft, authors: event.target.value })} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Year">
                <input className={inputClass} value={draft.year} onChange={(event) => setDraft({ ...draft, year: event.target.value })} />
              </Field>
              <Field label="DOI">
                <input className={inputClass} value={draft.doi} onChange={(event) => setDraft({ ...draft, doi: event.target.value })} />
              </Field>
            </div>
            <Field label="URL">
              <input className={inputClass} value={draft.url} onChange={(event) => setDraft({ ...draft, url: event.target.value })} />
            </Field>
            <Field label="Journal / conference">
              <input className={inputClass} value={draft.venue} onChange={(event) => setDraft({ ...draft, venue: event.target.value })} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Source type">
                <select className={inputClass} value={draft.sourceType} onChange={(event) => setDraft({ ...draft, sourceType: event.target.value as SourceType })}>
                  {["PDF", "Dataset", "Notes", "Web", "DOI", "Manual", "Manuscript Upload"].map((value) => <option key={value}>{value}</option>)}
                </select>
              </Field>
              <Field label="Verification status">
                <select className={inputClass} value={draft.verificationStatus} onChange={(event) => setDraft({ ...draft, verificationStatus: event.target.value as SourceVerificationStatus })}>
                  {["Unverified", "Needs Review", "Verified", "Rejected"].map((value) => <option key={value}>{value}</option>)}
                </select>
              </Field>
            </div>
            <Field label="Author verified">
              <select className={inputClass} value={draft.authorVerified ? "Yes" : "No"} onChange={(event) => setDraft({ ...draft, authorVerified: event.target.value === "Yes" })}>
                <option>Yes</option>
                <option>No</option>
              </select>
            </Field>
            <Field label="Notes">
              <textarea className={inputClass} rows={3} value={draft.notes} onChange={(event) => setDraft({ ...draft, notes: event.target.value })} />
            </Field>
          </div>
          <div className="mt-5 flex justify-end">
            <Button type="button" onClick={addSource} disabled={!draft.title.trim()}>
              <Plus className="h-4 w-4" />
              Add source metadata
            </Button>
          </div>
        </CardBody>
      </Card>

      {sources.length === 0 ? (
        <EmptyState title="No source metadata yet" description="Add author-verified source metadata manually. ScholaSeal will not create source records on your behalf." />
      ) : (
        <div className="grid gap-4">
          {sources.map((source) => (
            <Card key={source.id}>
              <CardHeader>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h3 className="text-lg font-semibold">{source.title || "Untitled source"}</h3>
                    <p className="mt-1 text-sm text-slate-600">{source.authors || "Authors not provided"}{source.year ? `, ${source.year}` : ""}</p>
                    <p className="mt-1 text-xs text-slate-500">{source.fileName ? `${source.fileName}${source.fileSize ? ` - ${formatFileSize(source.fileSize)}` : ""}` : "Manual metadata record"}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge tone="info">{source.sourceType}</Badge>
                    <Badge tone={ingestionTone(source.ingestionStatus)}>{source.ingestionStatus}</Badge>
                    <Badge tone={source.chunkCount > 0 ? "good" : "neutral"}>{source.chunkCount} chunks</Badge>
                    <Badge tone={source.verificationStatus === "Verified" ? "good" : source.verificationStatus === "Rejected" ? "danger" : "warn"}>{source.verificationStatus}</Badge>
                    {source.authorVerified ? <Badge tone="good">Author verified</Badge> : <Badge tone="warn">Author review needed</Badge>}
                  </div>
                </div>
              </CardHeader>
              <CardBody>
                <div className="grid gap-4 lg:grid-cols-2">
                  <Field label="DOI">
                    <input className={inputClass} value={source.doi} onChange={(event) => updateSource(source.id, { doi: event.target.value })} />
                  </Field>
                  <Field label="URL">
                    <input className={inputClass} value={source.url} onChange={(event) => updateSource(source.id, { url: event.target.value })} />
                  </Field>
                  <Field label="Journal / conference">
                    <input className={inputClass} value={source.venue} onChange={(event) => updateSource(source.id, { venue: event.target.value })} />
                  </Field>
                  <Field label="Notes">
                    <input className={inputClass} value={source.notes} onChange={(event) => updateSource(source.id, { notes: event.target.value })} />
                  </Field>
                </div>
                <div className="mt-4 grid gap-3 rounded-md border border-slate-200 bg-white p-3 text-sm text-slate-600 sm:grid-cols-3">
                  <div><strong className="text-ink">Last ingested:</strong> {source.lastIngestedAt ? formatDate(source.lastIngestedAt) : "Not ingested"}</div>
                  <div><strong className="text-ink">Storage:</strong> {source.storagePath ? "Supabase Storage" : persistenceMode === "supabase" ? "Not stored" : "Demo/local"}</div>
                  <div><strong className="text-ink">Embedding prep:</strong> {source.chunkCount > 0 ? "Ready for Phase 7" : "No chunks yet"}</div>
                </div>
                <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
                  <Button type="button" variant="secondary" onClick={() => onEmbedSource(source.id)} disabled={isSaving || chunks.filter((chunk) => chunk.sourceDocumentId === source.id).length === 0}>
                    <Network className="h-4 w-4" />
                    Embed source chunks
                  </Button>
                  <Button type="button" variant="secondary" onClick={() => setExpandedSourceId(expandedSourceId === source.id ? null : source.id)}>
                    <ChevronDown className={`h-4 w-4 transition ${expandedSourceId === source.id ? "rotate-180" : ""}`} />
                    {expandedSourceId === source.id ? "Hide chunks" : "View chunks"}
                  </Button>
                  <Button type="button" variant="subtle" onClick={() => {
                    setSources(sources.filter((item) => item.id !== source.id));
                    setChunks(chunks.filter((chunk) => chunk.sourceDocumentId !== source.id));
                  }}>Remove source</Button>
                </div>
                {expandedSourceId === source.id ? <DocumentChunksViewer chunks={chunks.filter((chunk) => chunk.sourceDocumentId === source.id)} /> : null}
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function DocumentChunksViewer({ chunks }: { chunks: DocumentChunk[] }) {
  if (chunks.length === 0) {
    return (
      <div className="mt-4">
        <EmptyState title="No chunks for this source" description="Text chunks appear after supported source extraction and chunking completes." />
      </div>
    );
  }

  return (
    <div className="mt-4 grid gap-3">
      {chunks.map((chunk) => (
        <div key={chunk.id} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2">
              <Badge tone="neutral">Chunk {chunk.chunkIndex + 1}</Badge>
              {chunk.pageNumber ? <Badge tone="info">Page {chunk.pageNumber}</Badge> : null}
              {chunk.sectionHeading ? <Badge tone="info">{chunk.sectionHeading}</Badge> : null}
              <Badge tone={chunk.embeddingStatus === "Embedded" ? "good" : chunk.embeddingStatus === "Failed" ? "danger" : "warn"}>{chunk.embeddingStatus}</Badge>
            </div>
            <span className="text-xs text-slate-500">{chunk.tokenCount ?? "Unknown"} estimated tokens</span>
          </div>
          <p className="mt-3 max-h-36 overflow-auto whitespace-pre-wrap text-sm leading-6 text-slate-700">{chunk.content}</p>
        </div>
      ))}
    </div>
  );
}

function ingestionTone(status: SourceIngestionStatus): "good" | "warn" | "danger" | "neutral" | "info" {
  if (status === "Chunked" || status === "Extracted" || status === "Uploaded") return "good";
  if (status === "Failed") return "danger";
  if (status === "Needs Review") return "warn";
  if (status === "Registered") return "info";
  return "neutral";
}

function formatFileSize(size: number) {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function isDocxUpload(file: File) {
  const name = file.name.toLowerCase();
  return name.endsWith(".docx") || name.endsWith(".doc") || file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
}

function describeManuscriptUpload(file?: File | null) {
  if (!file) return null;
  const sizeWarning = validateManuscriptUploadSize(file) ? undefined : `File exceeds the ${manuscriptUploadLimitLabel} Server Action upload limit. Choose a smaller file or paste extracted text manually.`;
  const name = file.name.toLowerCase();
  if (name.endsWith(".docx") || file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
    return { name: file.name, type: file.type || "DOCX", support: "DOCX extraction supported", warning: sizeWarning ?? "Extracts plain text and heading cues only; Word styling is not preserved." };
  }
  if (name.endsWith(".txt") || file.type.startsWith("text/plain")) {
    return { name: file.name, type: file.type || "TXT", support: "TXT extraction supported", warning: sizeWarning };
  }
  if (name.endsWith(".md") || name.endsWith(".markdown") || file.type.includes("markdown")) {
    return { name: file.name, type: file.type || "Markdown", support: "Markdown extraction supported", warning: sizeWarning ?? "Markdown headings are preserved as section cues." };
  }
  if (name.endsWith(".pdf") || file.type === "application/pdf") {
    return { name: file.name, type: file.type || "PDF", support: "PDF selectable text extraction supported", warning: sizeWarning ?? "Scanned/image-only PDFs are not OCR processed and may return no selectable text." };
  }
  if (name.endsWith(".doc") || file.type === "application/msword") {
    return { name: file.name, type: file.type || "DOC", support: "Unsupported", warning: sizeWarning ?? "Legacy DOC extraction is not supported. Upload DOCX/TXT/Markdown or paste extracted text manually." };
  }
  return { name: file.name, type: file.type || "Unknown", support: "Unsupported", warning: sizeWarning ?? "Unsupported file type. Paste extracted text manually or upload DOCX/TXT/Markdown/PDF." };
}

export function validateManuscriptUploadSize(file: Pick<File, "size">) {
  return file.size <= manuscriptUploadLimitBytes;
}

function mergeAcceptedSections(existing: ManuscriptSection[], accepted: DetectedManuscriptSection[]) {
  const converted = accepted.map((section) => ({
    id: crypto.randomUUID(),
    projectId: section.projectId,
    name: section.name.trim() || section.originalName,
    draftText: section.text,
    linkedEvidenceCount: 0,
    unsupportedClaimCount: 0,
    authorReviewStatus: "Needs Review" as ReviewStatus,
    lastUpdated: new Date().toISOString()
  }));
  const acceptedNames = new Set(converted.map((section) => section.name.toLowerCase()));
  return [
    ...existing.filter((section) => !acceptedNames.has(section.name.toLowerCase())),
    ...converted
  ];
}

function RagPipelinePanel({
  status,
  sourceCount,
  chunks,
  matches,
  contextPacket,
  onEmbedProject,
  onRunRetrieval,
  isPending,
  persistenceMode
}: {
  status: RagPipelineStatus;
  sourceCount: number;
  chunks: DocumentChunk[];
  matches: RetrievalMatch[];
  contextPacket: SourceGroundedContextPacket | null;
  onEmbedProject: () => void;
  onRunRetrieval: (query: string, method: "vector" | "keyword" | "hybrid") => void;
  isPending: boolean;
  persistenceMode: PersistenceMode;
}) {
  const [query, setQuery] = useState("");
  const [method, setMethod] = useState<"vector" | "keyword" | "hybrid">("hybrid");
  const rows = [
    ["Source ingestion", status.ingestionStatus, `${sourceCount} source records with upload/extraction status tracking.`],
    ["Chunking", status.chunkingStatus, `${status.chunkCount} document chunks prepared for Phase 7 embedding generation.`],
    ["Embeddings", status.embeddingStatus, `${status.embeddedChunkCount} embedded, ${status.unembeddedChunkCount} not started/pending/needs review, ${status.failedEmbeddingCount} failed.`],
    ["Retrieval", status.retrievalStatus, "Vector, keyword, and hybrid retrieval interfaces are present; generation is disabled."]
  ] as const;

  return (
    <div className="grid gap-5">
      <Notice title="LLM generation not enabled yet" tone="warning">
        Retrieval results are not manuscript claims. ScholaSeal does not generate manuscript text, citations, or narrative conclusions from RAG in Phase 7.
      </Notice>

      <div className="grid gap-4 md:grid-cols-4">
        <RagMetric label="Sources" value={sourceCount} />
        <RagMetric label="Chunks" value={status.chunkCount} />
        <RagMetric label="Embedded" value={status.embeddedChunkCount} />
        <RagMetric label="Failed embeddings" value={status.failedEmbeddingCount} />
      </div>

      <Card>
        <CardHeader>
          <h2 className="flex items-center gap-2 text-xl font-semibold"><Database className="h-5 w-5 text-mineral" /> RAG pipeline readiness</h2>
          <p className="mt-1 text-sm text-slate-600">Foundation status for ingestion, chunking, embeddings, and retrieval.</p>
        </CardHeader>
        <CardBody>
          <div className="grid gap-3">
            {rows.map(([label, value, detail]) => (
              <div key={label} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <h3 className="font-semibold text-ink">{label}</h3>
                  <Badge tone={value === "Completed" ? "good" : value === "Failed" ? "danger" : "warn"}>{value}</Badge>
                </div>
                <p className="mt-2 text-sm leading-6 text-slate-600">{detail}</p>
              </div>
            ))}
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-semibold">Embedding generation</h2>
              <p className="mt-1 text-sm text-slate-600">Generate vectors for stored chunks before vector retrieval. Demo mode uses deterministic mock embeddings.</p>
            </div>
            <Button type="button" onClick={onEmbedProject} disabled={isPending || chunks.length === 0} className="w-full sm:w-auto">
              <Network className="h-4 w-4" />
              {isPending ? "Working..." : "Embed all project chunks"}
            </Button>
          </div>
        </CardHeader>
        <CardBody>
          <div className="grid gap-3 sm:grid-cols-5">
            {(["Not started", "Pending", "Embedded", "Failed", "Needs Review"] as const).map((statusLabel) => (
              <div key={statusLabel} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{statusLabel}</p>
                <p className="mt-2 text-2xl font-semibold text-ink">{chunks.filter((chunk) => chunk.embeddingStatus === statusLabel).length}</p>
              </div>
            ))}
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold">Retrieval query</h2>
          <p className="mt-1 text-sm text-slate-600">Retrieve matching chunks for author review. Results are source excerpts only, not generated claims.</p>
        </CardHeader>
        <CardBody>
          <div className="grid gap-4 lg:grid-cols-[1fr_220px_auto]">
            <Field label="Research query">
              <input className={inputClass} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Enter a source-grounded research question or topic." />
            </Field>
            <Field label="Retrieval method">
              <select className={inputClass} value={method} onChange={(event) => setMethod(event.target.value as "vector" | "keyword" | "hybrid")}>
                <option value="hybrid">hybrid</option>
                <option value="vector">vector</option>
                <option value="keyword">keyword</option>
              </select>
            </Field>
            <div className="flex items-end">
              <Button type="button" onClick={() => onRunRetrieval(query, method)} disabled={isPending || !query.trim()} className="w-full">
                {isPending ? "Retrieving..." : "Run retrieval"}
              </Button>
            </div>
          </div>
          <Notice title="Author verification required" tone="safety" className="mt-4">
            Every retrieved excerpt must be checked against the original source before it informs manuscript drafting or citation decisions.
          </Notice>
        </CardBody>
      </Card>

      <RetrievalResults matches={matches} contextPacket={contextPacket} />

      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold">Last RAG run</h2>
        </CardHeader>
        <CardBody>
          {status.latestRun ? (
            <div className="grid gap-2 text-sm text-slate-700">
              <div><strong className="text-ink">Type:</strong> {status.latestRun.runType}</div>
              <div><strong className="text-ink">Status:</strong> {status.latestRun.status}</div>
              <div><strong className="text-ink">Message:</strong> {status.latestRun.message}</div>
              <div><strong className="text-ink">Updated:</strong> {formatDate(status.latestRun.updatedAt)}</div>
            </div>
          ) : (
            <EmptyState title="No RAG runs yet" description={persistenceMode === "supabase" ? "Ingestion and retrieval run records will appear here once configured." : "Demo mode has no persisted RAG run records."} />
          )}
        </CardBody>
      </Card>
    </div>
  );
}

function RetrievalResults({ matches, contextPacket }: { matches: RetrievalMatch[]; contextPacket: SourceGroundedContextPacket | null }) {
  return (
    <div className="grid gap-5">
      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold">Retrieval results</h2>
          <p className="mt-1 text-sm text-slate-600">Matching chunks are evidence candidates for author review, not manuscript claims.</p>
        </CardHeader>
        <CardBody>
          {matches.length === 0 ? (
            <EmptyState title="No retrieval results yet" description="Run a query after adding chunks. Vector retrieval works best after embeddings are generated." />
          ) : (
            <div className="grid gap-4">
              {matches.map((match) => (
                <div key={match.chunk.id} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <h3 className="font-semibold text-ink">{match.source.title || "Untitled source"}</h3>
                      <p className="mt-1 text-sm text-slate-600">{match.source.authors || "Authors not provided"}{match.source.year ? `, ${match.source.year}` : ""}</p>
                      <p className="mt-1 text-xs text-slate-500">{match.source.doi || match.source.url || "DOI/URL not provided"}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Badge tone="info">{match.matchType}</Badge>
                      <Badge tone="neutral">score {match.score.toFixed(3)}</Badge>
                      <Badge tone="warn">Author review required</Badge>
                    </div>
                  </div>
                  <p className="mt-3 whitespace-pre-wrap rounded-md border border-slate-200 bg-white p-3 text-sm leading-6 text-slate-700">{match.evidenceExcerpt}</p>
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold">Source-grounded context packet</h2>
          <p className="mt-1 text-sm text-slate-600">Inspectable retrieval payload for future RAG steps. LLM drafting is not enabled yet.</p>
        </CardHeader>
        <CardBody>
          {contextPacket ? (
            <div className="grid gap-4">
              <Notice title="Retrieval results are not manuscript claims" tone="warning">
                Context packets package excerpts for review. They do not create conclusions, citations, or manuscript language.
              </Notice>
              <div className="rounded-lg border border-slate-200 bg-slate-950 p-4 text-xs leading-6 text-slate-100">
                <pre className="max-h-80 overflow-auto whitespace-pre-wrap">{JSON.stringify({
                  query: contextPacket.query,
                  warnings: contextPacket.warnings,
                  matchCount: contextPacket.matches.length,
                  matches: contextPacket.matches.map((match) => ({
                    sourceTitle: match.source.title,
                    authors: match.source.authors,
                    year: match.source.year,
                    doiOrUrl: match.source.doi || match.source.url,
                    retrievalMethod: match.matchType,
                    score: Number(match.score.toFixed(4)),
                    excerpt: match.evidenceExcerpt
                  }))
                }, null, 2)}</pre>
              </div>
            </div>
          ) : (
            <EmptyState title="No context packet yet" description="Run retrieval to inspect the source-grounded context packet." />
          )}
        </CardBody>
      </Card>
    </div>
  );
}

function RagMetric({ label, value }: { label: string; value: number }) {
  return (
    <Card>
      <CardBody className="p-4 sm:p-5">
        <p className="text-sm text-slate-500">{label}</p>
        <p className="mt-2 text-3xl font-semibold text-ink">{value}</p>
      </CardBody>
    </Card>
  );
}

function deriveRagPipelineStatus(base: RagPipelineStatus, sources: SourceDocument[], chunks: DocumentChunk[]): RagPipelineStatus {
  const embeddedChunkCount = chunks.filter((chunk) => chunk.embeddingStatus === "Embedded").length;
  const failedEmbeddingCount = chunks.filter((chunk) => chunk.embeddingStatus === "Failed").length;
  const anyFailedSource = sources.some((source) => source.ingestionStatus === "Failed");
  const anyExtractedSource = sources.some((source) => source.ingestionStatus === "Extracted" || source.ingestionStatus === "Chunked");
  const anyChunkedSource = sources.some((source) => source.ingestionStatus === "Chunked") || chunks.length > 0;

  return {
    ...base,
    sourceCount: sources.length,
    chunkCount: chunks.length,
    embeddedChunkCount,
    unembeddedChunkCount: chunks.length - embeddedChunkCount - failedEmbeddingCount,
    failedEmbeddingCount,
    ingestionStatus: anyFailedSource ? "Failed" : anyExtractedSource ? "Completed" : sources.length > 0 ? "Queued" : base.ingestionStatus,
    chunkingStatus: anyChunkedSource ? "Completed" : anyFailedSource ? "Failed" : sources.length > 0 ? "Queued" : base.chunkingStatus,
    embeddingStatus: embeddedChunkCount > 0 ? "Completed" : failedEmbeddingCount > 0 ? "Failed" : chunks.length > 0 ? "Queued" : base.embeddingStatus
  };
}

function EvidenceAgentPanel({
  matches,
  contextPacket,
  proposals,
  rejected,
  onRun,
  onUpdate,
  onAccept,
  onReject
}: {
  matches: RetrievalMatch[];
  contextPacket: SourceGroundedContextPacket | null;
  proposals: EvidenceProposal[];
  rejected: Array<{ matchId: string; reason: string }>;
  onRun: () => void;
  onUpdate: (id: string, patch: Partial<EvidenceProposal>, audit?: boolean) => void;
  onAccept: (proposal: EvidenceProposal) => void;
  onReject: (proposal: EvidenceProposal) => void;
}) {
  return (
    <div className="grid gap-5">
      <Notice title="Evidence Agent suggestions are not manuscript claims until reviewed and approved by the author." tone="safety">
        The Evidence Agent only transforms retrieved chunks and source metadata into draft evidence rows. It does not draft manuscript sections, invent claims, or create citations.
      </Notice>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-semibold">Claim-to-source extraction</h2>
              <p className="mt-1 text-sm text-slate-600">Create draft evidence proposals from the current retrieval results or context packet.</p>
            </div>
            <Button type="button" onClick={onRun} disabled={matches.length === 0} className="w-full sm:w-auto">
              <Bot className="h-4 w-4" />
              Generate draft evidence proposals
            </Button>
          </div>
        </CardHeader>
        <CardBody>
          <div className="grid gap-3 sm:grid-cols-3">
            <Metric icon={<TableProperties className="h-4 w-4" />} label="Retrieved chunks" value={String(matches.length)} />
            <Metric icon={<ClipboardCheck className="h-4 w-4" />} label="Draft proposals" value={String(proposals.filter((proposal) => proposal.status === "Draft").length)} />
            <Metric icon={<AlertTriangle className="h-4 w-4" />} label="Rejected candidates" value={String(rejected.length)} />
          </div>
          {!contextPacket ? (
            <Notice title="Run retrieval first" tone="info" className="mt-4">
              Retrieval results from the RAG Pipeline provide the source-grounded excerpts used by this workflow.
            </Notice>
          ) : null}
        </CardBody>
      </Card>

      {rejected.length > 0 ? (
        <Card>
          <CardHeader>
            <h2 className="text-xl font-semibold">Rejected unsafe candidates</h2>
            <p className="mt-1 text-sm text-slate-600">These were not converted into evidence proposals.</p>
          </CardHeader>
          <CardBody>
            <div className="grid gap-3">
              {rejected.map((item) => (
                <div key={item.matchId} className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-900">
                  <strong>{item.matchId}:</strong> {item.reason}
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      ) : null}

      {proposals.length === 0 ? (
        <EmptyState title="No draft evidence proposals yet" description="Run retrieval in the RAG Pipeline, then generate draft evidence proposals for review." />
      ) : (
        <div className="grid gap-4">
          {proposals.map((proposal) => {
            const validation = validateEvidenceProposal(proposal);
            return (
              <Card key={proposal.id}>
                <CardHeader>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <h3 className="text-lg font-semibold">{proposal.sourceTitle || "Source metadata required"}</h3>
                      <p className="mt-1 text-sm text-slate-600">{proposal.authors || "Authors not provided"}{proposal.year ? `, ${proposal.year}` : ""}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Badge tone={proposal.status === "Accepted" ? "good" : proposal.status === "Rejected" ? "danger" : "warn"}>{proposal.status}</Badge>
                      <Badge tone={proposal.evidenceStrength === "Strong" ? "good" : proposal.evidenceStrength === "Weak" || proposal.evidenceStrength === "Unsupported" ? "warn" : "info"}>{proposal.evidenceStrength}</Badge>
                      <Badge tone="warn">Author verification required</Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardBody>
                  <div className="grid gap-4 lg:grid-cols-2">
                    <Field label="Proposed claim">
                      <textarea className={inputClass} rows={3} value={proposal.proposedClaim} onBlur={() => onUpdate(proposal.id, {}, true)} onChange={(event) => onUpdate(proposal.id, { proposedClaim: event.target.value })} />
                    </Field>
                    <Field label="Evidence excerpt">
                      <textarea className={inputClass} rows={3} value={proposal.evidenceExcerpt} onBlur={() => onUpdate(proposal.id, {}, true)} onChange={(event) => onUpdate(proposal.id, { evidenceExcerpt: event.target.value })} />
                    </Field>
                    <Field label="Source title">
                      <input className={inputClass} value={proposal.sourceTitle} onChange={(event) => onUpdate(proposal.id, { sourceTitle: event.target.value })} />
                    </Field>
                    <Field label="Authors">
                      <input className={inputClass} value={proposal.authors} onChange={(event) => onUpdate(proposal.id, { authors: event.target.value })} />
                    </Field>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label="Year">
                        <input className={inputClass} value={proposal.year} onChange={(event) => onUpdate(proposal.id, { year: event.target.value })} />
                      </Field>
                      <Field label="DOI/URL">
                        <input className={inputClass} value={proposal.doiOrUrl} onChange={(event) => onUpdate(proposal.id, { doiOrUrl: event.target.value })} />
                      </Field>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label="Evidence strength">
                        <select className={inputClass} value={proposal.evidenceStrength} onChange={(event) => onUpdate(proposal.id, { evidenceStrength: event.target.value as EvidenceProposal["evidenceStrength"] })}>
                          {["Strong", "Moderate", "Weak", "Unsupported"].map((value) => <option key={value}>{value}</option>)}
                        </select>
                      </Field>
                      <Field label="Claim type">
                        <select className={inputClass} value={proposal.claimType} onChange={(event) => onUpdate(proposal.id, { claimType: event.target.value as EvidenceProposal["claimType"] })}>
                          {["Direct evidence", "Inference", "Background", "Author's own result"].map((value) => <option key={value}>{value}</option>)}
                        </select>
                      </Field>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label="Retrieval source">
                        <select className={inputClass} value={proposal.retrievalSource} onChange={(event) => onUpdate(proposal.id, { retrievalSource: event.target.value as EvidenceProposal["retrievalSource"] })}>
                          {["RAG", "Uploaded PDF", "Dataset", "Manual"].map((value) => <option key={value}>{value}</option>)}
                        </select>
                      </Field>
                      <Field label="Author verified">
                        <select className={inputClass} value={proposal.authorVerified ? "Yes" : "No"} onChange={(event) => onUpdate(proposal.id, { authorVerified: event.target.value === "Yes", needsAuthorReview: event.target.value !== "Yes" })}>
                          <option>Yes</option>
                          <option>No</option>
                        </select>
                      </Field>
                    </div>
                    <Field label="Notes">
                      <textarea className={inputClass} rows={3} value={proposal.notes} onBlur={() => onUpdate(proposal.id, {}, true)} onChange={(event) => onUpdate(proposal.id, { notes: event.target.value })} />
                    </Field>
                  </div>

                  {validation.warnings.length > 0 ? (
                    <div className="mt-4 grid gap-2">
                      {validation.warnings.map((warning) => (
                        <Notice key={warning} title="Needs review" tone="warning">{warning}</Notice>
                      ))}
                    </div>
                  ) : null}
                  {!validation.valid ? (
                    <div className="mt-4 grid gap-2">
                      {validation.errors.map((error) => (
                        <Notice key={error} title="Cannot accept yet" tone="warning">{error}</Notice>
                      ))}
                    </div>
                  ) : null}

                  <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
                    <Button type="button" variant="subtle" onClick={() => onReject(proposal)} disabled={proposal.status === "Rejected" || proposal.status === "Accepted"}>Reject</Button>
                    <Button type="button" onClick={() => onAccept(proposal)} disabled={!validation.valid || proposal.status === "Accepted" || proposal.status === "Rejected"}>
                      Review complete: add to Evidence Matrix
                    </Button>
                  </div>
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function DraftingAgentPanel({
  project,
  outputs,
  evidenceItems,
  sourceDocuments,
  claimRiskScores,
  dataValidationResult,
  contradictionReview,
  onGenerate,
  onAccept,
  onEdit,
  onReject,
  isPending
}: {
  project: ManuscriptProject;
  outputs: DraftAgentOutput[];
  evidenceItems: EvidenceItem[];
  sourceDocuments: SourceDocument[];
  claimRiskScores: ClaimRiskScore[];
  dataValidationResult?: DataValidationResult;
  contradictionReview?: ContradictionReviewResult;
  onGenerate: (section: DraftSection, authorNotes: string) => void;
  onAccept: (output: DraftAgentOutput) => void;
  onEdit: (output: DraftAgentOutput, draftText: string) => void;
  onReject: (output: DraftAgentOutput) => void;
  isPending: boolean;
}) {
  const [section, setSection] = useState<DraftSection>("Abstract draft");
  const [authorNotes, setAuthorNotes] = useState("");
  const latest = outputs[0];
  const [editedText, setEditedText] = useState("");
  const readiness = evaluateDraftReadiness({
    project,
    section,
    evidenceItems,
    sourceDocuments,
    claimRiskScores,
    dataValidationResult,
    contradictionReview,
    authorNotes
  });
  const approvedCount = evidenceItems.filter((item) => item.claim.trim() && item.evidenceExcerpt.trim() && item.sourceTitle.trim() && item.authors.trim() && item.year.trim() && !item.needsAuthorReview).length;
  const usableCount = evidenceItems.filter((item) => item.claim.trim() && item.evidenceExcerpt.trim() && item.sourceTitle.trim() && item.authors.trim() && item.year.trim() && !item.needsAuthorReview && item.evidenceStrength !== "Unsupported").length;

  useEffect(() => {
    setEditedText(latest?.draftText ?? "");
  }, [latest?.id, latest?.draftText]);

  const previewText = editedText || latest?.draftText || "";

  return (
    <div className="grid gap-5">
      <Notice title="Evidence-grounded drafting only" tone="safety">
        ScholaSeal supports evidence-grounded drafting. It does not replace author judgement, expert review, journal policy checks, or peer review.
      </Notice>
      <Notice title="Draft text — author review required." tone="warning">
        Drafting Agent outputs are saved as Needs Review when provider-backed text is generated. Demo mode does not fake manuscript drafting text.
      </Notice>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-xl font-semibold"><Bot className="h-5 w-5 text-mineral" /> Drafting Agent</h2>
              <p className="mt-1 text-sm text-slate-600">Creates author-review draft text only from approved evidence, source metadata, project details, and author notes when a drafting provider is configured.</p>
            </div>
            <Button type="button" onClick={() => onGenerate(section, authorNotes)} disabled={isPending} className="w-full sm:w-auto">
              <Bot className="h-4 w-4" />
              {isPending ? "Evaluating..." : "Generate draft"}
            </Button>
          </div>
        </CardHeader>
        <CardBody>
          <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
            <Field label="Section selector">
              <select className={inputClass} value={section} onChange={(event) => setSection(event.target.value as DraftSection)}>
                {draftSections.map((value) => <option key={value}>{value}</option>)}
              </select>
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Metric icon={<CheckCircle2 className="h-4 w-4" />} label="Approved evidence" value={String(approvedCount)} />
              <Metric icon={<FileText className="h-4 w-4" />} label="Usable for drafting" value={String(usableCount)} />
            </div>
          </div>
          <Field label="Author notes">
            <textarea className={inputClass} rows={4} value={authorNotes} onChange={(event) => setAuthorNotes(event.target.value)} placeholder="Optional author notes for scope, emphasis, methods details, or limits. Do not add unsupported claims here." />
          </Field>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold">Evidence readiness checklist</h2>
          <p className="mt-1 text-sm text-slate-600">Readiness is deterministic and based on the selected section, evidence matrix, source metadata, claim risk, data validation, and contradiction review.</p>
        </CardHeader>
        <CardBody>
          <div className="grid gap-3 md:grid-cols-2">
            {readiness.map((item) => (
              <div key={item.id} className="rounded-md border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-ink">{item.label}</h3>
                    <p className="mt-1 text-sm leading-6 text-slate-600">{item.detail}</p>
                  </div>
                  <Badge tone={draftReadinessTone(item.status)}>{item.status}</Badge>
                </div>
              </div>
            ))}
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold">Draft preview</h2>
          <p className="mt-1 text-sm text-slate-600">Provider-backed draft text must include evidence IDs or source references internally and is never submission-ready.</p>
        </CardHeader>
        <CardBody>
          {latest ? (
            <div className="grid gap-4">
              <div className="flex flex-wrap gap-2">
                <Badge tone={latest.status === "Needs Review" || latest.status === "Edited" ? "warn" : latest.status === "Accepted" ? "good" : latest.status === "Rejected" || latest.status === "Refused" ? "danger" : "neutral"}>{latest.status}</Badge>
                <Badge tone={latest.providerStatus === "Configured" ? "good" : latest.providerStatus === "Error" ? "danger" : "warn"}>{latest.providerStatus}</Badge>
                <Badge tone="info">{latest.section}</Badge>
                <Badge tone="warn">{latest.label}</Badge>
              </div>
              <textarea className={inputClass} rows={12} value={previewText} onChange={(event) => setEditedText(event.target.value)} />
              <div className="grid gap-3 rounded-md border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
                <div><strong className="text-ink">Provider message:</strong> {latest.providerMessage}</div>
                <div><strong className="text-ink">Evidence IDs:</strong> {latest.evidenceIds.length > 0 ? latest.evidenceIds.join(", ") : "None"}</div>
                <div><strong className="text-ink">Source references:</strong> {latest.sourceReferences.length > 0 ? latest.sourceReferences.join(" | ") : "None"}</div>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                <Button type="button" variant="subtle" onClick={() => onReject(latest)} disabled={latest.status === "Rejected"}>Reject</Button>
                <Button type="button" variant="secondary" onClick={() => onEdit(latest, previewText)} disabled={!latest.draftText.trim() || latest.status === "Rejected"}>Save edits</Button>
                <Button type="button" onClick={() => onAccept({ ...latest, draftText: ensureDraftLabel(previewText) })} disabled={latest.status === "Refused" || latest.status === "Rejected" || latest.providerStatus !== "Configured"}>
                  Accept into Manuscript Sections
                </Button>
              </div>
            </div>
          ) : (
            <EmptyState title="No Drafting Agent output yet" description="Select a section and run the agent. Without a configured drafting provider, ScholaSeal will show readiness and a safe refusal instead of fake manuscript text." />
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold">Warnings panel</h2>
        </CardHeader>
        <CardBody>
          {latest?.warnings.length ? (
            <div className="grid gap-2">
              {latest.warnings.map((warning) => <Notice key={warning} title="Drafting caution" tone="warning">{warning}</Notice>)}
            </div>
          ) : (
            <EmptyState title="No draft warnings yet" description="Warnings appear for weak evidence, missing DOI/URL, high claim risk, data-validation risks, contradiction risks, unsupported evidence, or unverified evidence." />
          )}
        </CardBody>
      </Card>

      {outputs.length > 1 ? (
        <Card>
          <CardHeader>
            <h2 className="text-xl font-semibold">Recent draft outputs</h2>
          </CardHeader>
          <CardBody>
            <div className="grid gap-3">
              {outputs.slice(1, 6).map((output) => (
                <div key={output.id} className="rounded-md border border-slate-200 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-ink">{output.section}</span>
                    <span className="flex flex-wrap gap-2">
                      <Badge tone={output.status === "Accepted" ? "good" : output.status === "Refused" || output.status === "Rejected" ? "danger" : "warn"}>{output.status}</Badge>
                      <Badge tone="neutral">{formatDate(output.createdAt)}</Badge>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      ) : null}
    </div>
  );
}

function AiDisclosurePanel({
  projectId,
  disclosure,
  onSave,
  isSaving
}: {
  projectId: string;
  disclosure?: AiUseDisclosureRecord;
  onSave: (record: AiUseDisclosureRecord, auditAction?: "disclosure questionnaire completed" | "disclosure draft generated" | "disclosure approved" | "disclosure updated") => void;
  isSaving: boolean;
}) {
  const [answers, setAnswers] = useState<AiDisclosureAnswers>(disclosure?.answers ?? defaultAiDisclosureAnswers);
  const [status, setStatus] = useState<AiDisclosureStatus>(disclosure?.status ?? "Not Started");
  const [draftStatement, setDraftStatement] = useState(disclosure?.draftStatement ?? "");
  const generated = generateAiUseDisclosureStatement(answers);
  const selectedUses = getAiUseLabels(answers);
  const questionRows: Array<[keyof AiDisclosureAnswers, string]> = [
    ["literatureSearch", "Was AI used for literature search?"],
    ["sourceSummarisation", "Was AI used for source summarisation?"],
    ["evidenceExtraction", "Was AI used for evidence extraction?"],
    ["manuscriptDrafting", "Was AI used for manuscript drafting?"],
    ["languageEditing", "Was AI used for language editing?"],
    ["dataAnalysis", "Was AI used for data analysis?"],
    ["figuresTables", "Was AI used for figures/tables?"],
    ["humanReviewCompleted", "Was human review completed?"],
    ["outputsVerifiedByAuthor", "Were all AI-generated outputs verified by the author?"]
  ];

  const updateAnswer = (key: keyof AiDisclosureAnswers, value: boolean) => {
    const nextAnswers = { ...answers, [key]: value };
    setAnswers(nextAnswers);
    if (status === "Not Started") {
      setStatus(deriveAiDisclosureStatus(nextAnswers));
    }
  };

  const buildRecord = (nextStatus: AiDisclosureStatus, statement = draftStatement): AiUseDisclosureRecord => ({
    id: disclosure?.id ?? crypto.randomUUID(),
    projectId,
    userId: disclosure?.userId,
    status: nextStatus,
    answers,
    draftStatement: statement,
    warnings: generateAiUseDisclosureStatement(answers).warnings,
    createdAt: disclosure?.createdAt ?? new Date().toISOString(),
    updatedAt: new Date().toISOString()
  });

  const completeQuestionnaire = () => {
    const nextStatus = deriveAiDisclosureStatus(answers);
    setStatus(nextStatus);
    onSave(buildRecord(nextStatus), "disclosure questionnaire completed");
  };

  const generateDraft = () => {
    const nextStatus = deriveAiDisclosureStatus(answers);
    setDraftStatement(generated.statement);
    setStatus(nextStatus);
    onSave(buildRecord(nextStatus, generated.statement), "disclosure draft generated");
  };

  const saveUpdates = () => {
    onSave(buildRecord(status === "Not Started" ? deriveAiDisclosureStatus(answers) : status), "disclosure updated");
  };

  const approveDisclosure = () => {
    setStatus("Approved");
    onSave(buildRecord("Approved"), "disclosure approved");
  };

  return (
    <div className="grid gap-5">
      <Notice title="Responsible AI disclosure boundary" tone="safety">
        This disclosure must be reviewed by the author before submission. Check the target journal&apos;s current AI policy before submission. AI tools cannot replace author responsibility.
      </Notice>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-xl font-semibold"><Sparkles className="h-5 w-5 text-mineral" /> AI-Use Disclosure Engine</h2>
              <p className="mt-1 text-sm text-slate-600">Generate a draft disclosure only from the structured answers selected here. No journal-specific legal requirements are inferred.</p>
            </div>
            <Badge tone={status === "Approved" ? "good" : status === "Needs Review" ? "warn" : status === "Drafted" ? "info" : "neutral"}>{status}</Badge>
          </div>
        </CardHeader>
        <CardBody>
          <div className="grid gap-3">
            {questionRows.map(([key, label]) => (
              <label key={key} className="flex items-center justify-between gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm font-medium text-ink">
                <span>{label}</span>
                <select className={`${inputClass} w-28`} value={answers[key] ? "Yes" : "No"} onChange={(event) => updateAnswer(key, event.target.value === "Yes")}>
                  <option>Yes</option>
                  <option>No</option>
                </select>
              </label>
            ))}
          </div>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" onClick={completeQuestionnaire} disabled={isSaving}>Save questionnaire</Button>
            <Button type="button" onClick={generateDraft} disabled={isSaving}>Generate draft disclosure</Button>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold">Draft disclosure statement</h2>
          <p className="mt-1 text-sm text-slate-600">The draft below is generated from selected answers only and can be edited before approval.</p>
        </CardHeader>
        <CardBody>
          <div className="mb-4 flex flex-wrap gap-2">
            {selectedUses.length > 0 ? selectedUses.map((use) => <Badge key={use} tone="info">{use}</Badge>) : <Badge tone="neutral">No AI uses selected</Badge>}
            {answers.humanReviewCompleted ? <Badge tone="good">Human review completed</Badge> : <Badge tone="warn">Human review not complete</Badge>}
            {answers.outputsVerifiedByAuthor ? <Badge tone="good">Outputs verified</Badge> : <Badge tone="warn">Outputs not fully verified</Badge>}
          </div>
          <textarea
            className={`${inputClass} min-h-40`}
            value={draftStatement}
            onChange={(event) => {
              setDraftStatement(event.target.value);
              if (status === "Approved") setStatus("Needs Review");
            }}
            placeholder={generated.statement}
          />
          <div className="mt-4 grid gap-2">
            {generated.warnings.map((warning) => (
              <Notice key={warning} title="Responsible AI warning" tone="warning">{warning}</Notice>
            ))}
          </div>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" onClick={saveUpdates} disabled={isSaving || !draftStatement.trim()}>
              {isSaving ? "Saving..." : "Save disclosure"}
            </Button>
            <Button type="button" onClick={approveDisclosure} disabled={isSaving || !draftStatement.trim()}>
              Approve disclosure
            </Button>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}

function JournalCompliancePanel({
  profileId,
  selectedRecord,
  review,
  aiDisclosure,
  isPending,
  onProfileChange,
  onRun,
  onUpdateIssue
}: {
  profileId: string;
  selectedRecord?: JournalMetadataRecord;
  review?: JournalComplianceReview;
  aiDisclosure?: AiUseDisclosureRecord;
  isPending: boolean;
  onProfileChange: (profileId: string) => void;
  onRun: () => void;
  onUpdateIssue: (issueId: string, status: ComplianceStatus) => void;
}) {
  const missing = review?.issues.filter((issue) => issue.status === "Missing").length ?? 0;
  const needsReview = review?.issues.filter((issue) => issue.status === "Needs Review").length ?? 0;
  const complete = review?.issues.filter((issue) => issue.status === "Complete").length ?? 0;
  const notApplicable = review?.issues.filter((issue) => issue.status === "Not Applicable").length ?? 0;

  return (
    <div className="grid gap-5">
      <Notice title="Journal rules must be verified by the author" tone="safety">
        This deterministic review uses {selectedRecord ? "the selected Journal Finder record plus ScholaSeal profile mapping" : "ScholaSeal starter journal profiles"}. It does not invent journal rules and does not replace checking the current author instructions.
      </Notice>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2 className="text-xl font-semibold">Journal Compliance Agent</h2>
              <p className="mt-1 text-sm text-slate-600">Evaluate required sections, declarations, disclosure statements, references, captions, ethics, and supplementary material notes.</p>
              {selectedRecord ? (
                <p className="mt-2 text-sm text-amber-700">Selected journal record: {selectedRecord.name}. Source rules are marked {selectedRecord.verificationStatus}; author confirmation is required before submission.</p>
              ) : null}
            </div>
            <div className="grid w-full gap-3 sm:grid-cols-[1fr_auto] lg:w-auto">
              <Field label="Review profile">
                <select className={inputClass} value={profileId} onChange={(event) => onProfileChange(event.target.value)}>
                  {selectedRecord ? <option value={`journal-db-${selectedRecord.id}`}>{selectedRecord.name}</option> : null}
                  {journalProfiles.map((profile) => <option key={profile.id} value={profile.id}>{profile.name}</option>)}
                </select>
              </Field>
              <div className="flex items-end">
                <Button type="button" onClick={onRun} disabled={isPending} className="w-full">
                  <ClipboardCheck className="h-4 w-4" />
                  {isPending ? "Reviewing..." : "Run compliance review"}
                </Button>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardBody>
          <div className="grid gap-3 sm:grid-cols-4">
            <SeverityMetric label="Missing" value={missing} tone="danger" />
            <SeverityMetric label="Needs Review" value={needsReview} tone="warn" />
            <SeverityMetric label="Complete" value={complete} tone="neutral" />
            <SeverityMetric label="Not Applicable" value={notApplicable} tone="neutral" />
          </div>
          {review ? (
            <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={complianceTone(review.status)}>{review.status}</Badge>
                <Badge tone="info">{review.journalProfileName}</Badge>
                <span className="text-sm text-slate-500">Updated {formatDate(review.updatedAt)}</span>
              </div>
              <p className="mt-2 text-sm leading-6 text-slate-600">{review.summary}</p>
            </div>
          ) : (
            <Notice title="No compliance review yet" tone="info" className="mt-4">
              Run the Journal Compliance Agent to create a deterministic review from the selected starter journal profile.
            </Notice>
          )}
          <Notice title="AI disclosure linkage" tone={aiDisclosure?.status === "Approved" ? "safety" : "warning"} className="mt-4">
            AI-use disclosure status: {aiDisclosure?.status ?? "Not Started"}. The compliance review uses this project disclosure record only as a workflow signal; authors must check the target journal&apos;s current AI policy before submission.
          </Notice>
        </CardBody>
      </Card>

      {review ? (
        <Card>
          <CardHeader>
            <h2 className="text-xl font-semibold">Compliance findings</h2>
            <p className="mt-1 text-sm text-slate-600">Each finding is deterministic and profile-based. Mark items complete only after author review.</p>
          </CardHeader>
          <CardBody>
            <div className="grid gap-3">
              {review.issues.map((issue) => (
                <div key={issue.id} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div>
                      <h3 className="font-semibold text-ink">{issue.requirementName}</h3>
                      <p className="mt-1 text-sm leading-6 text-slate-600">{issue.explanation}</p>
                      <p className="mt-2 text-sm font-medium text-ink">{issue.recommendedAction}</p>
                      {issue.sourceUrl ? (
                        <p className="mt-2 text-xs leading-5 text-slate-500">
                          Source: <a className="text-mineral underline-offset-4 hover:underline" href={issue.sourceUrl} target="_blank" rel="noreferrer">{issue.sourceUrl}</a>
                          {issue.lastCheckedDate ? ` - checked ${issue.lastCheckedDate}` : ""} {issue.verificationStatus ? `- ${issue.verificationStatus}` : ""}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap gap-2 lg:justify-end">
                      <Badge tone={complianceTone(issue.status)}>{issue.status}</Badge>
                      <Badge tone={issue.severity === "High" ? "danger" : issue.severity === "Medium" ? "warn" : "neutral"}>{issue.severity}</Badge>
                    </div>
                  </div>
                  <div className="mt-4 grid gap-3 sm:grid-cols-[220px_1fr] sm:items-end">
                    <Field label="Resolution status">
                      <select className={inputClass} value={issue.status} onChange={(event) => onUpdateIssue(issue.id, event.target.value as ComplianceStatus)}>
                        {["Complete", "Missing", "Needs Review", "Not Applicable"].map((status) => <option key={status}>{status}</option>)}
                      </select>
                    </Field>
                    <p className="text-sm text-slate-500">
                      Profile source: {issue.profileSource}. {issue.resolved ? "Marked resolved." : "Author action still required."}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      ) : null}
    </div>
  );
}

function complianceTone(status: ComplianceStatus): "good" | "warn" | "danger" | "neutral" | "info" {
  if (status === "Complete") return "good";
  if (status === "Missing") return "danger";
  if (status === "Needs Review") return "warn";
  if (status === "Not Applicable") return "neutral";
  return "info";
}

function journalVerificationTone(status: JournalMetadataRecord["verificationStatus"]): "good" | "warn" | "danger" | "neutral" | "info" {
  if (status === "Verified") return "good";
  if (status === "Needs Author Confirmation") return "warn";
  if (status === "Outdated") return "danger";
  return "neutral";
}

function JournalChecklist({ items }: { items: ChecklistItem[] }) {
  return (
    <Card>
      <CardHeader>
        <h2 className="text-xl font-semibold">Journal checklist</h2>
        <p className="mt-1 text-sm text-slate-600">Starter profile requirements. Authors must verify against the current journal guide.</p>
      </CardHeader>
      <CardBody>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b text-slate-500">
              <tr><th className="py-2">Requirement</th><th>Status</th><th>Notes</th><th>Recommended action</th></tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className="border-b border-slate-100 align-top">
                  <td className="py-3 pr-4 font-medium">{item.requirementName}</td>
                  <td className="py-3 pr-4"><Badge tone={item.status === "Complete" ? "good" : item.status === "Missing" ? "danger" : "warn"}>{item.status}</Badge></td>
                  <td className="py-3 pr-4 text-slate-600">{item.notes}</td>
                  <td className="py-3 text-slate-600">{item.recommendedAction}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardBody>
    </Card>
  );
}

function EvidenceMatrix({
  items,
  claimRiskScores,
  setItems,
  onAudit,
  onSave,
  onScoreClaims,
  isSaving,
  persistenceMode
}: {
  items: EvidenceItem[];
  claimRiskScores: ClaimRiskScore[];
  setItems: (items: EvidenceItem[]) => void;
  onAudit: (action: string, details: string) => void;
  onSave: () => void;
  onScoreClaims: () => void;
  isSaving: boolean;
  persistenceMode: PersistenceMode;
}) {
  const [riskFilter, setRiskFilter] = useState<ClaimRiskLevel | "All">("All");
  const [sortMode, setSortMode] = useState<"Original order" | "Risk high to low" | "Risk low to high">("Original order");
  const riskByEvidenceId = useMemo(() => new Map(claimRiskScores.map((risk) => [risk.evidenceItemId, risk])), [claimRiskScores]);
  const displayedItems = useMemo(() => {
    const filtered = items.filter((item) => riskFilter === "All" || riskByEvidenceId.get(item.id)?.level === riskFilter);
    if (sortMode === "Risk high to low") {
      return [...filtered].sort((a, b) => (riskByEvidenceId.get(b.id)?.score ?? -1) - (riskByEvidenceId.get(a.id)?.score ?? -1));
    }
    if (sortMode === "Risk low to high") {
      return [...filtered].sort((a, b) => (riskByEvidenceId.get(a.id)?.score ?? 101) - (riskByEvidenceId.get(b.id)?.score ?? 101));
    }
    return filtered;
  }, [items, riskByEvidenceId, riskFilter, sortMode]);

  const update = (id: string, patch: Partial<EvidenceItem>) => setItems(items.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  const addRow = () => {
    setItems([...items, { id: crypto.randomUUID(), projectId: undefined, claim: "", sourceTitle: "", authors: "", year: "", doiOrUrl: "", evidenceExcerpt: "", evidenceStrength: "Unsupported", claimType: "Direct evidence", needsAuthorReview: true, notes: "" }]);
    onAudit("evidence item added", "Blank evidence row added for author verification.");
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold">Evidence matrix</h2>
            <p className="mt-1 text-sm text-slate-600">Add only author-verified sources. Blank rows stay visibly unsupported until evidence is supplied.</p>
          </div>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <Button type="button" variant="secondary" onClick={onScoreClaims} disabled={isSaving} className="w-full sm:w-auto">
              <Gauge className="h-4 w-4" />
              {isSaving ? "Scoring..." : "Refresh claim risks"}
            </Button>
            <Button type="button" variant="secondary" onClick={onSave} disabled={isSaving} className="w-full sm:w-auto">
              {isSaving ? "Saving..." : persistenceMode === "supabase" ? "Save to Supabase" : "Save local changes"}
            </Button>
            <Button type="button" onClick={addRow} className="w-full sm:w-auto"><Plus className="h-4 w-4" /> Add row</Button>
          </div>
        </div>
      </CardHeader>
      <CardBody>
        <Notice title="Claim Risk Score is deterministic guidance, not peer-review prediction" tone="warning" className="mb-5">
          Scores are based only on existing evidence metadata, author verification status, compliance signals, integrity issues, and reviewer-risk results. They do not generate claims or evaluate scientific truth.
        </Notice>
        {items.length === 0 ? (
          <EmptyState
            title="No evidence rows yet"
            description="Add a row when you have a verified source, excerpt, dataset, or author result to connect to a manuscript claim."
            action={<Button type="button" onClick={addRow}><Plus className="h-4 w-4" /> Add evidence row</Button>}
          />
        ) : (
          <div className="grid gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Claim risk filter">
                <select className={inputClass} value={riskFilter} onChange={(event) => setRiskFilter(event.target.value as ClaimRiskLevel | "All")}>
                  {["All", "Critical", "High", "Medium", "Low"].map((value) => <option key={value}>{value}</option>)}
                </select>
              </Field>
              <Field label="Sort">
                <select className={inputClass} value={sortMode} onChange={(event) => setSortMode(event.target.value as "Original order" | "Risk high to low" | "Risk low to high")}>
                  {["Original order", "Risk high to low", "Risk low to high"].map((value) => <option key={value}>{value}</option>)}
                </select>
              </Field>
            </div>

            {displayedItems.length === 0 ? (
              <EmptyState title="No evidence rows match this risk filter" description="Refresh claim risks or adjust the filter to view more evidence rows." />
            ) : displayedItems.map((item) => {
              const risk = riskByEvidenceId.get(item.id);
              const originalIndex = items.findIndex((row) => row.id === item.id);
              return (
              <div key={item.id} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-ink">Evidence row {originalIndex + 1}</span>
                    <Badge tone={item.evidenceStrength === "Strong" ? "good" : item.evidenceStrength === "Unsupported" ? "danger" : item.evidenceStrength === "Weak" ? "warn" : "info"}>
                      {item.evidenceStrength}
                    </Badge>
                    {item.needsAuthorReview ? <Badge tone="warn">Needs author review</Badge> : <Badge tone="good">Reviewed</Badge>}
                    {risk ? <Badge tone={claimRiskTone(risk.level)}>Claim risk: {risk.level} ({risk.score})</Badge> : <Badge tone="neutral">Claim risk not scored</Badge>}
                  </div>
                  <Button type="button" variant="subtle" onClick={() => setItems(items.filter((row) => row.id !== item.id))}>Delete</Button>
                </div>
                {risk ? (
                  <div className="mt-4 rounded-md border border-slate-200 bg-white p-3 text-sm leading-6 text-slate-700">
                    <div className="flex flex-wrap gap-2">
                      {risk.categories.map((category) => <Badge key={category} tone="info">{category}</Badge>)}
                    </div>
                    <p className="mt-2"><strong className="text-ink">Explanation:</strong> {risk.riskExplanation}</p>
                    <p className="mt-1"><strong className="text-ink">Evidence basis:</strong> {risk.evidenceBasis || "No deterministic risk basis recorded."}</p>
                    <p className="mt-1"><strong className="text-ink">Recommended author action:</strong> {risk.recommendedAuthorAction}</p>
                  </div>
                ) : null}
                <div className="mt-4 grid gap-4 lg:grid-cols-2">
                  <Field label="Claim">
                    <textarea className={inputClass} rows={3} value={item.claim} onChange={(event) => update(item.id, { claim: event.target.value })} placeholder="Enter an author-verified claim or leave blank." />
                  </Field>
                  <Field label="Evidence excerpt">
                    <textarea className={inputClass} rows={3} value={item.evidenceExcerpt} onChange={(event) => update(item.id, { evidenceExcerpt: event.target.value })} placeholder="Paste a short source excerpt. Do not invent evidence." />
                  </Field>
                  <Field label="Source title">
                    <input className={inputClass} value={item.sourceTitle} onChange={(event) => update(item.id, { sourceTitle: event.target.value })} />
                  </Field>
                  <Field label="Authors">
                    <input className={inputClass} value={item.authors} onChange={(event) => update(item.id, { authors: event.target.value })} />
                  </Field>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Year">
                      <input className={inputClass} value={item.year} onChange={(event) => update(item.id, { year: event.target.value })} />
                    </Field>
                    <Field label="DOI or URL">
                      <input className={inputClass} value={item.doiOrUrl} onChange={(event) => update(item.id, { doiOrUrl: event.target.value })} />
                    </Field>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Evidence strength">
                      <select className={inputClass} value={item.evidenceStrength} onChange={(event) => update(item.id, { evidenceStrength: event.target.value as EvidenceItem["evidenceStrength"] })}>{["Strong", "Moderate", "Weak", "Unsupported"].map((value) => <option key={value}>{value}</option>)}</select>
                    </Field>
                    <Field label="Claim type">
                      <select className={inputClass} value={item.claimType} onChange={(event) => update(item.id, { claimType: event.target.value as EvidenceItem["claimType"] })}>{["Direct evidence", "Inference", "Background", "Author's own result"].map((value) => <option key={value}>{value}</option>)}</select>
                    </Field>
                  </div>
                  <Field label="Needs author review">
                    <select className={inputClass} value={item.needsAuthorReview ? "Yes" : "No"} onChange={(event) => update(item.id, { needsAuthorReview: event.target.value === "Yes" })}><option>Yes</option><option>No</option></select>
                  </Field>
                  <Field label="Notes">
                    <input className={inputClass} value={item.notes} onChange={(event) => update(item.id, { notes: event.target.value })} />
                  </Field>
                </div>
              </div>
              );
            })}
          </div>
        )}
      </CardBody>
    </Card>
  );
}

function ClaimAuditPanel({
  issues,
  evidenceItems,
  manuscriptRiskScore
}: {
  issues: ClaimAuditIssue[];
  evidenceItems: EvidenceItem[];
  manuscriptRiskScore: ManuscriptRiskScore;
}) {
  const [severityFilter, setSeverityFilter] = useState<IssueSeverity | "All">("All");
  const visibleIssues = issues.filter((issue) => severityFilter === "All" || issue.severity === severityFilter);
  const priorityIssues = [...issues].sort((a, b) => severityRank(b.severity) - severityRank(a.severity)).slice(0, 5);
  const unsupportedCount = evidenceItems.filter((item) => item.claim.trim() && item.evidenceStrength === "Unsupported").length;
  const weakCount = evidenceItems.filter((item) => item.claim.trim() && item.evidenceStrength === "Weak").length;
  const missingMetadataCount = evidenceItems.filter((item) => item.claim.trim() && (!item.doiOrUrl.trim() || !item.sourceTitle.trim() || !item.authors.trim() || !item.year.trim())).length;

  return (
    <div className="grid gap-5">
      <Notice title="Claim Audit is deterministic guidance only" tone="warning">
        Claim Audit checks existing evidence rows for unsupported claims, weak evidence, missing source metadata, and author-review gaps. It does not generate claims or evaluate scientific truth.
      </Notice>
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-xl font-semibold"><FileCheck2 className="h-5 w-5 text-mineral" /> Claim Audit</h2>
              <p className="mt-1 text-sm text-slate-600">Manuscript claim-checking workflow powered by the CiteTrace evidence traceability engine.</p>
            </div>
            <Badge tone={riskLevelTone(manuscriptRiskScore.level)}>Manuscript risk: {manuscriptRiskScore.level} ({manuscriptRiskScore.score})</Badge>
          </div>
        </CardHeader>
        <CardBody>
          <div className="grid gap-3 sm:grid-cols-4">
            <SeverityMetric label="Unsupported" value={unsupportedCount} tone="danger" />
            <SeverityMetric label="Weak evidence" value={weakCount} tone="warn" />
            <SeverityMetric label="Missing metadata" value={missingMetadataCount} tone="warn" />
            <SeverityMetric label="Audit issues" value={issues.length} tone={issues.length > 0 ? "danger" : "neutral"} />
          </div>
          <div className="mt-5">
            <Field label="Severity filter">
              <select className={inputClass} value={severityFilter} onChange={(event) => setSeverityFilter(event.target.value as IssueSeverity | "All")}>
                {["All", "Critical", "High", "Medium", "Low"].map((value) => <option key={value}>{value}</option>)}
              </select>
            </Field>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold">Recommended fix queue</h2>
          <p className="mt-1 text-sm text-slate-600">Resolve these first before relying on the manuscript claim set.</p>
        </CardHeader>
        <CardBody>
          {priorityIssues.length === 0 ? (
            <EmptyState title="No priority fixes detected" description="Claim Audit found no deterministic priority issues. Author verification is still required before submission." />
          ) : (
            <ol className="grid list-decimal gap-3 pl-5 text-sm leading-6 text-slate-700">
              {priorityIssues.map((issue) => (
                <li key={`priority-${issue.id}`}>
                  <span className="font-semibold text-ink">{issue.issueTitle}:</span> {issue.recommendedFix}
                </li>
              ))}
            </ol>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold">Claim-level issues</h2>
          <p className="mt-1 text-sm text-slate-600">Recommended fixes are based only on the current Evidence Matrix fields.</p>
        </CardHeader>
        <CardBody>
          {visibleIssues.length === 0 ? (
            <EmptyState title="No claim audit issues match this filter" description={issues.length === 0 ? "No deterministic Claim Audit issues were found. Author verification is still required." : "Adjust the severity filter to view more issues."} />
          ) : (
            <div className="grid gap-3">
              {visibleIssues.sort((a, b) => severityRank(b.severity) - severityRank(a.severity)).map((issue) => (
                <article key={issue.id} className={cn("rounded-lg border p-4", issue.severity === "Critical" || issue.severity === "High" ? "border-red-200 bg-red-50/60" : issue.severity === "Medium" ? "border-amber-200 bg-amber-50/60" : "border-slate-200 bg-slate-50")}>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <h3 className="font-semibold text-ink">{issue.issueTitle}</h3>
                      <p className="mt-1 text-sm leading-6 text-slate-600">{issue.explanation}</p>
                    </div>
                    <Badge tone={issue.severity === "Critical" || issue.severity === "High" ? "danger" : issue.severity === "Medium" ? "warn" : "neutral"}>{issue.severity}</Badge>
                  </div>
                  <div className="mt-3 rounded-md border border-slate-200 bg-white p-3 text-sm leading-6 text-slate-700">
                    <div><strong className="text-ink">Claim:</strong> {issue.claimText}</div>
                    <div><strong className="text-ink">Recommended fix:</strong> {issue.recommendedFix}</div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}

function DataValidatorPanel({ result, onRun, isPending }: { result?: DataValidationResult; onRun: () => void; isPending: boolean }) {
  const [severityFilter, setSeverityFilter] = useState<IssueSeverity | "All">("All");
  const [statusFilter, setStatusFilter] = useState<DataValidationStatus | "All">("All");
  const items = result?.items.filter((item) => (
    (severityFilter === "All" || item.severity === severityFilter)
    && (statusFilter === "All" || item.validationStatus === statusFilter)
  )) ?? [];
  const actionItems = result?.items.filter((item) => item.validationStatus !== "Supported") ?? [];
  const groupedSeverities: IssueSeverity[] = ["Critical", "High", "Medium", "Low"];

  return (
    <div className="grid gap-5">
      <Notice title="Deterministic guidance only" tone="warning">
        This validator provides deterministic guidance only. It does not replace statistical review, expert judgement, or peer review.
      </Notice>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-xl font-semibold"><Database className="h-5 w-5 text-mineral" /> Data-to-Claim Validator</h2>
              <p className="mt-1 text-sm text-slate-600">Checks whether evidence claims and results/discussion statements are linked to existing data, source metadata, excerpts, author verification, and availability statements.</p>
            </div>
            <Button type="button" onClick={onRun} disabled={isPending} className="w-full sm:w-auto">
              <Database className="h-4 w-4" />
              {isPending ? "Validating..." : "Run data validation"}
            </Button>
          </div>
        </CardHeader>
        <CardBody>
          {result ? (
            <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-5 text-center">
                <p className="text-sm font-medium text-slate-500">Validation score</p>
                <p className={`mt-3 text-5xl font-semibold ${result.score < 50 ? "text-red-700" : result.score < 80 ? "text-amber-700" : "text-emerald-700"}`}>{result.score}</p>
                <p className="mt-1 text-sm text-slate-500">out of 100</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-5">
                <h3 className="font-semibold text-ink">Score explanation</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{result.scoreExplanation}</p>
                <p className="mt-3 text-xs text-slate-500">Last run {formatDate(result.createdAt)}</p>
              </div>
            </div>
          ) : (
            <EmptyState title="No data validation yet" description="Run the validator after adding source metadata, dataset-like sources, evidence rows, sections, claim risk scores, reproducibility review, and Evidence Passport data." />
          )}

          <div className="mt-5 grid gap-3 sm:grid-cols-4">
            <SeverityMetric label="Critical" value={result?.severitySummary.Critical ?? 0} tone="danger" />
            <SeverityMetric label="High" value={result?.severitySummary.High ?? 0} tone="danger" />
            <SeverityMetric label="Medium" value={result?.severitySummary.Medium ?? 0} tone="warn" />
            <SeverityMetric label="Low" value={result?.severitySummary.Low ?? 0} tone="neutral" />
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-5">
            {(["Supported", "Needs Review", "Unsupported", "Not Assessable", "Contradiction Risk"] as DataValidationStatus[]).map((status) => (
              <div key={status} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-600">{status}</span>
                  <Badge tone={dataStatusTone(status)}>{result?.statusSummary[status] ?? 0}</Badge>
                </div>
              </div>
            ))}
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold">Validation filters</h2>
        </CardHeader>
        <CardBody>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Severity">
              <select className={inputClass} value={severityFilter} onChange={(event) => setSeverityFilter(event.target.value as IssueSeverity | "All")}>
                {["All", "Critical", "High", "Medium", "Low"].map((value) => <option key={value}>{value}</option>)}
              </select>
            </Field>
            <Field label="Validation status">
              <select className={inputClass} value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as DataValidationStatus | "All")}>
                {["All", "Supported", "Needs Review", "Unsupported", "Not Assessable", "Contradiction Risk"].map((value) => <option key={value}>{value}</option>)}
              </select>
            </Field>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold">Issue cards by severity</h2>
          <p className="mt-1 text-sm text-slate-600">Each item is based only on existing evidence rows, dataset-like source metadata, manuscript text, claim risk scores, reproducibility review, passport, and audit events.</p>
        </CardHeader>
        <CardBody>
          {items.length === 0 ? (
            <EmptyState title="No matching validation items" description={result ? "Adjust filters or rerun validation after project updates." : "Run validation to generate deterministic data-to-claim items."} />
          ) : (
            <div className="grid gap-5">
              {groupedSeverities.map((severity) => {
                const severityItems = items.filter((item) => item.severity === severity);
                if (severityItems.length === 0) return null;
                return (
                  <div key={severity} className="grid gap-3">
                    <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">{severity}</h3>
                    {severityItems.map((item) => (
                      <div key={item.id} className="rounded-md border border-slate-200 p-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <h4 className="font-semibold text-ink">{item.claimText}</h4>
                            <p className="mt-1 text-sm leading-6 text-slate-600">{item.explanation}</p>
                          </div>
                          <div className="flex flex-wrap gap-2 sm:justify-end">
                            <Badge tone={dataStatusTone(item.validationStatus)}>{item.validationStatus}</Badge>
                            <Badge tone={item.severity === "Critical" || item.severity === "High" ? "danger" : item.severity === "Medium" ? "warn" : "neutral"}>{item.severity}</Badge>
                            <Badge tone={item.authorVerificationStatus === "Author verified" ? "good" : "warn"}>{item.authorVerificationStatus}</Badge>
                          </div>
                        </div>
                        <div className="mt-3 grid gap-2 rounded-md border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
                          <div><strong className="text-ink">Evidence basis:</strong> {item.evidenceBasis}</div>
                          <div><strong className="text-ink">Recommended action:</strong> {item.recommendedAuthorAction}</div>
                          {item.linkedDataset ? <div><strong className="text-ink">Linked dataset:</strong> {item.linkedDataset.title}</div> : null}
                          {item.linkedEvidence ? <div><strong className="text-ink">Linked evidence:</strong> {item.linkedEvidence.sourceTitle || item.linkedEvidence.id}</div> : null}
                          {item.manuscriptSection ? <div><strong className="text-ink">Section:</strong> {item.manuscriptSection}</div> : null}
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold">Claim-to-data traceability table</h2>
        </CardHeader>
        <CardBody>
          {result && result.items.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="py-2 pr-4">Claim</th>
                    <th className="py-2 pr-4">Evidence</th>
                    <th className="py-2 pr-4">Dataset/source</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 pr-4">Author review</th>
                    <th className="py-2">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {result.items.map((item) => (
                    <tr key={item.id} className="border-b border-slate-100 align-top">
                      <td className="max-w-sm py-3 pr-4 font-medium text-ink">{item.claimText}</td>
                      <td className="py-3 pr-4 text-slate-600">{item.linkedEvidence?.sourceTitle || item.linkedEvidence?.id || "No linked evidence"}</td>
                      <td className="py-3 pr-4 text-slate-600">{item.linkedDataset?.title || item.linkedSource?.title || "No linked dataset/source"}</td>
                      <td className="py-3 pr-4"><Badge tone={dataStatusTone(item.validationStatus)}>{item.validationStatus}</Badge></td>
                      <td className="py-3 pr-4"><Badge tone={item.authorVerificationStatus === "Author verified" ? "good" : "warn"}>{item.authorVerificationStatus}</Badge></td>
                      <td className="py-3 text-slate-600">{item.recommendedAuthorAction}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState title="No traceability rows yet" description="Run data validation to inspect claim-to-data support and unlinked dataset-like sources." />
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold">Recommended author action list</h2>
        </CardHeader>
        <CardBody>
          {actionItems.length > 0 ? (
            <ol className="grid list-decimal gap-2 pl-5 text-sm leading-6 text-slate-700">
              {actionItems.slice(0, 12).map((item) => <li key={`data-action-${item.id}`}>{item.recommendedAuthorAction}</li>)}
            </ol>
          ) : (
            <EmptyState title="No data-validation actions yet" description={result ? "No unresolved validation items were found by deterministic rules." : "Run validation to generate recommended actions."} />
          )}
        </CardBody>
      </Card>
    </div>
  );
}

function ContradictionsPanel({ review, onRun, isPending }: { review?: ContradictionReviewResult; onRun: () => void; isPending: boolean }) {
  const [severityFilter, setSeverityFilter] = useState<IssueSeverity | "All">("All");
  const [statusFilter, setStatusFilter] = useState<ContradictionStatus | "All">("All");
  const items = review?.items.filter((item) => (
    (severityFilter === "All" || item.severity === severityFilter)
    && (statusFilter === "All" || item.status === statusFilter)
  )) ?? [];
  const balanceItems = review?.items.filter((item) => item.status === "Needs Balance" || item.status === "Potential Contradiction" || item.status === "Weak Support") ?? [];
  const actionItems = review?.items.filter((item) => item.status !== "No Issue Detected") ?? [];
  const groupedSeverities: IssueSeverity[] = ["Critical", "High", "Medium", "Low"];

  return (
    <div className="grid gap-5">
      <Notice title="Deterministic contradiction-risk guidance only" tone="warning">
        This tool provides deterministic contradiction-risk guidance only. It does not replace expert literature review or peer review.
      </Notice>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-xl font-semibold"><AlertTriangle className="h-5 w-5 text-mineral" /> Contradictory Evidence Finder</h2>
              <p className="mt-1 text-sm text-slate-600">Flags claims that may need balancing because of weak evidence, single-source support, strong wording, cautionary excerpt language, incomplete metadata, or missing limitations discussion.</p>
            </div>
            <Button type="button" onClick={onRun} disabled={isPending} className="w-full sm:w-auto">
              <AlertTriangle className="h-4 w-4" />
              {isPending ? "Reviewing..." : "Run contradiction review"}
            </Button>
          </div>
        </CardHeader>
        <CardBody>
          {review ? (
            <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-5 text-center">
                <p className="text-sm font-medium text-slate-500">Contradiction-risk score</p>
                <p className={`mt-3 text-5xl font-semibold ${review.score < 50 ? "text-red-700" : review.score < 80 ? "text-amber-700" : "text-emerald-700"}`}>{review.score}</p>
                <p className="mt-1 text-sm text-slate-500">out of 100</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-5">
                <h3 className="font-semibold text-ink">Score explanation</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{review.scoreExplanation}</p>
                <p className="mt-3 text-xs text-slate-500">Last run {formatDate(review.createdAt)}</p>
              </div>
            </div>
          ) : (
            <EmptyState title="No contradiction-risk review yet" description="Run the finder after adding evidence rows, source records, chunks/retrieval context, Evidence Agent proposals, claim risk scores, data validation, and manuscript sections." />
          )}

          <div className="mt-5 grid gap-3 sm:grid-cols-4">
            <SeverityMetric label="Critical" value={review?.severitySummary.Critical ?? 0} tone="danger" />
            <SeverityMetric label="High" value={review?.severitySummary.High ?? 0} tone="danger" />
            <SeverityMetric label="Medium" value={review?.severitySummary.Medium ?? 0} tone="warn" />
            <SeverityMetric label="Low" value={review?.severitySummary.Low ?? 0} tone="neutral" />
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-5">
            {(["No Issue Detected", "Needs Balance", "Potential Contradiction", "Weak Support", "Not Assessable"] as ContradictionStatus[]).map((status) => (
              <div key={status} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-600">{status}</span>
                  <Badge tone={contradictionStatusTone(status)}>{review?.statusSummary[status] ?? 0}</Badge>
                </div>
              </div>
            ))}
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold">Review filters</h2>
        </CardHeader>
        <CardBody>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Severity">
              <select className={inputClass} value={severityFilter} onChange={(event) => setSeverityFilter(event.target.value as IssueSeverity | "All")}>
                {["All", "Critical", "High", "Medium", "Low"].map((value) => <option key={value}>{value}</option>)}
              </select>
            </Field>
            <Field label="Contradiction status">
              <select className={inputClass} value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as ContradictionStatus | "All")}>
                {["All", "No Issue Detected", "Needs Balance", "Potential Contradiction", "Weak Support", "Not Assessable"].map((value) => <option key={value}>{value}</option>)}
              </select>
            </Field>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold">Issue cards by severity</h2>
          <p className="mt-1 text-sm text-slate-600">These are deterministic risk signals from existing project data. No opposing evidence or reviewer comments are invented.</p>
        </CardHeader>
        <CardBody>
          {items.length === 0 ? (
            <EmptyState title="No matching contradiction-risk items" description={review ? "Adjust filters or rerun after project updates." : "Run the finder to generate deterministic contradiction-risk items."} />
          ) : (
            <div className="grid gap-5">
              {groupedSeverities.map((severity) => {
                const severityItems = items.filter((item) => item.severity === severity);
                if (severityItems.length === 0) return null;
                return (
                  <div key={severity} className="grid gap-3">
                    <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">{severity}</h3>
                    {severityItems.map((item) => (
                      <div key={item.id} className="rounded-md border border-slate-200 p-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <h4 className="font-semibold text-ink">{item.relatedClaim}</h4>
                            <p className="mt-1 text-sm leading-6 text-slate-600">{item.explanation}</p>
                          </div>
                          <div className="flex flex-wrap gap-2 sm:justify-end">
                            <Badge tone={contradictionStatusTone(item.status)}>{item.status}</Badge>
                            <Badge tone={item.severity === "Critical" || item.severity === "High" ? "danger" : item.severity === "Medium" ? "warn" : "neutral"}>{item.severity}</Badge>
                            <Badge tone={item.authorVerificationStatus === "Author verified" ? "good" : "warn"}>{item.authorVerificationStatus}</Badge>
                          </div>
                        </div>
                        <div className="mt-3 grid gap-2 rounded-md border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
                          <div><strong className="text-ink">Evidence basis:</strong> {item.evidenceBasis}</div>
                          <div><strong className="text-ink">Recommended action:</strong> {item.recommendedAuthorAction}</div>
                          {item.relatedSourceOrEvidence ? <div><strong className="text-ink">Related source/evidence:</strong> {item.relatedSourceOrEvidence.title}</div> : null}
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold">Claims needing balance</h2>
        </CardHeader>
        <CardBody>
          {balanceItems.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="py-2 pr-4">Claim</th>
                    <th className="py-2 pr-4">Source/evidence</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 pr-4">Severity</th>
                    <th className="py-2">Recommended action</th>
                  </tr>
                </thead>
                <tbody>
                  {balanceItems.map((item) => (
                    <tr key={item.id} className="border-b border-slate-100 align-top">
                      <td className="max-w-sm py-3 pr-4 font-medium text-ink">{item.relatedClaim}</td>
                      <td className="py-3 pr-4 text-slate-600">{item.relatedSourceOrEvidence?.title ?? "No linked source/evidence"}</td>
                      <td className="py-3 pr-4"><Badge tone={contradictionStatusTone(item.status)}>{item.status}</Badge></td>
                      <td className="py-3 pr-4"><Badge tone={item.severity === "Critical" || item.severity === "High" ? "danger" : item.severity === "Medium" ? "warn" : "neutral"}>{item.severity}</Badge></td>
                      <td className="py-3 text-slate-600">{item.recommendedAuthorAction}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState title="No balance table entries yet" description={review ? "No deterministic balance issues matched this review." : "Run contradiction review to populate this table."} />
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold">Recommended author actions</h2>
        </CardHeader>
        <CardBody>
          {actionItems.length > 0 ? (
            <ol className="grid list-decimal gap-2 pl-5 text-sm leading-6 text-slate-700">
              {actionItems.slice(0, 12).map((item) => <li key={`contradiction-action-${item.id}`}>{item.recommendedAuthorAction}</li>)}
            </ol>
          ) : (
            <EmptyState title="No contradiction-risk actions yet" description={review ? "No unresolved deterministic contradiction-risk items were found." : "Run contradiction review to generate recommended actions."} />
          )}
        </CardBody>
      </Card>
    </div>
  );
}

function SectionEditor({
  sections,
  setSections,
  onAudit,
  onSave,
  isSaving,
  persistenceMode
}: {
  sections: ManuscriptSection[];
  setSections: (sections: ManuscriptSection[]) => void;
  onAudit: (action: string, details: string) => void;
  onSave: () => void;
  isSaving: boolean;
  persistenceMode: PersistenceMode;
}) {
  const update = (id: string, patch: Partial<ManuscriptSection>) => {
    setSections(sections.map((section) => (section.id === id ? { ...section, ...patch, lastUpdated: new Date().toISOString() } : section)));
  };

  return (
    <div className="grid gap-5">
      <div className="flex justify-end">
        <Button type="button" variant="secondary" onClick={onSave} disabled={isSaving} className="w-full sm:w-auto">
          {isSaving ? "Saving..." : persistenceMode === "supabase" ? "Save sections to Supabase" : "Save local changes"}
        </Button>
      </div>
      {sections.map((section) => (
        <Card key={section.id}>
          <CardHeader>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-lg font-semibold">{section.name}</h2>
              <div className="flex w-full flex-wrap gap-2 sm:w-auto">
                <Badge>{section.linkedEvidenceCount} linked evidence</Badge>
                <Badge tone={section.unsupportedClaimCount > 0 ? "danger" : "good"}>{section.unsupportedClaimCount} unsupported</Badge>
                <select aria-label={`${section.name} author review status`} className={`${inputClass} sm:w-auto`} value={section.authorReviewStatus} onChange={(event) => update(section.id, { authorReviewStatus: event.target.value as ReviewStatus })}>
                  {["Not started", "Drafted", "Needs Review", "Approved"].map((status) => <option key={status}>{status}</option>)}
                </select>
              </div>
            </div>
          </CardHeader>
          <CardBody>
            <textarea
              className={`${inputClass} min-h-32`}
              value={section.draftText}
              onBlur={() => onAudit("section updated", `${section.name} edited in MVP workspace.`)}
              onChange={(event) => update(section.id, { draftText: event.target.value, authorReviewStatus: section.authorReviewStatus === "Not started" ? "Drafted" : section.authorReviewStatus })}
              placeholder="Add author-reviewed draft text. Link major claims to verified evidence before approval."
            />
            <p className="mt-2 text-xs text-slate-500">Last updated {formatDate(section.lastUpdated)}</p>
          </CardBody>
        </Card>
      ))}
    </div>
  );
}

function ReproducibilityPanel({ review, fieldProfile, onRun, isPending }: { review?: ReproducibilityReviewResult; fieldProfile: ReturnType<typeof getResearchFieldProfile>; onRun: () => void; isPending: boolean }) {
  const [severityFilter, setSeverityFilter] = useState<IssueSeverity | "All">("All");
  const [categoryFilter, setCategoryFilter] = useState<ReproducibilityCategory | "All">("All");
  const categories: Array<ReproducibilityCategory | "All"> = ["All", "Methods", "Data Sources", "Sample/Data Size", "Software/Tools", "Parameters/Settings", "Models/Assumptions", "Experimental Protocol", "Statistical Methods", "Code Availability", "Data Availability", "Uncertainty/Limitations", "Ethics/Approval", "Field Profile"];
  const issues = review?.issues.filter((issue) => (
    (severityFilter === "All" || issue.severity === severityFilter)
    && (categoryFilter === "All" || issue.category === categoryFilter)
  )) ?? [];
  const missingDetails = review?.checklist.filter((item) => item.status === "Missing Critical Detail" || item.status === "Needs Review") ?? [];

  return (
    <div className="grid gap-5">
      <Notice title="Author judgement required" tone="warning">
        This is deterministic reproducibility guidance, not peer-review prediction, a guarantee of reproducibility, or a publication guarantee.
      </Notice>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-xl font-semibold"><ClipboardCheck className="h-5 w-5 text-mineral" /> Methods Reproducibility Checker</h2>
              <p className="mt-1 text-sm text-slate-600">Rule-based review of methods, data sources, software/tools, parameters, assumptions, protocols, statistics, availability statements, ethics, and field-profile notes.</p>
            </div>
            <Button type="button" onClick={onRun} disabled={isPending} className="w-full sm:w-auto">
              <ClipboardCheck className="h-4 w-4" />
              {isPending ? "Checking..." : "Run reproducibility review"}
            </Button>
          </div>
        </CardHeader>
        <CardBody>
          {review ? (
            <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-5 text-center">
                <p className="text-sm font-medium text-slate-500">Reproducibility score</p>
                <p className={`mt-3 text-5xl font-semibold ${review.score < 50 ? "text-red-700" : review.score < 80 ? "text-amber-700" : "text-emerald-700"}`}>{review.score}</p>
                <p className="mt-1 text-sm text-slate-500">out of 100</p>
                <Badge tone={review.status === "Complete" ? "good" : review.status === "Missing Critical Detail" ? "danger" : review.status === "Needs Review" ? "warn" : "neutral"} className="mt-4">{review.status}</Badge>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-5">
                <h3 className="font-semibold text-ink">Score explanation</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{review.scoreExplanation}</p>
                <p className="mt-3 text-xs text-slate-500">Last run {formatDate(review.createdAt)}</p>
              </div>
            </div>
          ) : (
            <EmptyState title="No reproducibility review yet" description="Run the checker after adding methods, data availability, source library records, evidence rows, and integrity review results." />
          )}

          <div className="mt-5 grid gap-3 sm:grid-cols-4">
            <SeverityMetric label="Critical" value={review?.severitySummary.Critical ?? 0} tone="danger" />
            <SeverityMetric label="High" value={review?.severitySummary.High ?? 0} tone="danger" />
            <SeverityMetric label="Medium" value={review?.severitySummary.Medium ?? 0} tone="warn" />
            <SeverityMetric label="Low" value={review?.severitySummary.Low ?? 0} tone="neutral" />
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold">Missing-details checklist</h2>
          <p className="mt-1 text-sm text-slate-600">Checklist items are deterministic signals from existing project data. Not Applicable means the MVP did not detect that requirement as field-relevant.</p>
        </CardHeader>
        <CardBody>
          {review ? (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="py-2 pr-4">Requirement</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 pr-4">Severity</th>
                    <th className="py-2 pr-4">Evidence basis</th>
                    <th className="py-2">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {review.checklist.map((item) => (
                    <tr key={item.id} className="border-b border-slate-100 align-top">
                      <td className="py-3 pr-4 font-medium text-ink">{item.requirementName}</td>
                      <td className="py-3 pr-4"><Badge tone={reproStatusTone(item.status)}>{item.status}</Badge></td>
                      <td className="py-3 pr-4"><Badge tone={item.severity === "Critical" || item.severity === "High" ? "danger" : item.severity === "Medium" ? "warn" : "neutral"}>{item.severity}</Badge></td>
                      <td className="py-3 pr-4 text-slate-600">{item.evidenceBasis}</td>
                      <td className="py-3 text-slate-600">{item.recommendedAuthorAction}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState title="No checklist yet" description="Run the reproducibility review to create deterministic checklist results." />
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold">Field-profile-specific checks</h2>
          <p className="mt-1 text-sm text-slate-600">Current field profile: {fieldProfile.name}. These checks come from structured profile notes, not invented field rules.</p>
        </CardHeader>
        <CardBody>
          {review ? (
            <div className="grid gap-3">
              {review.fieldProfileChecks.map((item) => (
                <div key={item.id} className="rounded-md border border-slate-200 bg-slate-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold text-ink">{item.requirementName}</h3>
                    <Badge tone={reproStatusTone(item.status)}>{item.status}</Badge>
                  </div>
                  <p className="mt-2 text-sm text-slate-600">{item.evidenceBasis}</p>
                  <p className="mt-2 text-sm font-medium text-ink">{item.recommendedAuthorAction}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid gap-2">
              {fieldProfile.reproducibilityChecks.map((check) => <Badge key={check} tone="info" className="w-fit">{check}</Badge>)}
            </div>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold">Issue filters</h2>
        </CardHeader>
        <CardBody>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Severity">
              <select className={inputClass} value={severityFilter} onChange={(event) => setSeverityFilter(event.target.value as IssueSeverity | "All")}>
                {["All", "Critical", "High", "Medium", "Low"].map((value) => <option key={value}>{value}</option>)}
              </select>
            </Field>
            <Field label="Category">
              <select className={inputClass} value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value as ReproducibilityCategory | "All")}>
                {categories.map((value) => <option key={value}>{value}</option>)}
              </select>
            </Field>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold">Recommended author actions</h2>
          <p className="mt-1 text-sm text-slate-600">Actions are based only on missing or review-needed reproducibility details.</p>
        </CardHeader>
        <CardBody>
          {missingDetails.length > 0 ? (
            <ol className="grid list-decimal gap-2 pl-5 text-sm leading-6 text-slate-700">
              {missingDetails.slice(0, 12).map((item) => <li key={`action-${item.id}`}>{item.recommendedAuthorAction}</li>)}
            </ol>
          ) : (
            <EmptyState title="No recommended actions yet" description={review ? "No missing details matched the current deterministic review." : "Run the reproducibility review to generate action guidance."} />
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold">Reproducibility issues</h2>
        </CardHeader>
        <CardBody>
          {issues.length === 0 ? (
            <EmptyState title="No matching reproducibility issues" description={review ? "Adjust filters or rerun after project updates." : "Run the checker to create deterministic reproducibility issues."} />
          ) : (
            <div className="grid gap-3">
              {issues.map((issue) => (
                <div key={issue.id} className="rounded-md border border-slate-200 p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <h3 className="font-semibold text-ink">{issue.issueTitle}</h3>
                      <p className="mt-1 text-sm leading-6 text-slate-600">{issue.explanation}</p>
                    </div>
                    <div className="flex flex-wrap gap-2 sm:justify-end">
                      <Badge tone={issue.severity === "Critical" || issue.severity === "High" ? "danger" : issue.severity === "Medium" ? "warn" : "neutral"}>{issue.severity}</Badge>
                      <Badge tone="info">{issue.category}</Badge>
                    </div>
                  </div>
                  <div className="mt-3 grid gap-3 rounded-md border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
                    <div><strong className="text-ink">Evidence basis:</strong> {issue.evidenceBasis}</div>
                    <div><strong className="text-ink">Recommended author action:</strong> {issue.recommendedAuthorAction}</div>
                    {issue.relatedManuscriptSection ? <div><strong className="text-ink">Related section:</strong> {issue.relatedManuscriptSection}</div> : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}

function IntegrityReview({
  review,
  researchCategoryProfile,
  manuscriptRiskScore,
  onRun,
  isPending
}: {
  review: IntegrityReviewResult;
  researchCategoryProfile: ReturnType<typeof getResearchCategoryProfile>;
  manuscriptRiskScore: ManuscriptRiskScore;
  onRun: () => void;
  isPending: boolean;
}) {
  const [severityFilter, setSeverityFilter] = useState<IssueSeverity | "All">("All");
  const [categoryFilter, setCategoryFilter] = useState<IntegrityCategory | "All">("All");
  const issues = review.issues.filter((issue) => (
    (severityFilter === "All" || issue.severity === severityFilter)
    && (categoryFilter === "All" || issue.category === categoryFilter)
  ));
  const categories: Array<IntegrityCategory | "All"> = ["All", "Evidence", "Citation", "Journal Compliance", "Responsible AI", "Manuscript Completeness", "Auditability", "Author Review"];

  return (
    <div className="grid gap-5">
      <Notice title="Not a publication guarantee" tone="warning">
        This is a deterministic MVP integrity score, not a peer-review prediction, journal acceptance estimate, or publication guarantee.
      </Notice>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-xl font-semibold">Integrity Agent review</h2>
              <p className="mt-1 text-sm text-slate-600">Rule-based checks over evidence, citations, manuscript completeness, compliance, auditability, and author review.</p>
            </div>
            <Button type="button" onClick={onRun} disabled={isPending} className="w-full sm:w-auto">
              <ShieldCheck className="h-4 w-4" />
              {isPending ? "Reviewing..." : "Run integrity review"}
            </Button>
          </div>
        </CardHeader>
        <CardBody>
          <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-5 text-center">
              <p className="text-sm font-medium text-slate-500">Deterministic MVP score</p>
              <p className={`mt-3 text-5xl font-semibold ${review.score < 50 ? "text-red-700" : review.score < 80 ? "text-amber-700" : "text-emerald-700"}`}>{review.score}</p>
              <p className="mt-1 text-sm text-slate-500">out of 100</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <h3 className="font-semibold text-ink">Score explanation</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{review.scoreExplanation}</p>
              <p className="mt-3 text-xs text-slate-500">Last run {formatDate(review.createdAt)}</p>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-4">
            <SeverityMetric label="Critical" value={review.severitySummary.Critical} tone="danger" />
            <SeverityMetric label="High" value={review.severitySummary.High} tone="danger" />
            <SeverityMetric label="Medium" value={review.severitySummary.Medium} tone="warn" />
            <SeverityMetric label="Low" value={review.severitySummary.Low} tone="neutral" />
          </div>
          <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={riskLevelTone(manuscriptRiskScore.level)}>Manuscript Risk Score: {manuscriptRiskScore.score}/100</Badge>
              <Badge tone="info">{researchCategoryProfile.name}</Badge>
            </div>
            <p className="mt-2 text-sm leading-6 text-slate-600">{manuscriptRiskScore.explanation}</p>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold">Category-specific integrity risks</h2>
          <p className="mt-1 text-sm text-slate-600">Generic category-level risks only. ScholaSeal does not invent discipline-specific facts or journal rules.</p>
        </CardHeader>
        <CardBody>
          <div className="grid gap-3 md:grid-cols-2">
            {researchCategoryProfile.commonIntegrityRisks.map((risk) => (
              <div key={risk} className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm leading-6 text-amber-950">
                {risk}
              </div>
            ))}
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold">Reviewer-style category checks</h2>
        </CardHeader>
        <CardBody>
          <div className="grid gap-3">
            {researchCategoryProfile.reviewerStyleChecks.map((check) => (
              <div key={check} className="flex gap-3 rounded-md border border-slate-200 bg-slate-50 p-3 text-sm leading-6 text-slate-700">
                <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-mineral" />
                {check}
              </div>
            ))}
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold">Issue filters</h2>
        </CardHeader>
        <CardBody>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Severity">
              <select className={inputClass} value={severityFilter} onChange={(event) => setSeverityFilter(event.target.value as IssueSeverity | "All")}>
                {["All", "Critical", "High", "Medium", "Low"].map((value) => <option key={value}>{value}</option>)}
              </select>
            </Field>
            <Field label="Category">
              <select className={inputClass} value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value as IntegrityCategory | "All")}>
                {categories.map((value) => <option key={value}>{value}</option>)}
              </select>
            </Field>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold">Integrity issues</h2>
          <p className="mt-1 text-sm text-slate-600">Recommended actions are deterministic safeguards. Authors must verify all sources and statements.</p>
        </CardHeader>
        <CardBody>
          {issues.length === 0 ? (
            <EmptyState title="No matching deterministic issues" description="Adjust filters or rerun the review after making changes. Human source and journal review are still required." />
          ) : (
            <div className="grid gap-3">
              {issues.map((issue) => (
                <div key={issue.id} className="rounded-md border border-slate-200 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 font-semibold">
                      {issue.severity === "Critical" || issue.severity === "High" ? <AlertTriangle className="h-4 w-4 text-red-700" /> : <CheckCircle2 className="h-4 w-4 text-mineral" />}
                      {issue.issueTitle}
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      <Badge tone={issue.severity === "Critical" || issue.severity === "High" ? "danger" : issue.severity === "Medium" ? "warn" : "neutral"}>{issue.severity}</Badge>
                      <Badge tone="info">{issue.category}</Badge>
                    </div>
                  </div>
                  <p className="mt-2 text-sm text-slate-600">{issue.explanation}</p>
                  <p className="mt-2 text-sm font-medium text-ink">{issue.recommendedFix}</p>
                  {(issue.category === "Responsible AI" || issue.category === "Author Review") ? (
                    <Notice title="Author review warning" tone="safety" className="mt-3">
                      Do not submit or reuse this content until the author has reviewed the source, claim, and disclosure requirements.
                    </Notice>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}

function ReviewerRiskPanel({ review, onRun, isPending }: { review?: ReviewerRiskSimulationResult; onRun: () => void; isPending: boolean }) {
  const [severityFilter, setSeverityFilter] = useState<IssueSeverity | "All">("All");
  const [categoryFilter, setCategoryFilter] = useState<ReviewerRiskCategory | "All">("All");
  const categories: Array<ReviewerRiskCategory | "All"> = ["All", "Novelty risk", "Evidence support risk", "Citation coverage risk", "Methods/reproducibility risk", "Journal fit risk", "Ethics/compliance risk", "AI disclosure risk", "Data availability risk", "Overclaiming risk", "Weak discussion/limitations risk", "Reviewer 2 challenge risk"];
  const risks = review?.risks.filter((risk) => (
    (severityFilter === "All" || risk.severity === severityFilter)
    && (categoryFilter === "All" || risk.category === categoryFilter)
  )) ?? [];

  return (
    <div className="grid gap-5">
      <Notice title="Not a publication guarantee" tone="warning">
        Reviewer-readiness is deterministic MVP guidance only. It is not a peer-review prediction, reviewer simulation, journal acceptance estimate, or publication guarantee.
      </Notice>
      <Notice title="Author judgement required" tone="safety">
        These observations are rule-based checks from existing project data. Authors must decide which risks are relevant and verify journal, source, ethics, and disclosure requirements.
      </Notice>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-xl font-semibold"><AlertTriangle className="h-5 w-5 text-mineral" /> Reviewer Risk Simulation</h2>
              <p className="mt-1 text-sm text-slate-600">Deterministic risk observations across novelty, evidence, citations, methods, journal fit, compliance, AI disclosure, data availability, overclaiming, limitations, and reviewer challenge risk.</p>
            </div>
            <Button type="button" onClick={onRun} disabled={isPending} className="w-full sm:w-auto">
              <AlertTriangle className="h-4 w-4" />
              {isPending ? "Reviewing..." : "Run reviewer risk simulation"}
            </Button>
          </div>
        </CardHeader>
        <CardBody>
          {review ? (
            <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-5 text-center">
                <p className="text-sm font-medium text-slate-500">Reviewer-readiness score</p>
                <p className={`mt-3 text-5xl font-semibold ${review.score < 50 ? "text-red-700" : review.score < 80 ? "text-amber-700" : "text-emerald-700"}`}>{review.score}</p>
                <p className="mt-1 text-sm text-slate-500">out of 100</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-5">
                <h3 className="font-semibold text-ink">Score explanation</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{review.scoreExplanation}</p>
                <p className="mt-3 text-xs text-slate-500">Last run {formatDate(review.createdAt)}</p>
              </div>
            </div>
          ) : (
            <EmptyState title="No reviewer-risk simulation yet" description="Run the deterministic simulation after adding evidence, sections, disclosure, compliance, and integrity review data." />
          )}

          <div className="mt-5 grid gap-3 sm:grid-cols-4">
            <SeverityMetric label="Critical" value={review?.severitySummary.Critical ?? 0} tone="danger" />
            <SeverityMetric label="High" value={review?.severitySummary.High ?? 0} tone="danger" />
            <SeverityMetric label="Medium" value={review?.severitySummary.Medium ?? 0} tone="warn" />
            <SeverityMetric label="Low" value={review?.severitySummary.Low ?? 0} tone="neutral" />
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold">Risk filters</h2>
        </CardHeader>
        <CardBody>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Severity">
              <select className={inputClass} value={severityFilter} onChange={(event) => setSeverityFilter(event.target.value as IssueSeverity | "All")}>
                {["All", "Critical", "High", "Medium", "Low"].map((value) => <option key={value}>{value}</option>)}
              </select>
            </Field>
            <Field label="Category">
              <select className={inputClass} value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value as ReviewerRiskCategory | "All")}>
                {categories.map((value) => <option key={value}>{value}</option>)}
              </select>
            </Field>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold">Reviewer-risk observations</h2>
          <p className="mt-1 text-sm text-slate-600">Each item is based only on existing project data and deterministic MVP rules. No reviewer comments are invented.</p>
        </CardHeader>
        <CardBody>
          {risks.length === 0 ? (
            <EmptyState title="No matching reviewer-risk observations" description={review ? "Adjust filters or rerun after project updates." : "Run the simulation to generate deterministic reviewer-risk observations."} />
          ) : (
            <div className="grid gap-3">
              {risks.map((risk) => (
                <div key={risk.id} className="rounded-md border border-slate-200 p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <h3 className="font-semibold text-ink">{risk.riskTitle}</h3>
                      <p className="mt-1 text-sm leading-6 text-slate-600">{risk.explanation}</p>
                    </div>
                    <div className="flex flex-wrap gap-2 sm:justify-end">
                      <Badge tone={risk.severity === "Critical" || risk.severity === "High" ? "danger" : risk.severity === "Medium" ? "warn" : "neutral"}>{risk.severity}</Badge>
                      <Badge tone="info">{risk.category}</Badge>
                    </div>
                  </div>
                  <div className="mt-3 grid gap-3 rounded-md border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
                    <div><strong className="text-ink">Evidence basis:</strong> {risk.evidenceBasis}</div>
                    <div><strong className="text-ink">Recommended author action:</strong> {risk.recommendedAuthorAction}</div>
                    {risk.relatedSectionOrEvidenceId ? <div><strong className="text-ink">Related item:</strong> {risk.relatedSectionOrEvidenceId}</div> : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold">Recommended action list</h2>
        </CardHeader>
        <CardBody>
          {review && review.risks.length > 0 ? (
            <ol className="grid list-decimal gap-2 pl-5 text-sm leading-6 text-slate-700">
              {review.risks
                .filter((risk) => risk.severity === "Critical" || risk.severity === "High")
                .concat(review.risks.filter((risk) => risk.severity === "Medium").slice(0, 5))
                .slice(0, 10)
                .map((risk) => <li key={`action-${risk.id}`}>{risk.recommendedAuthorAction}</li>)}
            </ol>
          ) : (
            <EmptyState title="No recommended actions yet" description="Run the simulation to build a prioritized action list." />
          )}
        </CardBody>
      </Card>
    </div>
  );
}

function RejectionRiskPanel({ map, onRun, isPending }: { map?: RejectionRiskMapResult; onRun: () => void; isPending: boolean }) {
  const [severityFilter, setSeverityFilter] = useState<IssueSeverity | "All">("All");
  const [categoryFilter, setCategoryFilter] = useState<RejectionRiskCategory | "All">("All");
  const [statusFilter, setStatusFilter] = useState<RejectionRiskStatus | "All">("All");
  const categories: Array<RejectionRiskCategory | "All"> = [
    "All",
    "Journal scope mismatch",
    "Weak novelty statement",
    "Missing required sections",
    "Missing AI-use disclosure",
    "Missing data availability statement",
    "Missing declaration of competing interests",
    "Missing funding statement",
    "Missing ethics statement where applicable",
    "Weak or unsupported evidence",
    "High claim-risk concentration",
    "Poor source traceability",
    "Weak reproducibility",
    "Data-to-claim validation gaps",
    "Contradictory evidence not addressed",
    "Reviewer risk unresolved",
    "Incomplete Evidence Passport",
    "Incomplete Export Pack"
  ];
  const items = map?.items.filter((item) => (
    (severityFilter === "All" || item.severity === severityFilter)
    && (categoryFilter === "All" || item.riskCategory === categoryFilter)
    && (statusFilter === "All" || item.status === statusFilter)
  )) ?? [];
  const actionItems = map?.items
    .filter((item) => item.status === "Open" || item.status === "Needs Review")
    .sort((a, b) => severityRank(b.severity) - severityRank(a.severity)) ?? [];
  const groupedCategories = categories.filter((category): category is RejectionRiskCategory => category !== "All");

  return (
    <div className="grid gap-5">
      <Notice title="Pre-submission guidance only" tone="warning">
        ScholaSeal does not predict acceptance or guarantee publication.
      </Notice>
      <Notice title="Author verification required" tone="safety">
        Rejection Risk uses deterministic signals from existing project data only. It does not invent journal rules, reviewer comments, citations, sources, or research content.
      </Notice>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-xl font-semibold"><AlertTriangle className="h-5 w-5 text-mineral" /> Journal Rejection Risk Map</h2>
              <p className="mt-1 text-sm text-slate-600">Maps likely desk-rejection or reviewer-rejection risk signals across journal fit, compliance, evidence, reproducibility, claim risk, contradiction risk, passport readiness, and export readiness.</p>
            </div>
            <Button type="button" onClick={onRun} disabled={isPending} className="w-full sm:w-auto">
              <AlertTriangle className="h-4 w-4" />
              {isPending ? "Mapping..." : "Run rejection risk map"}
            </Button>
          </div>
        </CardHeader>
        <CardBody>
          {map ? (
            <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-5 text-center">
                <p className="text-sm font-medium text-slate-500">Rejection-risk score</p>
                <p className={`mt-3 text-5xl font-semibold ${map.score < 50 ? "text-red-700" : map.score < 80 ? "text-amber-700" : "text-emerald-700"}`}>{map.score}</p>
                <p className="mt-1 text-sm text-slate-500">out of 100</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-5">
                <h3 className="font-semibold text-ink">Score explanation</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{map.scoreExplanation}</p>
                <p className="mt-3 text-xs font-medium text-slate-500">Pre-submission risk guidance, not a publication or acceptance prediction.</p>
                <p className="mt-2 text-xs text-slate-500">Last run {formatDate(map.createdAt)}</p>
              </div>
            </div>
          ) : (
            <EmptyState title="No rejection-risk map yet" description="Run the map after updating compliance, integrity, reviewer risk, claim risk, reproducibility, data validation, contradiction review, Evidence Passport, and Export Pack status." />
          )}

          <div className="mt-5 grid gap-3 sm:grid-cols-4">
            <SeverityMetric label="Critical" value={map?.severitySummary.Critical ?? 0} tone="danger" />
            <SeverityMetric label="High" value={map?.severitySummary.High ?? 0} tone="danger" />
            <SeverityMetric label="Medium" value={map?.severitySummary.Medium ?? 0} tone="warn" />
            <SeverityMetric label="Low" value={map?.severitySummary.Low ?? 0} tone="neutral" />
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-4">
            {(["Open", "Needs Review", "Resolved", "Not Applicable"] as RejectionRiskStatus[]).map((status) => (
              <div key={status} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-600">{status}</span>
                  <Badge tone={rejectionRiskStatusTone(status)}>{map?.statusSummary[status] ?? 0}</Badge>
                </div>
              </div>
            ))}
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold">Risk filters</h2>
        </CardHeader>
        <CardBody>
          <div className="grid gap-4 lg:grid-cols-3">
            <Field label="Severity">
              <select className={inputClass} value={severityFilter} onChange={(event) => setSeverityFilter(event.target.value as IssueSeverity | "All")}>
                {["All", "Critical", "High", "Medium", "Low"].map((value) => <option key={value}>{value}</option>)}
              </select>
            </Field>
            <Field label="Category">
              <select className={inputClass} value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value as RejectionRiskCategory | "All")}>
                {categories.map((value) => <option key={value}>{value}</option>)}
              </select>
            </Field>
            <Field label="Status">
              <select className={inputClass} value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as RejectionRiskStatus | "All")}>
                {["All", "Open", "Needs Review", "Resolved", "Not Applicable"].map((value) => <option key={value}>{value}</option>)}
              </select>
            </Field>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold">Issue cards grouped by category</h2>
          <p className="mt-1 text-sm text-slate-600">Each item points to the workspace module where the author can inspect or fix the underlying data.</p>
        </CardHeader>
        <CardBody>
          {items.length === 0 ? (
            <EmptyState title="No matching rejection-risk items" description={map ? "Adjust filters or rerun after project updates." : "Run the risk map to generate deterministic pre-submission items."} />
          ) : (
            <div className="grid gap-5">
              {groupedCategories.map((category) => {
                const categoryItems = items.filter((item) => item.riskCategory === category);
                if (categoryItems.length === 0) return null;
                return (
                  <div key={category} className="grid gap-3">
                    <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">{category}</h3>
                    {categoryItems.map((item) => (
                      <div key={item.id} className="rounded-md border border-slate-200 p-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <h4 className="font-semibold text-ink">{item.riskTitle}</h4>
                            <p className="mt-1 text-sm leading-6 text-slate-600">{item.explanation}</p>
                          </div>
                          <div className="flex flex-wrap gap-2 sm:justify-end">
                            <Badge tone={item.severity === "Critical" || item.severity === "High" ? "danger" : item.severity === "Medium" ? "warn" : "neutral"}>{item.severity}</Badge>
                            <Badge tone={rejectionRiskStatusTone(item.status)}>{item.status}</Badge>
                            <Badge tone="info">{item.relatedWorkspaceModule}</Badge>
                          </div>
                        </div>
                        <div className="mt-3 grid gap-2 rounded-md border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
                          <div><strong className="text-ink">Evidence basis:</strong> {item.evidenceBasis}</div>
                          <div><strong className="text-ink">Recommended author action:</strong> {item.recommendedAuthorAction}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold">Recommended author action list</h2>
        </CardHeader>
        <CardBody>
          {actionItems.length > 0 ? (
            <ol className="grid list-decimal gap-2 pl-5 text-sm leading-6 text-slate-700">
              {actionItems.slice(0, 12).map((item) => (
                <li key={`rejection-risk-action-${item.id}`}>
                  <span className="font-medium text-ink">{item.relatedWorkspaceModule}:</span> {item.recommendedAuthorAction}
                </li>
              ))}
            </ol>
          ) : (
            <EmptyState title="No rejection-risk actions yet" description={map ? "No open or needs-review deterministic rejection-risk items were found." : "Run the map to build a prioritized action list."} />
          )}
        </CardBody>
      </Card>
    </div>
  );
}

function SeverityMetric({ label, value, tone }: { label: string; value: number; tone: "danger" | "warn" | "neutral" }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-600">{label}</span>
        <Badge tone={tone}>{value}</Badge>
      </div>
      <div className="mt-2 text-2xl font-semibold text-ink">{value}</div>
    </div>
  );
}

function EvidencePassportPanel({ passport, claimRiskScores, onGenerate, isPending }: { passport?: EvidencePassport; claimRiskScores: ClaimRiskScore[]; onGenerate: (audience: EvidencePassportAudience) => void; isPending: boolean }) {
  const [audience, setAudience] = useState<EvidencePassportAudience>(passport?.exportAudience ?? "Research integrity audit");
  const audiences: EvidencePassportAudience[] = ["Supervisor review", "Co-author review", "Journal preparation", "Research integrity audit"];
  const claimRiskSummary = passport?.claimRiskSummary ?? summarizeClaimRisks(claimRiskScores);
  const riskByEvidenceId = useMemo(() => new Map(claimRiskScores.map((risk) => [risk.evidenceItemId, risk])), [claimRiskScores]);

  return (
    <div className="grid gap-5">
      <Notice title="Deterministic MVP indicators only" tone="warning">
        Evidence Passport scores summarize traceability, author review, journal compliance, and audit readiness. They are not peer-review, journal acceptance, or publication predictions.
      </Notice>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-xl font-semibold"><FileArchive className="h-5 w-5 text-mineral" /> Evidence Passport</h2>
              <p className="mt-1 text-sm text-slate-600">Generate an export-ready evidence audit view for supervisors, co-authors, journal preparation, or research integrity review.</p>
            </div>
            <div className="grid w-full gap-3 sm:grid-cols-[1fr_auto] lg:w-auto">
              <Field label="Export-ready view">
                <select className={inputClass} value={audience} onChange={(event) => setAudience(event.target.value as EvidencePassportAudience)}>
                  {audiences.map((value) => <option key={value}>{value}</option>)}
                </select>
              </Field>
              <div className="flex items-end">
                <Button type="button" onClick={() => onGenerate(audience)} disabled={isPending} className="w-full">
                  <FileArchive className="h-4 w-4" />
                  {isPending ? "Generating..." : "Generate passport"}
                </Button>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardBody>
          {passport ? (
            <div className="grid gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={passportStatusTone(passport.status)}>{passport.status}</Badge>
                <Badge tone="info">{passport.exportAudience}</Badge>
                <span className="text-sm text-slate-500">Generated {formatDate(passport.generatedAt)}</span>
              </div>
              <p className="text-sm leading-6 text-slate-600">{passport.scoreExplanation}</p>
            </div>
          ) : (
            <EmptyState title="No Evidence Passport generated yet" description="Generate a deterministic passport after adding source metadata, evidence rows, compliance review, and integrity review results." />
          )}
        </CardBody>
      </Card>

      {passport ? (
        <>
          <div className="grid gap-4 md:grid-cols-5">
            <PassportScore label="Citation coverage" value={passport.scores.citationCoverage} />
            <PassportScore label="Author verification" value={passport.scores.authorVerificationCoverage} />
            <PassportScore label="Unsupported-claim safety" value={passport.scores.unsupportedClaimRisk} />
            <PassportScore label="Journal compliance" value={passport.scores.journalComplianceCompleteness} />
            <PassportScore label="Source traceability" value={passport.scores.sourceTraceabilityCompleteness} />
          </div>

          <Card>
            <CardHeader>
              <h2 className="flex items-center gap-2 text-xl font-semibold"><Gauge className="h-5 w-5 text-mineral" /> Claim risk summary</h2>
              <p className="mt-1 text-sm text-slate-600">Claim Risk Score is deterministic guidance, not peer-review prediction. Scores are derived from existing evidence, compliance, integrity, and reviewer-risk data only.</p>
            </CardHeader>
            <CardBody>
              <div className="grid gap-3 sm:grid-cols-5">
                <SeverityMetric label="Critical" value={claimRiskSummary.critical} tone="danger" />
                <SeverityMetric label="High" value={claimRiskSummary.high} tone="danger" />
                <SeverityMetric label="Medium" value={claimRiskSummary.medium} tone="warn" />
                <SeverityMetric label="Low" value={claimRiskSummary.low} tone="neutral" />
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <span className="text-sm font-medium text-slate-600">Average score</span>
                  <div className="mt-2 text-2xl font-semibold text-ink">{claimRiskSummary.averageScore}</div>
                </div>
              </div>
              {claimRiskSummary.highestRiskClaims.length > 0 ? (
                <div className="mt-5 grid gap-3">
                  {claimRiskSummary.highestRiskClaims.map((risk) => (
                    <div key={risk.evidenceItemId} className="rounded-md border border-slate-200 bg-white p-3 text-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <strong className="text-ink">{risk.claimText || "Claim text missing"}</strong>
                        <Badge tone={claimRiskTone(risk.level)}>{risk.level} ({risk.score})</Badge>
                      </div>
                      <p className="mt-2 text-slate-600">{risk.categories.length > 0 ? risk.categories.join(", ") : "No high-risk category recorded."}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState title="No claim risk scores attached" description="Refresh Claim Risk Score in the Evidence Matrix, then regenerate the Evidence Passport to attach the latest summary." />
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-xl font-semibold">Passport summary</h2>
              <p className="mt-1 text-sm text-slate-600">Project, journal, field, source, proposal, compliance, integrity, and audit coverage for the selected review audience.</p>
            </CardHeader>
            <CardBody>
              <div className="grid gap-4 lg:grid-cols-2">
                <SummaryBlock title="Project">
                  <div>Title: {passport.projectDetails.title}</div>
                  <div>Research field: {passport.researchFieldProfileName}</div>
                  <div>Article type: {passport.projectDetails.articleType}</div>
                  <div>Journal profile: {passport.journalProfileName}</div>
                </SummaryBlock>
                <SummaryBlock title="Sources and chunks">
                  <div>Total sources: {passport.sourceSummary.totalSources}</div>
                  <div>Verified sources: {passport.sourceSummary.verifiedSources}</div>
                  <div>Sources needing review: {passport.sourceSummary.sourcesNeedingReview}</div>
                  <div>Document chunks: {passport.sourceSummary.chunkCount}</div>
                </SummaryBlock>
                <SummaryBlock title="Evidence Agent proposals">
                  <div>Accepted: {passport.proposalSummary.accepted}</div>
                  <div>Rejected: {passport.proposalSummary.rejected}</div>
                  <div>Draft: {passport.proposalSummary.draft}</div>
                </SummaryBlock>
                <SummaryBlock title="Reviews and audit">
                  <div>Compliance: {passport.complianceSummary.status} ({passport.complianceSummary.unresolvedIssueCount} unresolved)</div>
                  <div>AI disclosure: {passport.aiDisclosureSummary.status}</div>
                  <div>AI uses: {passport.aiDisclosureSummary.usedFor.length > 0 ? passport.aiDisclosureSummary.usedFor.join(", ") : "None reported"}</div>
                  <div>Integrity issues: {passport.integritySummary.issueCount}</div>
                  <div>Critical/high issues: {passport.integritySummary.criticalOrHighIssueCount}</div>
                  <div>Audit events: {passport.auditLogSummary.eventCount}</div>
                </SummaryBlock>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-xl font-semibold">Claim-to-source traceability</h2>
              <p className="mt-1 text-sm text-slate-600">Every row remains visible with citation coverage, excerpt, evidence strength, retrieval source, and author verification status.</p>
            </CardHeader>
            <CardBody>
              {passport.evidenceRows.length === 0 ? (
                <EmptyState title="No evidence rows in passport" description="Evidence rows appear here after the Evidence Matrix contains author-entered or accepted evidence items." />
              ) : (
                <div className="grid gap-4">
                  {passport.evidenceRows.map((row) => {
                    const risk = riskByEvidenceId.get(row.id);
                    return (
                      <div key={row.id} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <h3 className="font-semibold text-ink">{row.claim || "Claim not provided"}</h3>
                            <p className="mt-1 text-sm text-slate-600">{row.sourceTitle || "Source title missing"}{row.authors ? ` - ${row.authors}` : ""}{row.year ? `, ${row.year}` : ""}</p>
                            <p className="mt-1 text-xs text-slate-500">{row.doiOrUrl || "DOI/URL missing"}</p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <Badge tone={row.evidenceStrength === "Unsupported" ? "danger" : row.evidenceStrength === "Weak" ? "warn" : "good"}>{row.evidenceStrength}</Badge>
                            <Badge tone={row.authorVerified ? "good" : "warn"}>{row.reviewStatus}</Badge>
                            <Badge tone="info">{row.retrievalSource}</Badge>
                            {risk ? <Badge tone={claimRiskTone(risk.level)}>Claim risk: {risk.level} ({risk.score})</Badge> : <Badge tone="neutral">Claim risk not scored</Badge>}
                          </div>
                        </div>
                        <p className="mt-3 whitespace-pre-wrap rounded-md border border-slate-200 bg-white p-3 text-sm leading-6 text-slate-700">{row.evidenceExcerpt || "Evidence excerpt missing."}</p>
                        <p className="mt-2 text-sm text-slate-600">Claim type: {row.claimType}. Notes: {row.notes || "No notes provided."}</p>
                        {risk ? (
                          <div className="mt-3 rounded-md border border-slate-200 bg-white p-3 text-sm leading-6 text-slate-700">
                            <div><strong className="text-ink">Risk explanation:</strong> {risk.riskExplanation}</div>
                            <div><strong className="text-ink">Evidence basis:</strong> {risk.evidenceBasis || "No deterministic risk basis recorded."}</div>
                            <div><strong className="text-ink">Recommended author action:</strong> {risk.recommendedAuthorAction}</div>
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-xl font-semibold">Warnings and context packets</h2>
            </CardHeader>
            <CardBody>
              <div className="grid gap-4 lg:grid-cols-2">
                <div className="grid gap-2">
                  {passport.warnings.length === 0 ? (
                    <Notice title="No deterministic passport warnings" tone="safety">Human source verification and journal-rule review are still required before submission.</Notice>
                  ) : passport.warnings.map((warning) => (
                    <Notice key={warning} title="Passport warning" tone="warning">{warning}</Notice>
                  ))}
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                  <h3 className="font-semibold text-ink">Retrieved context packets</h3>
                  {passport.contextPacketSummaries.length === 0 ? (
                    <p className="mt-2 text-slate-600">No retrieval context packet was attached to this passport.</p>
                  ) : passport.contextPacketSummaries.map((packet) => (
                    <div key={`${packet.query}-${packet.generatedAt}`} className="mt-3">
                      <div><strong>Query:</strong> {packet.query}</div>
                      <div><strong>Matches:</strong> {packet.matchCount}</div>
                      <div><strong>Generated:</strong> {formatDate(packet.generatedAt)}</div>
                      {packet.warnings.length > 0 ? <div><strong>Warnings:</strong> {packet.warnings.join(" ")}</div> : null}
                    </div>
                  ))}
                </div>
              </div>
            </CardBody>
          </Card>
        </>
      ) : null}
    </div>
  );
}

function PassportScore({ label, value }: { label: string; value: number }) {
  return (
    <Card>
      <CardBody className="p-4">
        <p className="text-sm text-slate-500">{label}</p>
        <p className={`mt-2 text-3xl font-semibold ${value < 70 ? "text-red-700" : value < 90 ? "text-amber-700" : "text-emerald-700"}`}>{value}</p>
        <p className="text-xs text-slate-500">out of 100</p>
      </CardBody>
    </Card>
  );
}

function SummaryBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm leading-7 text-slate-700">
      <h3 className="mb-2 font-semibold text-ink">{title}</h3>
      {children}
    </div>
  );
}

function passportStatusTone(status: EvidencePassport["status"]): "good" | "warn" | "danger" | "neutral" | "info" {
  if (status === "Complete") return "good";
  if (status === "High Risk" || status === "Missing Evidence") return "danger";
  if (status === "Needs Review") return "warn";
  return "info";
}

function claimRiskTone(level: ClaimRiskLevel): "good" | "warn" | "danger" | "neutral" | "info" {
  if (level === "Low") return "good";
  if (level === "Medium") return "warn";
  return "danger";
}

function reproStatusTone(status: ReproducibilityReviewResult["status"]): "good" | "warn" | "danger" | "neutral" | "info" {
  if (status === "Complete") return "good";
  if (status === "Missing Critical Detail") return "danger";
  if (status === "Needs Review") return "warn";
  return "neutral";
}

function dataStatusTone(status: DataValidationStatus): "good" | "warn" | "danger" | "neutral" | "info" {
  if (status === "Supported") return "good";
  if (status === "Needs Review" || status === "Not Assessable") return "warn";
  if (status === "Unsupported" || status === "Contradiction Risk") return "danger";
  return "neutral";
}

function contradictionStatusTone(status: ContradictionStatus): "good" | "warn" | "danger" | "neutral" | "info" {
  if (status === "No Issue Detected") return "good";
  if (status === "Needs Balance" || status === "Not Assessable") return "warn";
  if (status === "Potential Contradiction" || status === "Weak Support") return "danger";
  return "neutral";
}

function rejectionRiskStatusTone(status: RejectionRiskStatus): "good" | "warn" | "danger" | "neutral" | "info" {
  if (status === "Resolved") return "good";
  if (status === "Open") return "danger";
  if (status === "Needs Review") return "warn";
  return "neutral";
}

function draftReadinessTone(status: DraftReadinessStatus): "good" | "warn" | "danger" | "neutral" | "info" {
  if (status === "Ready") return "good";
  if (status === "Warning") return "warn";
  return "danger";
}

function draftSectionToManuscriptSection(section: DraftSection) {
  const map: Record<DraftSection, string> = {
    "Title suggestions": "Title",
    "Abstract draft": "Abstract",
    "Introduction draft": "Introduction",
    "Literature Review / Background draft": "Literature Review / Background",
    "Methods draft": "Methods",
    "Results draft": "Results",
    "Discussion draft": "Discussion",
    "Conclusion draft": "Conclusion",
    "Limitations draft": "Discussion"
  };
  return map[section];
}

function ensureDraftLabel(text: string) {
  const label = "Draft text — author review required.";
  const trimmed = text.trim();
  return trimmed.startsWith(label) ? trimmed : `${label}\n\n${trimmed}`;
}

function severityRank(severity: IssueSeverity) {
  return { Low: 0, Medium: 1, High: 2, Critical: 3 }[severity];
}

function ExportPackPanel({ pack, onPreview, onPrint, onCopy }: { pack?: ResearchIntegrityExportPack; onPreview: () => void; onPrint: () => void; onCopy: () => void }) {
  return (
    <div className="grid gap-5">
      <Notice title="Research integrity support document" tone="warning" className="no-print">
        Export Packs summarize project evidence, compliance, disclosure, passport, integrity, and audit status. They do not guarantee publication, peer-review acceptance, or journal compliance.
      </Notice>

      <Card className="no-print">
        <CardHeader>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-xl font-semibold"><FileDown className="h-5 w-5 text-mineral" /> Research Integrity Export Pack</h2>
              <p className="mt-1 text-sm text-slate-600">Preview a print-ready support document for supervisors, co-authors, journal preparation, or internal research integrity review.</p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button type="button" onClick={onPreview} className="w-full sm:w-auto"><Eye className="h-4 w-4" /> Preview Export Pack</Button>
              <Button type="button" variant="secondary" onClick={onPrint} disabled={!pack} className="w-full sm:w-auto"><Printer className="h-4 w-4" /> Print / Save as PDF</Button>
              <Button type="button" variant="secondary" onClick={onCopy} disabled={!pack} className="w-full sm:w-auto"><Copy className="h-4 w-4" /> Copy summary</Button>
            </div>
          </div>
        </CardHeader>
        <CardBody>
          <div className="grid gap-3 sm:grid-cols-4">
            <Metric icon={<FileText className="h-4 w-4" />} label="Evidence rows" value={String(pack?.evidenceSummary.totalEvidenceRows ?? 0)} />
            <Metric icon={<ClipboardCheck className="h-4 w-4" />} label="Compliance" value={pack?.complianceReview?.status ?? "Not run"} />
            <Metric icon={<Sparkles className="h-4 w-4" />} label="AI disclosure" value={pack?.aiDisclosure?.status ?? "Not completed"} />
            <Metric icon={<AlertTriangle className="h-4 w-4" />} label="Unresolved risks" value={String(pack?.unresolvedRisks.length ?? 0)} />
          </div>
        </CardBody>
      </Card>

      {pack ? <ExportPackPrintView pack={pack} /> : (
        <EmptyState title="No export preview yet" description="Generate a preview before printing, saving as PDF, or copying the summary." />
      )}
    </div>
  );
}

function SealReportPanel({
  project,
  researchCategoryProfile,
  manuscriptRiskScore,
  evidenceItems,
  checklistItems,
  auditEvents
}: {
  project: ManuscriptProject;
  researchCategoryProfile: ReturnType<typeof getResearchCategoryProfile>;
  manuscriptRiskScore: ManuscriptRiskScore;
  evidenceItems: EvidenceItem[];
  checklistItems: ChecklistItem[];
  auditEvents: AuditLogEvent[];
}) {
  const unsupportedClaims = evidenceItems.filter((item) => item.claim.trim() && item.evidenceStrength === "Unsupported");
  const missingCompliance = checklistItems.filter((item) => item.status === "Missing");
  const authorVerifiedRows = evidenceItems.filter((item) => item.claim.trim() && !item.needsAuthorReview).length;
  const totalClaimRows = evidenceItems.filter((item) => item.claim.trim()).length;
  const reportSummary = [
    `ScholaSeal Seal Report: ${project.title}`,
    `Research category: ${researchCategoryProfile.name}`,
    `Target journal: ${project.targetJournal}`,
    `Manuscript Risk Score: ${manuscriptRiskScore.score}/100 (${manuscriptRiskScore.level})`,
    `Evidence rows: ${evidenceItems.length}`,
    `Unsupported claims: ${unsupportedClaims.length}`,
    `Missing JournalFit checklist items: ${missingCompliance.length}`,
    `Author-verified claim rows: ${authorVerifiedRows} of ${totalClaimRows}`,
    "Author verification required. ScholaSeal does not guarantee publication or peer-review acceptance."
  ].join("\n");

  return (
    <div className="grid gap-5">
      <Notice title="Seal Report foundation" tone="warning">
        Seal Report is an export-ready manuscript readiness report foundation. It is not a guarantee of publication, peer-review acceptance, journal compliance, or scientific validity.
      </Notice>
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-xl font-semibold"><FileArchive className="h-5 w-5 text-mineral" /> Seal Report</h2>
              <p className="mt-1 text-sm text-slate-600">Prepared for future export workflows. Current MVP view summarizes project details, CiteTrace evidence status, Claim Audit signals, JournalFit checklist gaps, and audit activity.</p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button type="button" variant="secondary" onClick={() => navigator.clipboard?.writeText(reportSummary)} className="w-full sm:w-auto">
                <Copy className="h-4 w-4" />
                Copy summary
              </Button>
              <Button type="button" onClick={() => window.print()} className="w-full sm:w-auto">
                <Printer className="h-4 w-4" />
                Print / Save as PDF
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardBody>
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Risk score</p>
              <p className="mt-2 text-2xl font-semibold text-ink">{manuscriptRiskScore.score}/100</p>
            </div>
            <SeverityMetric label="Evidence rows" value={evidenceItems.length} tone="neutral" />
            <SeverityMetric label="Unsupported claims" value={unsupportedClaims.length} tone={unsupportedClaims.length > 0 ? "danger" : "neutral"} />
            <SeverityMetric label="Missing compliance" value={missingCompliance.length} tone={missingCompliance.length > 0 ? "warn" : "neutral"} />
          </div>
        </CardBody>
      </Card>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-panel">
        <div className="border-b border-slate-200 pb-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <Badge tone="info">Seal Report Preview</Badge>
              <h2 className="mt-3 text-3xl font-semibold text-ink">{project.title}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">Research integrity support document for author, supervisor, co-author, team, or institutional review.</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-right">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Manuscript Risk Score</p>
              <p className="mt-1 text-4xl font-semibold text-ink">{manuscriptRiskScore.score}</p>
              <Badge tone={riskLevelTone(manuscriptRiskScore.level)}>{manuscriptRiskScore.level}</Badge>
            </div>
          </div>
        </div>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <ExportPrintMetric label="Research category" value={researchCategoryProfile.name} />
          <ExportPrintMetric label="Target journal" value={project.targetJournal} />
          <ExportPrintMetric label="Audit events" value={String(auditEvents.length)} />
        </div>
        <Notice title="Trust boundary" tone="safety" className="mt-5">
          Author verification required. No fake citations. No unsupported claims. AI-assisted support, not authorship replacement. No publication guarantee.
        </Notice>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <SummaryBlock title="Project details">
          <div>Title: {project.title}</div>
          <div>Research category: {researchCategoryProfile.name}</div>
          <div>Article type: {project.articleType}</div>
          <div>Target journal: {project.targetJournal}</div>
          <div>Status: {project.status}</div>
        </SummaryBlock>
        <SummaryBlock title="Author verification status">
          <div>Author-verified claim rows: {authorVerifiedRows} of {totalClaimRows}</div>
          <div>Rows needing review: {evidenceItems.filter((item) => item.needsAuthorReview).length}</div>
          <div>Audit events: {auditEvents.length}</div>
          <div>Last audit event: {auditEvents[0]?.createdAt ? formatDate(auditEvents[0].createdAt) : "No audit events"}</div>
        </SummaryBlock>
      </div>

      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold">Manuscript Risk Score factors</h2>
          <p className="mt-1 text-sm text-slate-600">{manuscriptRiskScore.explanation}</p>
        </CardHeader>
        <CardBody>
          {manuscriptRiskScore.factors.length === 0 ? (
            <EmptyState title="No deterministic risk factors found" description="Author verification and journal guideline review are still required." />
          ) : (
            <div className="grid gap-3">
              {manuscriptRiskScore.factors.map((factor) => (
                <div key={factor.id} className="rounded-md border border-slate-200 bg-slate-50 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="warn">{factor.count} issue(s)</Badge>
                    <h3 className="font-semibold text-ink">{factor.label}</h3>
                  </div>
                  <p className="mt-2 text-sm text-slate-600">{factor.explanation}</p>
                  <p className="mt-2 text-sm font-medium text-ink">{factor.recommendedAction}</p>
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <SummaryBlock title="Unsupported claims">
          {unsupportedClaims.length === 0 ? (
            <div>No unsupported claim rows with claim text are currently present.</div>
          ) : unsupportedClaims.map((item) => (
            <div key={item.id}>- {item.claim}</div>
          ))}
        </SummaryBlock>
        <SummaryBlock title="Missing JournalFit checklist items">
          {missingCompliance.length === 0 ? (
            <div>No checklist items are currently marked Missing.</div>
          ) : missingCompliance.map((item) => (
            <div key={item.id}>- {item.requirementName}: {item.recommendedAction}</div>
          ))}
        </SummaryBlock>
      </div>
    </div>
  );
}

function ExportPackPrintView({ pack }: { pack: ResearchIntegrityExportPack }) {
  return (
    <div className="export-pack-print rounded-lg border border-slate-200 bg-white p-6 shadow-panel">
      <section className="border-b border-slate-200 pb-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <Badge tone="warn">{pack.label}</Badge>
            <h2 className="mt-4 text-3xl font-semibold text-ink">Research Integrity Export Pack</h2>
            <p className="mt-2 text-sm text-slate-600">Generated {formatDate(pack.generatedAt)}</p>
          </div>
          <Badge tone={pack.unresolvedRisks.length > 0 ? "warn" : "good"}>{pack.unresolvedRisks.length} unresolved risks</Badge>
        </div>
      </section>

      <section className="mt-6 grid gap-4 lg:grid-cols-2">
        <SummaryBlock title="Project summary">
          <div>Title: {pack.projectSummary.title}</div>
          <div>Research field: {pack.researchFieldProfileName}</div>
          <div>Article type: {pack.projectSummary.articleType}</div>
          <div>Target journal: {pack.projectSummary.targetJournal}</div>
          <div>Status: {pack.projectSummary.status}</div>
          <div>Updated: {formatDate(pack.projectSummary.updatedAt)}</div>
        </SummaryBlock>
        <SummaryBlock title="Profiles">
          <div>Journal profile: {pack.journalProfileName}</div>
          <div>Research field profile: {pack.researchFieldProfileName}</div>
          <div>Keywords: {pack.projectSummary.keywords.length > 0 ? pack.projectSummary.keywords.join(", ") : "None provided"}</div>
        </SummaryBlock>
      </section>

      <section className="mt-5 grid gap-4 md:grid-cols-4">
        <ExportPrintMetric label="Sources" value={String(pack.sourceSummary.totalSources)} />
        <ExportPrintMetric label="Verified sources" value={String(pack.sourceSummary.verifiedSources)} />
        <ExportPrintMetric label="Evidence rows" value={String(pack.evidenceSummary.totalEvidenceRows)} />
        <ExportPrintMetric label="Audit events" value={String(pack.auditLogSummary.eventCount)} />
      </section>

      <section className="mt-6 grid gap-4 lg:grid-cols-2">
        <SummaryBlock title="Source library summary">
          <div>Total sources: {pack.sourceSummary.totalSources}</div>
          <div>Verified sources: {pack.sourceSummary.verifiedSources}</div>
          <div>Sources needing review: {pack.sourceSummary.sourcesNeedingReview}</div>
          <div>Document chunks: {pack.sourceSummary.chunkCount}</div>
        </SummaryBlock>
        <SummaryBlock title="Evidence summary">
          <div>Total evidence rows: {pack.evidenceSummary.totalEvidenceRows}</div>
          <div>Unsupported rows: {pack.evidenceSummary.unsupportedRows}</div>
          <div>Weak rows: {pack.evidenceSummary.weakRows}</div>
          <div>Rows needing author review: {pack.evidenceSummary.rowsNeedingAuthorReview}</div>
          <div>Rows missing DOI/URL: {pack.evidenceSummary.rowsMissingCitationLocator}</div>
        </SummaryBlock>
      </section>

      <section className="mt-6">
        <h3 className="text-xl font-semibold text-ink">Evidence matrix</h3>
        {pack.evidenceRows.length === 0 ? (
          <p className="mt-2 text-sm text-slate-600">No evidence rows are available in the export pack.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b text-slate-500">
                <tr><th className="py-2 pr-3">Claim</th><th className="py-2 pr-3">Source</th><th className="py-2 pr-3">DOI/URL</th><th className="py-2 pr-3">Strength</th><th className="py-2">Review</th></tr>
              </thead>
              <tbody>
                {pack.evidenceRows.map((item) => (
                  <tr key={item.id} className="border-b border-slate-100 align-top">
                    <td className="py-3 pr-3">{item.claim || "Claim not provided"}</td>
                    <td className="py-3 pr-3">{item.sourceTitle || "Source title missing"}{item.authors ? ` - ${item.authors}` : ""}{item.year ? `, ${item.year}` : ""}</td>
                    <td className="py-3 pr-3">{item.doiOrUrl || "Missing"}</td>
                    <td className="py-3 pr-3">{item.evidenceStrength}</td>
                    <td className="py-3">{item.needsAuthorReview ? "Needs author review" : "Reviewed"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="mt-6 grid gap-4 lg:grid-cols-2">
        <SummaryBlock title="Evidence Passport">
          <div>Status: {pack.evidencePassport?.status ?? "Not generated"}</div>
          <div>Citation coverage: {pack.evidencePassport?.scores.citationCoverage ?? "Not available"}</div>
          <div>Author verification: {pack.evidencePassport?.scores.authorVerificationCoverage ?? "Not available"}</div>
          <div>Source traceability: {pack.evidencePassport?.scores.sourceTraceabilityCompleteness ?? "Not available"}</div>
        </SummaryBlock>
        <SummaryBlock title="AI-use disclosure">
          <div>Status: {pack.aiDisclosure?.status ?? "Not completed"}</div>
          <div>Human review completed: {pack.aiDisclosure?.answers.humanReviewCompleted ? "Yes" : "No"}</div>
          <div>Outputs verified by author: {pack.aiDisclosure?.answers.outputsVerifiedByAuthor ? "Yes" : "No"}</div>
          <div className="mt-2 whitespace-pre-wrap">{pack.aiDisclosure?.draftStatement || "No AI-use disclosure statement is available."}</div>
        </SummaryBlock>
      </section>

      <section className="mt-6 grid gap-4 lg:grid-cols-2">
        <SummaryBlock title="Journal compliance review">
          <div>Status: {pack.complianceReview?.status ?? "Not run"}</div>
          <div>Issue count: {pack.complianceReview?.issueCount ?? "Not available"}</div>
          <div>Summary: {pack.complianceReview?.summary ?? "No compliance review is available."}</div>
        </SummaryBlock>
        <SummaryBlock title="Integrity review">
          <div>Score: {pack.integrityReview?.score ?? "Not run"}</div>
          <div>Issues: {pack.integrityReview?.issues.length ?? "Not available"}</div>
          <div>Explanation: {pack.integrityReview?.scoreExplanation ?? "No integrity review is available."}</div>
        </SummaryBlock>
      </section>

      <section className="mt-6">
        <h3 className="text-xl font-semibold text-ink">Unresolved risks and recommended actions</h3>
        {pack.unresolvedRisks.length === 0 ? (
          <p className="mt-2 text-sm text-slate-600">No deterministic unresolved risks were found. Author, source, and journal review are still required.</p>
        ) : (
          <div className="mt-3 grid gap-3">
            {pack.unresolvedRisks.map((risk) => (
              <article key={risk.id} className="rounded-md border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={riskTone(risk.severity)}>{risk.severity}</Badge>
                  <Badge tone="info">{risk.category}</Badge>
                  <h4 className="font-semibold text-ink">{risk.title}</h4>
                </div>
                <p className="mt-2 text-sm text-slate-600">{risk.recommendedAction}</p>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="mt-6">
        <h3 className="text-xl font-semibold text-ink">Audit log summary</h3>
        <p className="mt-2 text-sm text-slate-600">{pack.auditLogSummary.eventCount} events. Last event: {pack.auditLogSummary.lastEventAt ? formatDate(pack.auditLogSummary.lastEventAt) : "No audit events"}.</p>
        <div className="mt-3 grid gap-2">
          {pack.auditLogSummary.recentEvents.map((event) => (
            <div key={event.id} className="rounded-md border border-slate-200 p-3 text-sm">
              <strong>{event.action}</strong> - {event.details} <span className="text-slate-500">({formatDate(event.createdAt)})</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function riskTone(severity: IssueSeverity): "danger" | "warn" | "neutral" {
  if (severity === "Critical" || severity === "High") return "danger";
  if (severity === "Medium") return "warn";
  return "neutral";
}

function riskLevelTone(level: ManuscriptRiskScore["level"]): "danger" | "warn" | "neutral" {
  if (level === "Critical" || level === "High") return "danger";
  if (level === "Medium") return "warn";
  return "neutral";
}

function ExportPrintMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-semibold text-ink">{value}</p>
    </div>
  );
}

function AuditLog({ events }: { events: AuditLogEvent[] }) {
  return (
    <Card>
      <CardHeader>
        <h2 className="text-xl font-semibold">Audit log</h2>
        <p className="mt-1 text-sm text-slate-600">MVP local events that show the kind of accountability trail ScholaSeal will persist later.</p>
      </CardHeader>
      <CardBody>
        {events.length === 0 ? (
          <EmptyState title="No audit events yet" description="Project actions, evidence edits, section updates, and review runs will appear here." />
        ) : (
          <div className="grid gap-3">
            {events.map((event) => (
              <div key={event.id} className="flex gap-3 rounded-md border border-slate-200 p-4">
                <History className="mt-1 h-5 w-5 shrink-0 text-mineral" />
                <div>
                  <div className="font-semibold">{event.action}</div>
                  <p className="text-sm text-slate-600">{event.details}</p>
                  <p className="mt-1 text-xs text-slate-500">{event.actor} - {formatDate(event.createdAt)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardBody>
    </Card>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="grid gap-1 text-sm font-medium text-ink">
      {label}
      {children}
    </label>
  );
}

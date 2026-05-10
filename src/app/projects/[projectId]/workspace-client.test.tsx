import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { RagPipelineStatus } from "@/modules/core/types";
import { getJournalProfile } from "@/modules/journals/profiles";
import { initialEvidenceItems, initialManuscriptSections, mockAuditEvents, mockProjects, mockSourceDocuments } from "@/modules/projects/mock-data";

vi.mock("@/modules/persistence/actions", () => ({
  appendAuditLogAction: vi.fn(),
  extractManuscriptIntakeAction: vi.fn(),
  generateEmbeddingsForProjectAction: vi.fn(),
  generateEmbeddingsForSourceAction: vi.fn(),
  generateEvidencePassportAction: vi.fn(),
  ingestSourceFileAction: vi.fn(),
  runClaimRiskScoringAction: vi.fn(),
  runContradictionReviewAction: vi.fn(),
  runDataValidationAction: vi.fn(),
  runDraftingAgentAction: vi.fn(),
  runIntegrityReviewAction: vi.fn(),
  runJournalComplianceReviewAction: vi.fn(),
  runRejectionRiskMapAction: vi.fn(),
  runReproducibilityReviewAction: vi.fn(),
  runRetrievalQueryAction: vi.fn(),
  runReviewerRiskSimulationAction: vi.fn(),
  saveAiDisclosureAction: vi.fn(),
  saveDraftAgentOutputAction: vi.fn(),
  saveEvidenceItemsAction: vi.fn(),
  saveManuscriptSectionsAction: vi.fn(),
  saveProjectJournalSelectionAction: vi.fn(),
  saveSourceDocumentsAction: vi.fn(),
  updateComplianceIssueStatusAction: vi.fn()
}));

import { WorkspaceClient } from "./workspace-client";

const emptyRagPipelineStatus: RagPipelineStatus = {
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

const tabNames = [
  "Overview",
  "Manuscript Intake",
  "Source Library",
  "RAG Pipeline",
  "Evidence Agent",
  "Drafting Agent",
  "AI Disclosure",
  "Journal Finder",
  "Journal Compliance",
  "Journal Checklist",
  "Evidence Matrix",
  "Data Validator",
  "Contradictions",
  "Manuscript Sections",
  "Reproducibility",
  "Integrity Review",
  "Reviewer Risk",
  "Rejection Risk",
  "Evidence Passport",
  "Export Pack",
  "Audit Log"
];

describe("WorkspaceClient QA smoke", () => {
  it("renders every workspace tab safely with demo data", () => {
    const project = mockProjects[0];
    render(
      <WorkspaceClient
        project={project}
        profile={getJournalProfile(project.journalProfileId)}
        initialEvidenceItems={initialEvidenceItems}
        initialSections={initialManuscriptSections}
        initialAuditEvents={mockAuditEvents}
        initialSourceDocuments={mockSourceDocuments}
        initialDocumentChunks={[]}
        initialClaimRiskScores={[]}
        initialDraftAgentOutputs={[]}
        initialRagPipelineStatus={emptyRagPipelineStatus}
        persistenceMode="mock"
        persistenceNotice="QA demo fallback mode."
      />
    );

    for (const tabName of tabNames) {
      const tab = screen.getByRole("button", { name: tabName });
      fireEvent.click(tab);
      expect(tab).toBeInTheDocument();
    }

    expect(screen.getAllByText("Audit Log").length).toBeGreaterThan(0);
  });
});

import { notFound } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { SafetyBanner } from "@/components/safety-banner";
import { PageHeader } from "@/components/ui/enterprise";
import { getJournalProfile } from "@/modules/journals/profiles";
import { requireUserOrDemo } from "@/modules/auth/guards";
import { getProject, getProjectWorkspace } from "@/modules/persistence/projects-repository";
import { WorkspaceClient } from "./workspace-client";

export const dynamic = "force-dynamic";

export default async function ProjectWorkspacePage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  await requireUserOrDemo(`/projects/${projectId}`);
  const [projectResult, workspaceResult] = await Promise.all([
    getProject(projectId),
    getProjectWorkspace(projectId)
  ]);
  const project = projectResult.data;
  if (!project) {
    notFound();
  }
  const profile = getJournalProfile(project.journalProfileId);

  return (
    <AppShell>
      <SafetyBanner />
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <PageHeader
          eyebrow="Project workspace"
          title={project.title}
          description={`Evidence matrix, field-aware source workflows, journal checklist, manuscript sections, deterministic integrity checks, and audit trail for author-reviewed preparation. Target journal: ${project.targetJournal}. Journal rules require author confirmation against the current journal guide before submission.`}
        />
        <div className="mt-5">
          <WorkspaceClient
            project={project}
            profile={profile}
            initialEvidenceItems={workspaceResult.data.evidenceItems}
            initialSections={workspaceResult.data.sections}
            initialAuditEvents={workspaceResult.data.auditEvents}
            initialSourceDocuments={workspaceResult.data.sourceDocuments}
            initialDocumentChunks={workspaceResult.data.documentChunks}
            initialComplianceReview={workspaceResult.data.complianceReview}
            initialAiDisclosure={workspaceResult.data.aiDisclosure}
            initialIntegrityReview={workspaceResult.data.integrityReview}
            initialReviewerRiskSimulation={workspaceResult.data.reviewerRiskSimulation}
            initialEvidencePassport={workspaceResult.data.evidencePassport}
            initialClaimRiskScores={workspaceResult.data.claimRiskScores}
            initialReproducibilityReview={workspaceResult.data.reproducibilityReview}
            initialDataValidationResult={workspaceResult.data.dataValidationResult}
            initialContradictionReview={workspaceResult.data.contradictionReview}
            initialRejectionRiskMap={workspaceResult.data.rejectionRiskMap}
            initialDraftAgentOutputs={workspaceResult.data.draftAgentOutputs}
            initialRagPipelineStatus={workspaceResult.data.ragPipelineStatus}
            persistenceMode={workspaceResult.mode}
            persistenceNotice={workspaceResult.notice ?? projectResult.notice}
          />
        </div>
      </main>
    </AppShell>
  );
}

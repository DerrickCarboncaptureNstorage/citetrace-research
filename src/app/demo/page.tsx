import { Eye, FileCheck2, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { SafetyBanner } from "@/components/safety-banner";
import { ButtonLink } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/enterprise";
import { getJournalProfile } from "@/modules/journals/profiles";
import {
  publicDemoAuditEvents,
  publicDemoEvidenceItems,
  publicDemoProject,
  publicDemoSections,
  publicDemoSourceDocuments
} from "@/modules/projects/public-demo-data";
import { WorkspaceClient } from "@/app/projects/[projectId]/workspace-client";

export default function PublicDemoPage() {
  const profile = getJournalProfile(publicDemoProject.journalProfileId);

  return (
    <AppShell>
      <SafetyBanner />
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <PageHeader
          eyebrow="Public product demo"
          title="Demo ScholaSeal workspace"
          description="Explore Manuscript Risk Score, Evidence Matrix, Claim Audit, JournalFit checklist, Seal Report, Integrity Review, and Audit Log before creating an account."
          actions={(
            <>
              <ButtonLink href="/risk-check">
                <FileCheck2 className="h-4 w-4" />
                Run Free Risk Check
              </ButtonLink>
              <ButtonLink href="/auth/sign-up" variant="secondary">
                <ShieldCheck className="h-4 w-4" />
                Sign up to save
              </ButtonLink>
            </>
          )}
        />
        <Notice title="Demo content" tone="warning" className="mt-5">
          This workspace uses clearly labelled demo placeholders. Demo sources are not real research evidence, contain no real citations or DOIs, and must not be used in a manuscript.
        </Notice>
        <Notice title="Public preview mode" tone="info" className="mt-3">
          You can inspect the ScholaSeal workflow here without signing in. Saving real projects, editing persistent evidence rows, exporting reports, and team workflows require an account.
        </Notice>
        <div className="mt-5 rounded-lg border border-cyan-200 bg-cyan-50 p-4 text-sm leading-6 text-cyan-950">
          <div className="flex items-start gap-3">
            <Eye className="mt-0.5 h-5 w-5 shrink-0" />
            <p>
              Start with <strong>Claim Audit</strong> and <strong>Seal Report</strong> in the left navigation to see the product value fastest. Author verification remains required.
            </p>
          </div>
        </div>
        <div className="mt-6">
          <WorkspaceClient
            project={publicDemoProject}
            profile={profile}
            initialEvidenceItems={publicDemoEvidenceItems}
            initialSections={publicDemoSections}
            initialAuditEvents={publicDemoAuditEvents}
            initialSourceDocuments={publicDemoSourceDocuments}
            initialDocumentChunks={[]}
            initialClaimRiskScores={[]}
            initialDraftAgentOutputs={[]}
            initialRagPipelineStatus={{
              sourceCount: publicDemoSourceDocuments.length,
              chunkCount: 0,
              embeddedChunkCount: 0,
              unembeddedChunkCount: 0,
              failedEmbeddingCount: 0,
              ingestionStatus: "Not configured",
              chunkingStatus: "Not configured",
              embeddingStatus: "Not configured",
              retrievalStatus: "Not configured"
            }}
            persistenceMode="mock"
            persistenceNotice="Public demo mode: content is not saved, exported, submitted, or treated as real research evidence."
          />
        </div>
      </main>
    </AppShell>
  );
}

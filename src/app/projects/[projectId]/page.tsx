import { notFound } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { SafetyBanner } from "@/components/safety-banner";
import { Badge } from "@/components/ui/badge";
import { getJournalProfile } from "@/modules/journals/profiles";
import { mockProjects } from "@/modules/projects/mock-data";
import { WorkspaceClient } from "./workspace-client";

export default async function ProjectWorkspacePage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const project = mockProjects.find((item) => item.id === projectId);
  if (!project) {
    notFound();
  }
  const profile = getJournalProfile(project.journalProfileId);

  return (
    <AppShell>
      <SafetyBanner />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
        <Badge tone="info">Project workspace</Badge>
        <h1 className="mt-3 text-3xl font-semibold">{project.title}</h1>
        <p className="mt-2 max-w-3xl text-slate-600">Evidence matrix, journal checklist, manuscript sections, deterministic integrity checks, and audit trail for author-reviewed drafting.</p>
        <div className="mt-8">
          <WorkspaceClient project={project} profile={profile} />
        </div>
      </main>
    </AppShell>
  );
}

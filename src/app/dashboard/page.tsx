import Link from "next/link";
import { CalendarDays, FilePlus2, FolderOpen } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { SafetyBanner } from "@/components/safety-banner";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";
import { mockProjects } from "@/modules/projects/mock-data";

export default function DashboardPage() {
  return (
    <AppShell>
      <SafetyBanner />
      <main className="mx-auto max-w-7xl px-6 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge tone="info">Authentication-ready MVP workspace</Badge>
            <h1 className="mt-3 text-3xl font-semibold text-ink">Manuscript projects</h1>
            <p className="mt-2 max-w-2xl text-slate-600">Create and review journal-specific manuscript workspaces. Mock data is used until Supabase persistence is enabled.</p>
          </div>
          <ButtonLink href="/dashboard/new">
            <FilePlus2 className="mr-2 h-4 w-4" />
            New project
          </ButtonLink>
        </div>
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {mockProjects.map((project) => (
            <Card key={project.id}>
              <CardHeader>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-semibold">{project.title}</h2>
                    <p className="mt-2 text-sm text-slate-600">{project.abstractOrIdea}</p>
                  </div>
                  <Badge tone={project.status === "Drafting" ? "warn" : "neutral"}>{project.status}</Badge>
                </div>
              </CardHeader>
              <CardBody>
                <div className="grid gap-3 text-sm text-slate-650">
                  <div><span className="font-medium text-ink">Field:</span> {project.researchField}</div>
                  <div><span className="font-medium text-ink">Article type:</span> {project.articleType}</div>
                  <div><span className="font-medium text-ink">Target journal:</span> {project.targetJournal}</div>
                  <div className="flex flex-wrap gap-2">{project.keywords.map((keyword) => <Badge key={keyword}>{keyword}</Badge>)}</div>
                  <div className="flex items-center gap-2 text-slate-500">
                    <CalendarDays className="h-4 w-4" />
                    Updated {formatDate(project.updatedAt)}
                  </div>
                </div>
                <Link href={`/projects/${project.id}`} className="mt-5 inline-flex items-center text-sm font-semibold text-mineral">
                  <FolderOpen className="mr-2 h-4 w-4" />
                  Open project workspace
                </Link>
              </CardBody>
            </Card>
          ))}
        </div>
      </main>
    </AppShell>
  );
}

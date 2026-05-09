import Link from "next/link";
import { CalendarDays, FilePlus2, FolderOpen } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { SafetyBanner } from "@/components/safety-banner";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { formatDate } from "@/lib/utils";
import { requireUserOrDemo } from "@/modules/auth/guards";
import { listProjects } from "@/modules/persistence/projects-repository";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  await requireUserOrDemo("/dashboard");
  const projectsResult = await listProjects();
  const projects = projectsResult.data;
  const draftingCount = projects.filter((project) => project.status === "Drafting").length;
  const planningCount = projects.filter((project) => project.status === "Planning").length;

  return (
    <AppShell>
      <SafetyBanner />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge tone="info">Authentication-ready MVP workspace</Badge>
            <h1 className="mt-3 text-3xl font-semibold text-ink">Manuscript projects</h1>
            <p className="mt-2 max-w-2xl text-slate-600">Create and review evidence-traceable manuscript workspaces for researchers across disciplines. Supabase is used when configured, with safe demo fallback otherwise.</p>
          </div>
          <ButtonLink href="/dashboard/new" className="w-full sm:w-auto">
            <FilePlus2 className="h-4 w-4" />
            New project
          </ButtonLink>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {[
            ["Active projects", projects.length],
            ["Drafting", draftingCount],
            ["Planning", planningCount]
          ].map(([label, value]) => (
            <Card key={label}>
              <CardBody className="p-4 sm:p-5">
                <p className="text-sm text-slate-500">{label}</p>
                <p className="mt-2 text-3xl font-semibold text-ink">{value}</p>
              </CardBody>
            </Card>
          ))}
        </div>

        <Notice title="MVP data state" tone="info" className="mt-6">
          {projectsResult.mode === "supabase" ? "Projects are loading from Supabase." : projectsResult.notice}
        </Notice>

        <div className="mt-8">
          {projects.length === 0 ? (
            <EmptyState
              title="No manuscript projects yet"
              description="Create a project shell before adding evidence, field context, journal requirements, and manuscript sections."
              action={<ButtonLink href="/dashboard/new">Create project</ButtonLink>}
            />
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {projects.map((project) => (
                <Card key={project.id} className="transition hover:-translate-y-0.5 hover:border-mineral/40">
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
                      <div><span className="font-medium text-ink">Field:</span> {project.researchField}</div>
                      <div><span className="font-medium text-ink">Article type:</span> {project.articleType}</div>
                      <div><span className="font-medium text-ink">Target journal:</span> {project.targetJournal}</div>
                      <div className="flex flex-wrap gap-2">{project.keywords.map((keyword) => <Badge key={keyword}>{keyword}</Badge>)}</div>
                      <div className="flex items-center gap-2 text-slate-500">
                        <CalendarDays className="h-4 w-4" />
                        Updated {formatDate(project.updatedAt)}
                      </div>
                    </div>
                    <Link href={`/projects/${project.id}`} className="mt-5 inline-flex min-h-10 items-center rounded-md text-sm font-semibold text-mineral hover:text-ink">
                      <FolderOpen className="mr-2 h-4 w-4" />
                      Open project workspace
                    </Link>
                  </CardBody>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>
    </AppShell>
  );
}

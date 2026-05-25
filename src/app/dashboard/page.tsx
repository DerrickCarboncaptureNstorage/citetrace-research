import Link from "next/link";
import { AlertTriangle, CalendarDays, CheckCircle2, FilePlus2, FolderOpen, Gauge, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { SafetyBanner } from "@/components/safety-banner";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricCard, PageHeader } from "@/components/ui/enterprise";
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
  const readyForReviewCount = projects.filter((project) => project.status === "Ready for author review").length;

  return (
    <AppShell>
      <SafetyBanner />
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <PageHeader
          eyebrow="Manuscript command center"
          title="Research integrity dashboard"
          description="Create and review evidence-traceable manuscript workspaces for every discipline. Supabase is used when configured, with safe demo fallback otherwise."
          actions={(
            <ButtonLink href="/dashboard/new" className="w-full sm:w-auto">
              <FilePlus2 className="h-4 w-4" />
              New project
            </ButtonLink>
          )}
        />

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard label="Active projects" value={projects.length} detail="Manuscript workspaces available to open." icon={FolderOpen} tone="info" />
          <MetricCard label="Drafting" value={draftingCount} detail="Projects currently in manuscript drafting flow." icon={Gauge} tone="warn" />
          <MetricCard label="Planning" value={planningCount} detail="Projects still shaping evidence and structure." icon={CheckCircle2} tone="neutral" />
          <MetricCard label="Ready for review" value={readyForReviewCount} detail="Projects ready for author review workflow." icon={AlertTriangle} tone={readyForReviewCount > 0 ? "warn" : "good"} />
        </div>

        <Notice title="MVP data state" tone={projectsResult.mode === "supabase" ? "safety" : "info"} className="mt-5">
          {projectsResult.mode === "supabase" ? "Projects are loading from Supabase with authenticated ownership where configured." : projectsResult.notice}
        </Notice>
        <Notice title="Journal rules require author confirmation" tone="warning" className="mt-3">
          Target journals shown on project cards may come from Journal Finder starter records or manual entry. Always verify current author guidelines before submission.
        </Notice>

        <section className="mt-6">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-xl font-semibold text-ink">Project workspaces</h2>
              <p className="mt-1 text-sm text-slate-600">Open a manuscript to review evidence, sources, compliance, integrity, and export readiness.</p>
            </div>
            <Badge tone="neutral">Deterministic guidance only</Badge>
          </div>

          {projects.length === 0 ? (
            <EmptyState
              title="No manuscript projects yet"
              description="Create a project shell before adding evidence, field context, journal requirements, and manuscript sections."
              action={<ButtonLink href="/dashboard/new">Create project</ButtonLink>}
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {projects.map((project) => (
                <Card key={project.id} className="transition hover:-translate-y-0.5 hover:border-mineral/40">
                  <CardHeader>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-xl font-semibold text-ink">{project.title}</h3>
                          <Badge tone={project.status === "Drafting" ? "warn" : project.status === "Ready for author review" ? "good" : "neutral"}>{project.status}</Badge>
                        </div>
                        <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-600">{project.abstractOrIdea}</p>
                      </div>
                    </div>
                  </CardHeader>
                  <CardBody>
                    <div className="grid gap-2.5 text-sm text-slate-700">
                      <div><span className="font-medium text-ink">Research category:</span> {project.researchCategory ?? project.researchField}</div>
                      <div><span className="font-medium text-ink">Article type:</span> {project.articleType}</div>
                      <div><span className="font-medium text-ink">Target journal:</span> {project.targetJournal}</div>
                      <div className="flex flex-wrap gap-2">{project.keywords.map((keyword) => <Badge key={keyword}>{keyword}</Badge>)}</div>
                      <div className="flex items-center gap-2 text-slate-500">
                        <CalendarDays className="h-4 w-4" />
                        Updated {formatDate(project.updatedAt)}
                      </div>
                    </div>
                    <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        <ShieldCheck className="h-4 w-4 text-mineral" />
                        Author verification required
                      </p>
                      <Link href={`/projects/${project.id}`} className="inline-flex min-h-10 items-center justify-center rounded-md bg-ink px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mineral">
                        <FolderOpen className="mr-2 h-4 w-4" />
                        Open workspace
                      </Link>
                    </div>
                  </CardBody>
                </Card>
              ))}
            </div>
          )}
        </section>
      </main>
    </AppShell>
  );
}

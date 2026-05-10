import { AppShell } from "@/components/layout/app-shell";
import { SafetyBanner } from "@/components/safety-banner";
import { Badge } from "@/components/ui/badge";
import { requireUserOrDemo } from "@/modules/auth/guards";
import { listJournalFinderRecords } from "@/modules/persistence/projects-repository";
import { NewProjectForm } from "./new-project-form";

export const dynamic = "force-dynamic";

export default async function NewProjectPage() {
  await requireUserOrDemo("/dashboard/new");
  const journalRecords = await listJournalFinderRecords();

  return (
    <AppShell>
      <SafetyBanner />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
        <Badge tone="info">New manuscript project</Badge>
        <h1 className="mt-3 text-3xl font-semibold">Create a traceable manuscript workspace</h1>
        <p className="mt-2 text-slate-600">This MVP captures project metadata and validates required fields. Database persistence is prepared for Supabase.</p>
        <div className="mt-8">
          <NewProjectForm journalRecords={journalRecords.data} journalNotice={journalRecords.notice} />
        </div>
      </main>
    </AppShell>
  );
}

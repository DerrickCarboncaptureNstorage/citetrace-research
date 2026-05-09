import { AppShell } from "@/components/layout/app-shell";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default function NotFound() {
  return (
    <AppShell>
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <EmptyState
          title="Workspace not found"
          description="The requested project does not exist in the current MVP dataset, or it may not be available in this local session."
          action={<ButtonLink href="/dashboard">Return to dashboard</ButtonLink>}
        />
      </main>
    </AppShell>
  );
}

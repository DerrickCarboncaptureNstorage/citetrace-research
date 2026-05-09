import Link from "next/link";
import { BookOpenCheck, FileText, ShieldCheck } from "lucide-react";
import { AuthStatus } from "@/components/auth/auth-status";
import { ButtonLink } from "@/components/ui/button";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-paper">
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-3 font-semibold text-ink">
            <BookOpenCheck className="h-6 w-6 text-mineral" />
            ScholaSeal
          </Link>
          <nav className="order-3 flex w-full items-center gap-4 overflow-x-auto text-sm text-slate-600 md:order-none md:w-auto md:gap-6">
            <Link href="/dashboard">Dashboard</Link>
            <Link href="/dashboard/new">New project</Link>
            <span className="flex shrink-0 items-center gap-1"><ShieldCheck className="h-4 w-4" /> Author verification required</span>
          </nav>
          <div className="flex items-center gap-2">
            <ButtonLink href="/dashboard" variant="secondary">
              <FileText className="h-4 w-4" />
              Open MVP
            </ButtonLink>
            <AuthStatus />
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}

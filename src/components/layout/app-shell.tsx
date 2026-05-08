import Link from "next/link";
import { BookOpenCheck, FileText, ShieldCheck } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-paper">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-3 font-semibold text-ink">
            <BookOpenCheck className="h-6 w-6 text-mineral" />
            CiteTrace Research
          </Link>
          <nav className="hidden items-center gap-6 text-sm text-slate-600 md:flex">
            <Link href="/dashboard">Dashboard</Link>
            <Link href="/dashboard/new">New project</Link>
            <span className="flex items-center gap-1"><ShieldCheck className="h-4 w-4" /> Author verification required</span>
          </nav>
          <ButtonLink href="/dashboard" variant="secondary">
            <FileText className="mr-2 h-4 w-4" />
            Open MVP
          </ButtonLink>
        </div>
      </header>
      {children}
    </div>
  );
}

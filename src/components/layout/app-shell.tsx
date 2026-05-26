import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { AuthStatus } from "@/components/auth/auth-status";
import { BrandMark } from "@/components/brand";
import { ButtonLink } from "@/components/ui/button";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-3 rounded-md font-semibold text-ink outline-none transition focus-visible:ring-2 focus-visible:ring-mineral focus-visible:ring-offset-2">
            <BrandMark className="h-10 w-10" />
            <span>
              <span className="block text-base">ScholaSeal</span>
              <span className="hidden text-xs font-medium text-slate-500 sm:block">Manuscript assurance platform</span>
            </span>
          </Link>
          <nav className="order-3 flex w-full items-center gap-2 overflow-x-auto text-sm text-slate-600 md:order-none md:w-auto" aria-label="Primary navigation">
            <Link className="rounded-md px-3 py-2 font-medium hover:bg-slate-100 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mineral" href="/#product">Product</Link>
            <Link className="rounded-md px-3 py-2 font-medium hover:bg-slate-100 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mineral" href="/risk-check">Free Risk Check</Link>
            <Link className="rounded-md px-3 py-2 font-medium hover:bg-slate-100 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mineral" href="/demo">Demo</Link>
            <Link className="rounded-md px-3 py-2 font-medium hover:bg-slate-100 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mineral" href="/#pricing">Pricing</Link>
            <Link className="rounded-md px-3 py-2 font-medium hover:bg-slate-100 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mineral" href="/auth/sign-in">Sign in</Link>
            <span className="flex shrink-0 items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
              <ShieldCheck className="h-4 w-4" />
              Responsible AI
            </span>
          </nav>
          <div className="flex items-center gap-2">
            <ButtonLink href="/risk-check" variant="secondary" className="hidden sm:inline-flex">
              Free risk check
            </ButtonLink>
            <AuthStatus />
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}

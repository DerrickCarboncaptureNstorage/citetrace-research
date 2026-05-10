import { BookOpenCheck, FileArchive, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex h-9 w-9 items-center justify-center rounded-lg border border-mineral/20 bg-white text-mineral shadow-sm", className)} aria-hidden="true">
      <BookOpenCheck className="h-5 w-5" />
    </span>
  );
}

export function HeroWorkspaceVisual() {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-panel">
      <div className="grid gap-3">
        <div className="flex items-center justify-between rounded-md border border-slate-200 bg-paper p-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Project readiness</p>
            <p className="mt-1 text-sm font-semibold text-ink">Evidence-backed manuscript workspace</p>
          </div>
          <ShieldCheck className="h-5 w-5 text-mineral" />
        </div>
        {[
          ["Evidence traceability", "Claim-to-source matrix", "Complete"],
          ["Responsible AI", "Author review required", "Needs review"],
          ["Journal compliance", "Declarations and disclosure", "Tracked"]
        ].map(([title, detail, status]) => (
          <div key={title} className="grid gap-3 rounded-md border border-slate-200 p-3 sm:grid-cols-[1fr_auto] sm:items-center">
            <div>
              <p className="text-sm font-semibold text-ink">{title}</p>
              <p className="mt-1 text-xs leading-5 text-slate-600">{detail}</p>
            </div>
            <span className="w-fit rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700">{status}</span>
          </div>
        ))}
        <div className="rounded-md border border-dashed border-mineral/30 bg-cyan-50/60 p-4">
          <div className="flex items-start gap-3">
            <FileArchive className="mt-0.5 h-5 w-5 text-mineral" />
            <div>
              <p className="text-sm font-semibold text-ink">Audit-ready Evidence Passport</p>
              <p className="mt-1 text-xs leading-5 text-slate-600">Prepared for supervisor, co-author, journal, and integrity review workflows.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ExportCoverPlaceholder({ className }: { className?: string }) {
  return (
    <div className={cn("rounded-lg border border-slate-200 bg-paper p-5", className)}>
      <div className="flex items-center gap-3">
        <BrandMark />
        <div>
          <p className="text-sm font-semibold text-ink">ScholaSeal</p>
          <p className="text-xs text-slate-600">Research Integrity Export Pack</p>
        </div>
      </div>
      <div className="mt-6 space-y-2">
        <div className="h-2 rounded-full bg-slate-200" />
        <div className="h-2 w-10/12 rounded-full bg-slate-200" />
        <div className="h-2 w-7/12 rounded-full bg-slate-200" />
      </div>
    </div>
  );
}

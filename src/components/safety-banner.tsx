import { ShieldAlert } from "lucide-react";

export function SafetyBanner() {
  return (
    <div className="border-y border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 sm:px-6">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-2 font-semibold">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
          Responsible AI workflow
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-amber-900">
          <span>Author verification required.</span>
          <span>AI-assisted support, not authorship replacement.</span>
          <span>Check every claim against its source.</span>
          <span>ScholaSeal does not guarantee publication or peer-review acceptance.</span>
        </div>
      </div>
    </div>
  );
}

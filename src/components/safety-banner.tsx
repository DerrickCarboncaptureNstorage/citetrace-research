import { ShieldAlert } from "lucide-react";

export function SafetyBanner() {
  return (
    <div className="border-y border-amber-200 bg-amber-50 px-6 py-3 text-sm text-amber-950">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3">
        <ShieldAlert className="h-5 w-5" />
        <span>Author verification required.</span>
        <span>AI-assisted draft support, not authorship replacement.</span>
        <span>Every claim should be checked against its source.</span>
        <span>CiteTrace does not guarantee publication or peer-review acceptance.</span>
      </div>
    </div>
  );
}

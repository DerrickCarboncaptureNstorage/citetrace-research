export default function Loading() {
  return (
    <div className="min-h-screen bg-paper px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-7xl">
        <div className="h-6 w-48 animate-pulse rounded bg-slate-200" />
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          <div className="h-48 animate-pulse rounded-lg border border-slate-200 bg-white" />
          <div className="h-48 animate-pulse rounded-lg border border-slate-200 bg-white" />
        </div>
      </div>
    </div>
  );
}

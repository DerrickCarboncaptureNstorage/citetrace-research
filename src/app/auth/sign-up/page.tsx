import { AppShell } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { isSupabaseConfigured } from "@/lib/supabase/server";
import { AuthForm } from "../auth-form";

export const dynamic = "force-dynamic";

export default async function SignUpPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;

  return (
    <AppShell>
      <main className="mx-auto max-w-xl px-4 py-10 sm:px-6">
        <Badge tone="info">Create researcher workspace</Badge>
        <h1 className="mt-3 text-3xl font-semibold text-ink">Create your ScholaSeal account</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Use a real account to keep manuscript projects and evidence scoped to your authenticated Supabase user.
        </p>
        <div className="mt-8">
          <AuthForm mode="sign-up" nextPath={next ?? "/dashboard"} supabaseConfigured={isSupabaseConfigured()} />
        </div>
      </main>
    </AppShell>
  );
}

import { AppShell } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { isSupabaseConfigured } from "@/lib/supabase/server";
import { AuthForm } from "../auth-form";

export const dynamic = "force-dynamic";

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;

  return (
    <AppShell>
      <main className="mx-auto max-w-xl px-4 py-10 sm:px-6">
        <Badge tone="info">Research workspace access</Badge>
        <h1 className="mt-3 text-3xl font-semibold text-ink">Sign in to ScholaSeal</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Sign in to save projects, evidence rows, manuscript sections, and audit events under your Supabase user.
        </p>
        <div className="mt-8">
          <AuthForm mode="sign-in" nextPath={next ?? "/dashboard"} supabaseConfigured={isSupabaseConfigured()} />
        </div>
      </main>
    </AppShell>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function AuthForm({ mode, nextPath, supabaseConfigured }: { mode: "sign-in" | "sign-up"; nextPath: string; supabaseConfigured: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const isSignUp = mode === "sign-up";

  return (
    <Card>
      <CardBody>
        {!supabaseConfigured ? (
          <Notice title="Demo mode available" tone="info" className="mb-6">
            Supabase environment variables are not configured. You can still explore the MVP with demo fallback data from the dashboard.
          </Notice>
        ) : null}
        {message ? (
          <div className="mb-6 rounded-md border border-cyan-200 bg-cyan-50 p-4 text-sm text-cyan-950">{message}</div>
        ) : null}
        <form
          className="grid gap-5"
          onSubmit={(event) => {
            event.preventDefault();
            startTransition(async () => {
              const supabase = createSupabaseBrowserClient();
              if (!supabase) {
                router.push("/dashboard");
                return;
              }

              const result = isSignUp
                ? await supabase.auth.signUp({ email, password })
                : await supabase.auth.signInWithPassword({ email, password });

              if (result.error) {
                setMessage(result.error.message);
                return;
              }

              setMessage(isSignUp ? "Account created. If email confirmation is enabled, verify your email before signing in." : "Signed in successfully.");
              router.refresh();
              router.push(nextPath);
            });
          }}
        >
          <label className="grid gap-1 text-sm font-medium text-ink">
            Email
            <input className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-mineral focus:ring-2 focus:ring-cyan-100" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </label>
          <label className="grid gap-1 text-sm font-medium text-ink">
            Password
            <input className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-mineral focus:ring-2 focus:ring-cyan-100" type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={6} required />
          </label>
          <Button type="submit" disabled={isPending || !supabaseConfigured}>
            {isPending ? "Working..." : isSignUp ? "Sign up" : "Sign in"}
          </Button>
        </form>
        <p className="mt-5 text-sm text-slate-600">
          {isSignUp ? "Already have an account?" : "Need an account?"}{" "}
          <Link className="font-semibold text-mineral" href={isSignUp ? `/auth/sign-in?next=${encodeURIComponent(nextPath)}` : `/auth/sign-up?next=${encodeURIComponent(nextPath)}`}>
            {isSignUp ? "Sign in" : "Sign up"}
          </Link>
        </p>
      </CardBody>
    </Card>
  );
}

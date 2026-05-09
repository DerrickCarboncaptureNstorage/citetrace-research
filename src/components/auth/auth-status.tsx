import { ButtonLink } from "@/components/ui/button";
import { getCurrentUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { SignOutButton } from "./sign-out-button";

export async function AuthStatus() {
  if (!isSupabaseConfigured()) {
    return (
      <span className="rounded-md border border-cyan-200 bg-cyan-50 px-3 py-2 text-xs font-semibold text-cyan-900">
        Demo mode
      </span>
    );
  }

  const { user } = await getCurrentUser();

  if (!user) {
    return <ButtonLink href="/auth/sign-in" variant="secondary">Sign in</ButtonLink>;
  }

  return (
    <div className="flex items-center gap-2">
      <span className="hidden max-w-44 truncate text-sm text-slate-600 lg:inline">{user.email}</span>
      <SignOutButton />
    </div>
  );
}

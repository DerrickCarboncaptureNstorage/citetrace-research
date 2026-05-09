import { redirect } from "next/navigation";
import { getCurrentUser, isSupabaseConfigured } from "@/lib/supabase/server";

export async function requireUserOrDemo(nextPath: string) {
  if (!isSupabaseConfigured()) {
    return { user: null, mode: "mock" as const };
  }

  const { user } = await getCurrentUser();
  if (!user) {
    redirect(`/auth/sign-in?next=${encodeURIComponent(nextPath)}`);
  }

  return { user, mode: "supabase" as const };
}

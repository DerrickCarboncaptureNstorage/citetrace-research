import { cookies } from "next/headers";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseStorageKey, isSupabaseConfigured } from "./config";

export { isSupabaseConfigured };

export async function createSupabaseServerClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return null;
  }

  const cookieStore = await cookies();
  const storageKey = getSupabaseStorageKey();

  return createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: false,
      detectSessionInUrl: false,
      storageKey,
      storage: {
        getItem: (key) => {
          const value = cookieStore.get(key)?.value;
          return value ? decodeURIComponent(value) : null;
        },
        setItem: (key, value) => {
          try {
            cookieStore.set(key, encodeURIComponent(value), {
              path: "/",
              sameSite: "lax",
              secure: process.env.NODE_ENV === "production",
              maxAge: 60 * 60 * 24 * 30
            });
          } catch {
            // Server components cannot set cookies. Server actions and route handlers can.
          }
        },
        removeItem: (key) => {
          try {
            cookieStore.delete(key);
          } catch {
            // Server components cannot delete cookies.
          }
        }
      }
    }
  });
}

export async function getCurrentUser() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { user: null, mode: "mock" as const };
  }

  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    return { user: null, mode: "supabase" as const };
  }

  return { user: data.user, mode: "supabase" as const };
}

import { createClient } from "@supabase/supabase-js";
import { getSupabaseStorageKey } from "./config";

export function createSupabaseBrowserClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return null;
  }

  const storageKey = getSupabaseStorageKey();

  return createClient(url, anonKey, {
    auth: {
      storageKey,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storage: {
        getItem: (key) => {
          if (typeof document === "undefined") {
            return null;
          }
          const value = document.cookie
            .split("; ")
            .find((row) => row.startsWith(`${key}=`))
            ?.split("=")[1];
          return value ? decodeURIComponent(value) : null;
        },
        setItem: (key, value) => {
          if (typeof document === "undefined") {
            return;
          }
          document.cookie = `${key}=${encodeURIComponent(value)}; path=/; max-age=${60 * 60 * 24 * 30}; samesite=lax`;
        },
        removeItem: (key) => {
          if (typeof document === "undefined") {
            return;
          }
          document.cookie = `${key}=; path=/; max-age=0; samesite=lax`;
        }
      }
    }
  });
}

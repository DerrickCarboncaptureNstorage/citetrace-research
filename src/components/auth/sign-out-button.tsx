"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function SignOutButton() {
  const router = useRouter();

  return (
    <Button
      type="button"
      variant="subtle"
      onClick={async () => {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          await supabase.auth.signOut();
        }
        router.refresh();
        router.push("/");
      }}
    >
      <LogOut className="h-4 w-4" />
      Sign out
    </Button>
  );
}

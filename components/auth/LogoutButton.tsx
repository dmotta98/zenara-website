"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

export function LogoutButton({ className = "" }: { className?: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);
    const supabase = getSupabaseBrowserClient();
    await supabase.auth.signOut();
    // Redirect to home on logout (not back to the page they were on — that
    // page may be /portal, which would just bounce them straight to
    // /ingresar via middleware).
    router.push("/");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      className={`text-xs font-semibold uppercase tracking-wide text-ink/80 hover:text-terracotta disabled:opacity-50 ${className}`}
    >
      {loading ? "Saliendo…" : "Salir"}
    </button>
  );
}

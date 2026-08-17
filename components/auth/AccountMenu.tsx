"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

export function AccountMenu({ className = "" }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (!open) return;

    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  async function handleLogout() {
    setLoading(true);
    const supabase = getSupabaseBrowserClient();
    await supabase.auth.signOut();
    // Redirect to home on logout, not back to wherever they were — that page
    // may be /portal, which would just bounce them straight to /ingresar.
    router.push("/");
    router.refresh();
  }

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-light-brown bg-beige px-4 py-2 text-xs font-semibold uppercase tracking-wide text-ink/80 hover:bg-light-brown/40 hover:text-terracotta"
      >
        Mi cuenta
        <span aria-hidden="true" className="text-[10px]">
          {open ? "▲" : "▼"}
        </span>
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-44 overflow-hidden rounded-xl bg-white py-1 shadow-lg ring-1 ring-light-brown/20"
        >
          <Link
            href="/portal"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="block px-4 py-2 text-xs font-semibold uppercase tracking-wide text-ink/80 hover:bg-beige hover:text-terracotta"
          >
            Ver mi perfil
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={handleLogout}
            disabled={loading}
            className="block w-full px-4 py-2 text-left text-xs font-semibold uppercase tracking-wide text-ink/80 hover:bg-beige hover:text-terracotta disabled:opacity-50"
          >
            {loading ? "Saliendo…" : "Cerrar sesión"}
          </button>
        </div>
      ) : null}
    </div>
  );
}

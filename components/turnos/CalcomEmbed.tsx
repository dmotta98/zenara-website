"use client";

import { useEffect, useState } from "react";
import Cal, { getCalApi } from "@calcom/embed-react";

// Plain <iframe src="https://cal.com/..."> clips content to a fixed height
// and gets its own inner scrollbar (bad on mobile: scroll-within-scroll).
// The official embed SDK resizes its iframe to match content height instead,
// so the page scrolls normally — as long as we don't force a fixed height
// on the container ourselves (see docs/05-booking-integration.md).
const MIN_VISIBLE_MS = 2500;

export function CalcomEmbed({
  calLink,
  prefill,
}: {
  calLink: string;
  /** Skips retyping name/email for a signed-in client (see app/turnos/page.tsx). */
  prefill?: { name?: string; email?: string };
}) {
  const [minTimeElapsed, setMinTimeElapsed] = useState(false);

  useEffect(() => {
    (async () => {
      const cal = await getCalApi();
      cal("ui", {
        theme: "light",
        styles: { branding: { brandColor: "#B5643C" } },
      });
    })();

    const timer = setTimeout(() => setMinTimeElapsed(true), MIN_VISIBLE_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="relative">
      <div
        className={`absolute inset-0 flex flex-col items-center justify-center gap-3 bg-beige transition-opacity duration-300 ${
          minTimeElapsed ? "pointer-events-none opacity-0" : "opacity-100"
        }`}
      >
        <span className="h-8 w-8 animate-spin rounded-full border-2 border-light-brown/40 border-t-terracotta" />
        <p className="text-sm text-ink/60">Buscando disponibilidad…</p>
      </div>
      <div className={`min-h-[480px] transition-opacity duration-300 ${minTimeElapsed ? "opacity-100" : "opacity-0"}`}>
        <Cal
          calLink={calLink}
          style={{ width: "100%", overflow: "visible" }}
          config={{
            layout: "month_view",
            ...(prefill?.name ? { name: prefill.name } : {}),
            ...(prefill?.email ? { email: prefill.email } : {}),
          }}
        />
      </div>
    </div>
  );
}

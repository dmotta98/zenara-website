"use client";

import { useEffect, useId, useReducer, useRef, useState } from "react";
import Cal, { getCalApi } from "@calcom/embed-react";
import { EmbedCollapse } from "@/components/turnos/EmbedCollapse";
import {
  collapseReducer,
  collapsedHeightFor,
  initialCollapseState,
  shouldClip,
} from "@/components/turnos/embed-collapse";

// Plain <iframe src="https://cal.com/..."> clips content to a fixed height
// and gets its own inner scrollbar (bad on mobile: scroll-within-scroll).
// The official embed SDK resizes its iframe to match content height instead,
// so the page scrolls normally — as long as we don't force a fixed height
// on the container ourselves (see docs/05-booking-integration.md). The one
// exception is the "Ver más horarios" collapse (EmbedCollapse), which clips
// long slot lists behind an explicit button and never clips the form.
const MIN_VISIBLE_MS = 2500;

// Cal.com's own event payload — see https://cal.com/help/embedding/embed-events
// ("bookingSuccessfulV2"). Only the fields we actually use.
export type CalcomBookingSuccess = {
  uid?: string;
  title?: string;
  startTime?: string;
  endTime?: string;
};

export function CalcomEmbed({
  calLink,
  prefill,
  onBookingSuccessful,
}: {
  calLink: string;
  /** Skips retyping name/email for a signed-in client (see app/turnos/page.tsx). */
  prefill?: { name?: string; email?: string };
  /** Fires once a booking is confirmed — used to show the post-booking WhatsApp panel. */
  onBookingSuccessful?: (booking: CalcomBookingSuccess) => void;
}) {
  const [minTimeElapsed, setMinTimeElapsed] = useState(false);

  // "Ver más horarios" collapse. No explicit reset on calLink change is
  // needed: TurnosBooking keys this component by calLink, so a new location
  // or duration remounts it collapsed.
  const regionId = useId();
  const regionRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [collapse, dispatchCollapse] = useReducer(collapseReducer, initialCollapseState);
  const [contentWidth, setContentWidth] = useState(0);
  const collapsedHeight = collapsedHeightFor(contentWidth);

  // The SDK sets the iframe's inline height on every Cal.com
  // __dimensionChanged; observing our wrapper catches all of those without
  // depending on that internal event.
  useEffect(() => {
    const el = contentRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setContentWidth(width);
      dispatchCollapse({
        type: "measured",
        height: Math.round(height),
        threshold: collapsedHeightFor(width),
        now: performance.now(),
      });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  function handleToggle() {
    const collapsing = collapse.expanded;
    dispatchCollapse({ type: "toggled" });
    // Collapsing from far down the slot list would leave the reader below
    // the (now much shorter) embed: bring its top back into view.
    const region = regionRef.current;
    if (collapsing && region && region.getBoundingClientRect().top < 0) {
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      region.scrollIntoView({ block: "start", behavior: reduceMotion ? "auto" : "smooth" });
    }
  }

  // Kept in a ref instead of the effect's dep array on purpose: TurnosBooking
  // passes a fresh callback reference on nearly every render (it's an inline
  // function), and re-running the effect would churn Cal.com "on"/"off"
  // registrations for no reason.
  const onBookingSuccessfulRef = useRef(onBookingSuccessful);
  useEffect(() => {
    onBookingSuccessfulRef.current = onBookingSuccessful;
  }, [onBookingSuccessful]);

  // Both event names below can fire for the same booking; remember the last
  // one we forwarded so the parent only sees it once.
  const lastBookingKeyRef = useRef<string | null>(null);

  useEffect(() => {
    // getCalApi() resolves a global, namespace-wide API, so listeners outlive
    // this component unless removed. TurnosBooking remounts us per duration
    // tab (key={active.duration}), so without cleanup they'd accumulate and a
    // single booking would call the callback once per past mount.
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    const handler = (event: CustomEvent) => {
      const data: CalcomBookingSuccess = event.detail?.data ?? {};
      const key = data.uid ?? data.startTime ?? "unknown";
      if (lastBookingKeyRef.current === key) return;
      lastBookingKeyRef.current = key;
      dispatchCollapse({ type: "bookingSucceeded" });
      onBookingSuccessfulRef.current?.(data);
    };

    // Cal.com has no "slot selected" event. "__routeChanged" (internal, but
    // the SDK itself relies on it) fires on every booker navigation: date,
    // month, slot -> booking form, "Atrás". The collapse reducer uses it to
    // tell navigation-driven height changes (keep collapsed) from
    // unexplained growth such as form errors (auto-expand).
    const routeHandler = () => dispatchCollapse({ type: "routeChanged", now: performance.now() });

    (async () => {
      const cal = await getCalApi();
      if (cancelled) return;
      cal("ui", {
        theme: "light",
        styles: { branding: { brandColor: "#B5643C" } },
      });

      // "bookingSuccessful" is deprecated in favor of "bookingSuccessfulV2",
      // but we listen for both — cheap safety net in case the embed version
      // resolved at runtime still fires the old name.
      cal("on", { action: "bookingSuccessfulV2", callback: handler });
      cal("on", { action: "bookingSuccessful", callback: handler });
      cal("on", { action: "__routeChanged", callback: routeHandler });
      unsubscribe = () => {
        cal("off", { action: "bookingSuccessfulV2", callback: handler });
        cal("off", { action: "bookingSuccessful", callback: handler });
        cal("off", { action: "__routeChanged", callback: routeHandler });
      };
    })();

    const timer = setTimeout(() => setMinTimeElapsed(true), MIN_VISIBLE_MS);
    return () => {
      cancelled = true;
      unsubscribe?.();
      clearTimeout(timer);
    };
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
      <EmbedCollapse
        regionId={regionId}
        regionRef={regionRef}
        canCollapse={shouldClip(collapse.height, collapsedHeight)}
        expanded={collapse.expanded}
        collapsedHeight={collapsedHeight}
        onToggle={handleToggle}
      >
        <div
          ref={contentRef}
          className={`min-h-[480px] transition-opacity duration-300 ${minTimeElapsed ? "opacity-100" : "opacity-0"}`}
        >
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
      </EmbedCollapse>
    </div>
  );
}

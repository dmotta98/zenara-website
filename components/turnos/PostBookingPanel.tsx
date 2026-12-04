"use client";

import { useState } from "react";
import { LinkButton } from "@/components/ui/Button";
import { buildWhatsappUrl, formatBookingDateTime } from "@/lib/post-booking";

// Shown in place of the Cal.com embed right after a booking is confirmed
// (TurnosBooking listens for the embed's bookingSuccessful event). There's no
// payment processor wired up yet (see docs/06-payments.md — Mercado Pago is
// Phase 4), so this is the honest interim step: hand the masseuse full
// context via a pre-filled WhatsApp message instead of pretending payment is
// handled. The "cuponera" checkbox is informational only — there's no
// session_packages table yet to validate or deduct against (tracked as a
// separate follow-up, see docs/08-roadmap.md item 15/16).
export function PostBookingPanel({
  serviceLabel,
  startTime,
  clientName,
  onReset,
}: {
  serviceLabel: string;
  startTime?: string;
  clientName?: string;
  onReset: () => void;
}) {
  const [isPackage, setIsPackage] = useState(false);
  const when = formatBookingDateTime(startTime);

  return (
    <div className="rounded-3xl bg-beige p-6 ring-1 ring-light-brown/20">
      <p className="text-xs font-semibold uppercase tracking-wide text-terracotta">Turno reservado</p>
      <h3 className="mt-1 text-lg font-semibold text-ink">{serviceLabel}</h3>
      {when ? <p className="mt-1 text-sm text-ink/70">{when}</p> : null}

      <p className="mt-4 text-sm text-ink/80">
        El pago queda pendiente. Coordinalo por WhatsApp para que la masajista tenga todo el contexto antes de tu
        turno.
      </p>

      <label className="mt-4 flex items-center gap-2 text-sm text-ink/80">
        <input
          type="checkbox"
          checked={isPackage}
          onChange={(event) => setIsPackage(event.target.checked)}
          className="h-4 w-4 rounded border-light-brown/40 text-terracotta focus:ring-terracotta/30"
        />
        Es parte de una cuponera que ya tengo
      </label>

      <div className="mt-5 flex flex-wrap gap-3">
        <LinkButton
          href={buildWhatsappUrl({ serviceLabel, when, clientName, isPackage })}
          target="_blank"
          rel="noopener noreferrer"
        >
          Coordinar pago por WhatsApp →
        </LinkButton>
        <button
          type="button"
          onClick={onReset}
          className="rounded-full border border-light-brown/50 bg-white px-4 py-2 text-xs font-semibold text-ink hover:bg-cream"
        >
          Reservar otro turno
        </button>
      </div>
    </div>
  );
}

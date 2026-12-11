"use client";

import { useEffect, useRef, useState } from "react";
import { CANCELLATION_POLICY_TEXT, RECEIPT_REQUIRED_TEXT, SHORT_NOTICE_TEXT } from "@/lib/data/payment";
import { formatUyu } from "@/lib/data/services";
import { paymentBreakdown, readPaymentConfig, type PaymentConfig } from "@/lib/payment";
import { buildBookingReference, buildWhatsappUrl, formatBookingDateTime, isShortNotice } from "@/lib/post-booking";

// Shown in place of the Cal.com embed right after a booking (TurnosBooking
// listens for the embed's bookingSuccessful event). Zenara only takes bank
// transfers: event types use Cal.com "Requires confirmation", so the slot is
// held but PENDING until the owner sees the deposit and confirms in Cal.com
// (Cal.com then emails the client). See docs/05-booking-integration.md.
// The "cuponera" checkbox only changes the WhatsApp message — there's no
// session_packages table yet to validate against (docs/08-roadmap.md 15/16).
export function PostBookingPanel({
  serviceLabel,
  durationMinutes,
  bookingUid,
  startTime,
  clientName,
  onReset,
  paymentConfig = readPaymentConfig(),
}: {
  serviceLabel: string;
  durationMinutes?: number;
  bookingUid?: string;
  startTime?: string;
  clientName?: string;
  onReset: () => void;
  /** Injectable for previews/tests; defaults to the NEXT_PUBLIC_PAYMENT_* build variables. */
  paymentConfig?: PaymentConfig;
}) {
  const [isPackage, setIsPackage] = useState(false);
  const when = formatBookingDateTime(startTime);
  const payment = paymentBreakdown(durationMinutes);
  const reference = buildBookingReference({ uid: bookingUid, startTime, durationMinutes });
  const bank = paymentConfig.configured ? paymentConfig : null;
  // Client-only render (shown after the embed's success event), so reading
  // the clock here can't cause a hydration mismatch.
  const shortNotice = isShortNotice(startTime);

  const whatsappHref = buildWhatsappUrl({
    serviceLabel,
    when,
    clientName,
    isPackage,
    payment,
    reference,
    hasBankDetails: bank !== null,
  });
  const ctaLabel = isPackage
    ? "Avisar por WhatsApp"
    : bank
      ? "Enviar comprobante por WhatsApp"
      : "Pedinos los datos para transferir por WhatsApp";

  return (
    <div className="rounded-3xl bg-beige p-5 ring-1 ring-light-brown/20 sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-wide text-terracotta-dark">Pago pendiente</p>
      <h3 className="mt-2 text-2xl text-ink">Tu turno está reservado, falta el pago para confirmarlo</h3>
      <p className="mt-3 text-sm text-ink/80">
        Guardamos tu horario. Lo confirmamos cuando recibamos el comprobante de la seña, y te llega un email.
      </p>

      <dl className="mt-5 divide-y divide-light-brown/20 rounded-2xl bg-white px-4 text-sm">
        <SummaryRow label="Servicio" value={serviceLabel} />
        {when ? <SummaryRow label="Fecha y hora" value={when} /> : null}
        {reference ? <SummaryRow label="Referencia" value={reference} /> : null}
        {payment ? (
          <div className="py-3">
            <dt className="text-ink/70">{payment.balance > 0 ? "Seña a transferir" : "Monto a transferir"}</dt>
            <dd className="mt-0.5 text-2xl font-semibold text-ink">{formatUyu(payment.deposit)}</dd>
            {payment.balance > 0 ? (
              <dd className="mt-1 text-ink/70">
                Total de la sesión {formatUyu(payment.total)}; el resto ({formatUyu(payment.balance)}) se abona en la
                sesión.
              </dd>
            ) : null}
            {shortNotice ? (
              <dd className="mt-3 rounded-xl bg-beige px-3 py-2 font-semibold text-terracotta-dark">
                {SHORT_NOTICE_TEXT}
              </dd>
            ) : null}
          </div>
        ) : null}
      </dl>

      {bank ? (
        <section className="mt-6" aria-labelledby="transfer-details-heading">
          <h4 id="transfer-details-heading" className="text-base font-semibold text-ink">
            Datos para transferir
          </h4>
          <dl className="mt-3 divide-y divide-light-brown/20 rounded-2xl bg-white px-4 text-sm">
            <SummaryRow label="Banco" value={bank.bankName} />
            {bank.accountType ? <SummaryRow label="Tipo de cuenta" value={bank.accountType} /> : null}
            {bank.currency ? <SummaryRow label="Moneda" value={bank.currency} /> : null}
            <SummaryRow label="Titular" value={bank.accountHolder} />
            {bank.accountNumber ? (
              <CopyRow label="Número de cuenta" value={bank.accountNumber} copyLabel="Copiar número de cuenta" />
            ) : null}
            {bank.alias ? <CopyRow label="Alias" value={bank.alias} copyLabel="Copiar alias" /> : null}
          </dl>
        </section>
      ) : (
        <p className="mt-6 text-sm text-ink/80">
          Escribinos por WhatsApp y te pasamos los datos para transferir la seña.
        </p>
      )}

      <label className="mt-5 flex min-h-11 items-center gap-3 text-sm text-ink/80">
        <input
          type="checkbox"
          checked={isPackage}
          onChange={(event) => setIsPackage(event.target.checked)}
          className="h-5 w-5 shrink-0 rounded border-light-brown/40 text-terracotta focus:ring-terracotta/30"
        />
        Es parte de una cuponera que ya tengo
      </label>

      <div className="mt-4 rounded-2xl bg-white p-4 ring-1 ring-terracotta-dark/30 sm:p-5">
        <p className="text-base font-semibold text-ink">{RECEIPT_REQUIRED_TEXT}</p>
        {/* terracotta-dark, not the primary terracotta: cream on terracotta is
            ~3.7:1, below AA for 14px text; on terracotta-dark it's ~6.5:1. */}
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 flex min-h-12 w-full items-center justify-center rounded-full bg-terracotta-dark px-6 py-3 text-center text-base font-semibold text-cream transition-colors hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-dark"
        >
          {ctaLabel}
        </a>
      </div>

      <button
        type="button"
        onClick={onReset}
        className="mt-3 inline-flex min-h-11 items-center px-1 text-sm font-semibold text-ink underline underline-offset-4 hover:text-terracotta-dark"
      >
        Reservar otro turno
      </button>

      <p className="mt-4 text-xs text-ink/70">{CANCELLATION_POLICY_TEXT}</p>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 py-3 sm:flex-row sm:justify-between sm:gap-4">
      <dt className="text-ink/70">{label}</dt>
      <dd className="font-semibold break-words text-ink sm:text-right">{value}</dd>
    </div>
  );
}

function CopyRow({ label, value, copyLabel }: { label: string; value: string; copyLabel: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (resetTimer.current) clearTimeout(resetTimer.current);
  }, []);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setStatus("copied");
    } catch {
      setStatus("error");
    }
    if (resetTimer.current) clearTimeout(resetTimer.current);
    resetTimer.current = setTimeout(() => setStatus("idle"), 2500);
  }

  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <div className="min-w-0">
        <dt className="text-ink/70">{label}</dt>
        <dd className="font-semibold break-all text-ink tabular-nums">{value}</dd>
      </div>
      <div className="flex shrink-0 flex-col items-end">
        <button
          type="button"
          onClick={handleCopy}
          aria-label={copyLabel}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-light-brown bg-beige px-4 text-xs font-semibold text-ink hover:bg-cream"
        >
          {status === "copied" ? "Copiado" : "Copiar"}
        </button>
        <span role="status" aria-live="polite" className="sr-only">
          {status === "copied" ? `${label} copiado` : status === "error" ? "No se pudo copiar" : ""}
        </span>
        {status === "error" ? <span className="mt-1 text-xs text-ink/70">Copialo a mano</span> : null}
      </div>
    </div>
  );
}

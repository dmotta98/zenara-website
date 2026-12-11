import { contactInfo } from "@/lib/data/contact-info";
import { formatUyu } from "@/lib/data/services";
import type { PaymentBreakdown } from "@/lib/payment";
import { SHORT_NOTICE_HOURS } from "@/lib/data/payment";

// Pure helpers for components/turnos/PostBookingPanel.tsx, kept here so they
// can be unit-tested without rendering React.

/**
 * Human-readable Spanish date/time for a Cal.com booking start time.
 * `timeZone` defaults to the runtime's local zone (the visitor's browser);
 * it's only overridable so tests can be deterministic.
 */
export function formatBookingDateTime(startTime?: string, timeZone?: string) {
  if (!startTime) return null;
  const date = new Date(startTime);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("es-UY", {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    ...(timeZone ? { timeZone } : {}),
  }).format(date);
}

// Bookings happen in Uruguay; the fallback reference uses the studio's local
// time so the owner can match it against her Cal.com calendar.
const STUDIO_TIME_ZONE = "America/Montevideo";

/**
 * Short reference the client quotes when sending the transfer receipt: the
 * first 8 characters of the Cal.com booking uid (from the embed's success
 * event) or, if the embed didn't send one, `YYYYMMDD-HHmm[-duration]`.
 */
export function buildBookingReference({
  uid,
  startTime,
  durationMinutes,
}: {
  uid?: string;
  startTime?: string;
  durationMinutes?: number;
}): string | null {
  const trimmedUid = uid?.trim();
  if (trimmedUid) return trimmedUid.slice(0, 8);

  if (!startTime) return null;
  const date = new Date(startTime);
  if (Number.isNaN(date.getTime())) return null;

  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: STUDIO_TIME_ZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(date)
      .map((part) => [part.type, part.value])
  );
  const stamp = `${parts.year}${parts.month}${parts.day}-${parts.hour}${parts.minute}`;
  return durationMinutes ? `${stamp}-${durationMinutes}` : stamp;
}

/**
 * WhatsApp deep link with a pre-filled message for the bank-transfer step:
 * send the receipt (bank details shown), ask for the details (none
 * configured), or flag the booking as part of a cuponera (no deposit).
 */
export function buildWhatsappUrl({
  serviceLabel,
  when,
  clientName,
  isPackage,
  payment,
  reference,
  hasBankDetails,
}: {
  serviceLabel: string;
  when: string | null;
  clientName?: string;
  isPackage: boolean;
  payment: PaymentBreakdown | null;
  reference: string | null;
  hasBankDetails: boolean;
}) {
  const closing = isPackage
    ? "Es parte de una cuponera que ya tengo."
    : hasBankDetails
      ? "Te envío el comprobante de la transferencia."
      : "¿Me pasás los datos para transferir?";
  const lines = [
    `Hola!${clientName ? ` Soy ${clientName}.` : ""} Reservé ${serviceLabel}${when ? ` para el ${when}` : ""}.`,
    isPackage || !payment
      ? null
      : payment.balance > 0
        ? `Seña: ${formatUyu(payment.deposit)} (total ${formatUyu(payment.total)}).`
        : `Monto: ${formatUyu(payment.total)}.`,
    reference ? `Referencia: ${reference}.` : null,
    closing,
  ];
  const text = encodeURIComponent(lines.filter(Boolean).join(" "));
  const separator = contactInfo.whatsappUrl.includes("?") ? "&" : "?";
  return `${contactInfo.whatsappUrl}${separator}text=${text}`;
}

/**
 * True when the session starts less than SHORT_NOTICE_HOURS from `now` (or is
 * already past), i.e. the seña isn't refundable. Compares absolute instants,
 * so it's independent of the visitor's time zone. False for a missing or
 * invalid start time (no notice rather than a wrong one).
 */
export function isShortNotice(startTime?: string, now: Date = new Date()): boolean {
  if (!startTime) return false;
  const start = new Date(startTime).getTime();
  if (Number.isNaN(start)) return false;
  return start - now.getTime() < SHORT_NOTICE_HOURS * 60 * 60 * 1000;
}

import { contactInfo } from "@/lib/data/contact-info";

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

/** WhatsApp deep link with a pre-filled message to arrange payment for a booking. */
export function buildWhatsappUrl({
  serviceLabel,
  when,
  clientName,
  isPackage,
}: {
  serviceLabel: string;
  when: string | null;
  clientName?: string;
  isPackage: boolean;
}) {
  const lines = [
    `Hola!${clientName ? ` Soy ${clientName}.` : ""} Acabo de reservar: ${serviceLabel}${when ? `, el ${when}` : ""}.`,
    isPackage ? "Es parte de una cuponera que ya tengo." : "¿Coordinamos el pago?",
  ];
  const text = encodeURIComponent(lines.join(" "));
  const separator = contactInfo.whatsappUrl.includes("?") ? "&" : "?";
  return `${contactInfo.whatsappUrl}${separator}text=${text}`;
}

/**
 * Bank-transfer payment policy shown after a booking (components/turnos/PostBookingPanel.tsx).
 * Bank details themselves are NOT here: they come from NEXT_PUBLIC_PAYMENT_*
 * build variables (see lib/payment.ts), so the owner's data stays out of the repo.
 * All values below are owner-confirmed (2026-12-11).
 */

/** Deposit ("seña") transferred to confirm a booking, as a share of the single-session price. */
export const DEPOSIT_RATE = 0.5;

/** The receipt is due right after booking; the owner only confirms in Cal.com once she has it. */
export const RECEIPT_REQUIRED_TEXT =
  "Enviá el comprobante ahora para confirmar tu turno. Sin comprobante, el turno no se confirma.";

/** Sessions starting within this many hours of booking get SHORT_NOTICE_TEXT. */
export const SHORT_NOTICE_HOURS = 24;

export const SHORT_NOTICE_TEXT = "Como tu turno es dentro de las próximas 24 horas, la seña no es reembolsable.";

export const CANCELLATION_POLICY_TEXT =
  "Podés cancelar o reprogramar con al menos 24 horas de anticipación. Si cancelás con menos tiempo, la seña no se devuelve.";

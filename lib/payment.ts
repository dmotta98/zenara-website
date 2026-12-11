import { services } from "@/lib/data/services";
import { DEPOSIT_RATE } from "@/lib/data/payment";

// Pure helpers for the bank-transfer payment step shown after a booking
// (components/turnos/PostBookingPanel.tsx). See docs/05-booking-integration.md.

export type PaymentConfig =
  | {
      configured: true;
      bankName: string;
      accountHolder: string;
      accountType?: string;
      currency?: string;
      accountNumber?: string;
      alias?: string;
    }
  | { configured: false };

type RawPaymentConfig = {
  bankName?: string;
  accountHolder?: string;
  accountType?: string;
  currency?: string;
  accountNumber?: string;
  alias?: string;
};

function clean(value?: string) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

/**
 * Bank details are all-or-nothing: bank name, account holder and at least one
 * of account number / alias (account type, currency and alias are optional).
 * Anything less counts as unconfigured so the UI never shows a half-filled
 * transfer block.
 */
export function parsePaymentConfig(raw: RawPaymentConfig): PaymentConfig {
  const bankName = clean(raw.bankName);
  const accountHolder = clean(raw.accountHolder);
  const accountType = clean(raw.accountType);
  const currency = clean(raw.currency);
  const accountNumber = clean(raw.accountNumber);
  const alias = clean(raw.alias);

  if (!bankName || !accountHolder || (!accountNumber && !alias)) return { configured: false };

  return {
    configured: true,
    bankName,
    accountHolder,
    ...(accountType ? { accountType } : {}),
    ...(currency ? { currency } : {}),
    ...(accountNumber ? { accountNumber } : {}),
    ...(alias ? { alias } : {}),
  };
}

/**
 * Reads the build-time bank variables. Each one is referenced literally so
 * Next inlines it into the client bundle (a dynamic `process.env[name]` would
 * be undefined in the browser). They're set per Worker in Workers Builds, so
 * the owner's bank data never lives in the repo.
 */
export function readPaymentConfig(): PaymentConfig {
  return parsePaymentConfig({
    bankName: process.env.NEXT_PUBLIC_PAYMENT_BANK_NAME,
    accountHolder: process.env.NEXT_PUBLIC_PAYMENT_ACCOUNT_HOLDER,
    accountType: process.env.NEXT_PUBLIC_PAYMENT_ACCOUNT_TYPE,
    currency: process.env.NEXT_PUBLIC_PAYMENT_CURRENCY,
    accountNumber: process.env.NEXT_PUBLIC_PAYMENT_ACCOUNT_NUMBER,
    alias: process.env.NEXT_PUBLIC_PAYMENT_ALIAS,
  });
}

export type PaymentBreakdown = {
  /** Single-session price. */
  total: number;
  /** Transferred up front to confirm the booking (whole pesos). */
  deposit: number;
  /** Paid at the session. */
  balance: number;
};

/**
 * Deposit split for one session of the given duration, based on the
 * single-session price in lib/data/services.ts. A rate outside (0, 1) means
 * the full price is paid up front. Null when no service matches the duration.
 */
export function paymentBreakdown(
  durationMinutes: number | undefined,
  { depositRate = DEPOSIT_RATE }: { depositRate?: number } = {}
): PaymentBreakdown | null {
  const total = services
    .find((service) => service.durationMinutes === durationMinutes)
    ?.tiers.find((tier) => tier.sessions === 1)?.total;
  if (total === undefined) return null;

  const isPartial = Number.isFinite(depositRate) && depositRate > 0 && depositRate < 1;
  const deposit = isPartial ? Math.round(total * depositRate) : total;
  return { total, deposit, balance: total - deposit };
}

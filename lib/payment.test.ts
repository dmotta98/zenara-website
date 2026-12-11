import { describe, expect, it } from "vitest";
import { parsePaymentConfig, paymentBreakdown } from "./payment";
import { DEPOSIT_RATE } from "./data/payment";

// Obviously fake fixture values — never put the owner's real bank data in tests.
const full = {
  bankName: "Banco Ejemplo",
  accountType: "Cuenta de prueba",
  currency: "XXX",
  accountHolder: "Titular Ejemplo",
  accountNumber: "0000000",
  alias: "zenara.ejemplo",
};

describe("parsePaymentConfig", () => {
  it("returns every configured field, trimmed", () => {
    expect(
      parsePaymentConfig({
        bankName: "  Banco Ejemplo ",
        accountType: " Cuenta de prueba ",
        currency: " XXX",
        accountHolder: " Titular Ejemplo",
        accountNumber: "0000000 ",
        alias: " zenara.ejemplo ",
      })
    ).toEqual({ configured: true, ...full });
  });

  it("omits the optional fields (type, currency, alias) when blank", () => {
    const config = parsePaymentConfig({ ...full, accountType: undefined, currency: " ", alias: "" });

    expect(config).toEqual({
      configured: true,
      bankName: "Banco Ejemplo",
      accountHolder: "Titular Ejemplo",
      accountNumber: "0000000",
    });
    expect(config).not.toHaveProperty("alias");
    expect(config).not.toHaveProperty("accountType");
    expect(config).not.toHaveProperty("currency");
  });

  it("accepts an alias without an account number", () => {
    const config = parsePaymentConfig({ ...full, accountNumber: undefined });

    expect(config).toMatchObject({ configured: true, alias: "zenara.ejemplo" });
    expect(config).not.toHaveProperty("accountNumber");
  });

  it("is unconfigured when nothing is set", () => {
    expect(parsePaymentConfig({})).toEqual({ configured: false });
  });

  it.each([
    ["bank name", { ...full, bankName: "" }],
    ["account holder", { ...full, accountHolder: undefined }],
    ["both account number and alias", { ...full, accountNumber: " ", alias: undefined }],
  ])("is unconfigured when the %s is missing (never shows partial details)", (_label, input) => {
    expect(parsePaymentConfig(input)).toEqual({ configured: false });
  });
});

describe("paymentBreakdown", () => {
  it("uses a 50% deposit by default", () => {
    expect(DEPOSIT_RATE).toBe(0.5);
  });

  it.each([
    [30, 850, 425],
    [50, 1600, 800],
    [80, 2450, 1225],
  ])("for %i min: total %i, deposit %i, rest paid at the session", (duration, total, deposit) => {
    expect(paymentBreakdown(duration)).toEqual({ total, deposit, balance: total - deposit });
  });

  it("rounds the deposit to whole pesos and keeps deposit + balance = total", () => {
    const breakdown = paymentBreakdown(30, { depositRate: 0.33 });

    expect(breakdown).toEqual({ total: 850, deposit: 281, balance: 569 });
  });

  it("treats a rate of 1 (or an invalid rate) as paying the full price up front", () => {
    expect(paymentBreakdown(50, { depositRate: 1 })).toEqual({ total: 1600, deposit: 1600, balance: 0 });
    expect(paymentBreakdown(50, { depositRate: 0 })).toEqual({ total: 1600, deposit: 1600, balance: 0 });
    expect(paymentBreakdown(50, { depositRate: 1.5 })).toEqual({ total: 1600, deposit: 1600, balance: 0 });
    expect(paymentBreakdown(50, { depositRate: Number.NaN })).toEqual({ total: 1600, deposit: 1600, balance: 0 });
  });

  it("returns null for a duration with no service", () => {
    expect(paymentBreakdown(45)).toBeNull();
    expect(paymentBreakdown(undefined)).toBeNull();
  });
});

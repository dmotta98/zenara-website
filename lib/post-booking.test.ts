import { describe, expect, it } from "vitest";
import { buildBookingReference, buildWhatsappUrl, formatBookingDateTime, isShortNotice } from "./post-booking";
import { contactInfo } from "./data/contact-info";
import { formatUyu } from "./data/services";

function decodedMessage(url: string) {
  const text = new URL(url).searchParams.get("text");
  if (text === null) throw new Error(`no text param in ${url}`);
  return text;
}

describe("formatBookingDateTime", () => {
  it("returns null when no start time is given", () => {
    expect(formatBookingDateTime(undefined)).toBeNull();
    expect(formatBookingDateTime("")).toBeNull();
  });

  it("returns null for an unparseable start time", () => {
    expect(formatBookingDateTime("not-a-date")).toBeNull();
  });

  it("formats weekday, day, month and time in Spanish for the given time zone", () => {
    // 17:30 UTC is 14:30 in Montevideo (UTC-3, no DST).
    const formatted = formatBookingDateTime("2026-12-01T17:30:00Z", "America/Montevideo");

    expect(formatted).not.toBeNull();
    expect(formatted).toContain("martes");
    expect(formatted).toContain("1 de diciembre");
    expect(formatted).toContain("02:30");
  });
});

describe("buildBookingReference", () => {
  it("uses the first 8 characters of the Cal.com booking uid when available", () => {
    expect(
      buildBookingReference({ uid: "kBqnzA6xYaT3dKTqDE2pR9", startTime: "2026-12-01T17:30:00Z", durationMinutes: 50 })
    ).toBe("kBqnzA6x");
  });

  it("falls back to date-time-duration in Montevideo time when there's no uid", () => {
    // 17:30 UTC is 14:30 in Montevideo (UTC-3).
    expect(buildBookingReference({ startTime: "2026-12-01T17:30:00Z", durationMinutes: 50 })).toBe(
      "20261201-1430-50"
    );
  });

  it("omits the duration from the fallback when it's unknown", () => {
    expect(buildBookingReference({ uid: "  ", startTime: "2026-12-01T03:05:00Z" })).toBe("20261201-0005");
  });

  it("returns null when there's neither a uid nor a valid start time", () => {
    expect(buildBookingReference({})).toBeNull();
    expect(buildBookingReference({ startTime: "not-a-date", durationMinutes: 30 })).toBeNull();
  });
});

describe("buildWhatsappUrl", () => {
  const base = {
    serviceLabel: "Masaje — 50 min · Pocitos",
    when: "martes, 1 de diciembre, 14:30",
    clientName: "Ana",
    isPackage: false,
    payment: { total: 1600, deposit: 800, balance: 800 },
    reference: "kBqnzA6x",
    hasBankDetails: true,
  };

  it("points at the configured WhatsApp URL with a single text param", () => {
    const url = buildWhatsappUrl(base);

    expect(url.startsWith(`${contactInfo.whatsappUrl}?text=`)).toBe(true);
    expect(new URL(url).searchParams.getAll("text")).toHaveLength(1);
  });

  it("URL-encodes the message (no raw spaces or reserved characters)", () => {
    const url = buildWhatsappUrl({ ...base, serviceLabel: "Masaje & piedras? 50% off #1", reference: "a+b/c=d" });
    const query = url.slice(url.indexOf("text=") + "text=".length);

    expect(query).not.toMatch(/[ &?#+=/]/);
    expect(decodedMessage(url)).toContain("Masaje & piedras? 50% off #1");
    expect(decodedMessage(url)).toContain("Referencia: a+b/c=d.");
  });

  it("sends the transfer receipt with service, location, date, amount and reference", () => {
    expect(decodedMessage(buildWhatsappUrl(base))).toBe(
      `Hola! Soy Ana. Reservé Masaje — 50 min · Pocitos para el martes, 1 de diciembre, 14:30. Seña: ${formatUyu(800)} (total ${formatUyu(1600)}). Referencia: kBqnzA6x. Te envío el comprobante de la transferencia.`
    );
  });

  it("states the full amount when the deposit is the whole price", () => {
    const message = decodedMessage(
      buildWhatsappUrl({ ...base, payment: { total: 1600, deposit: 1600, balance: 0 } })
    );

    expect(message).toContain(`Monto: ${formatUyu(1600)}.`);
    expect(message).not.toContain("Seña");
  });

  it("asks for the transfer details when no bank details are configured", () => {
    const message = decodedMessage(buildWhatsappUrl({ ...base, hasBankDetails: false }));

    expect(message).toContain(`Seña: ${formatUyu(800)} (total ${formatUyu(1600)}).`);
    expect(message.endsWith("¿Me pasás los datos para transferir?")).toBe(true);
    expect(message).not.toContain("comprobante");
  });

  it("mentions the cuponera instead of a deposit when it's part of a package", () => {
    const message = decodedMessage(buildWhatsappUrl({ ...base, isPackage: true }));

    expect(message).toContain("Referencia: kBqnzA6x.");
    expect(message.endsWith("Es parte de una cuponera que ya tengo.")).toBe(true);
    expect(message).not.toContain("Seña");
    expect(message).not.toContain("comprobante");
  });

  it("omits the name, date, deposit and reference clauses when they're unknown", () => {
    const message = decodedMessage(
      buildWhatsappUrl({ ...base, clientName: undefined, when: null, payment: null, reference: null })
    );

    expect(message).toBe("Hola! Reservé Masaje — 50 min · Pocitos. Te envío el comprobante de la transferencia.");
  });
});

describe("isShortNotice", () => {
  // Uruguay is UTC-3 all year (no DST since 2015); the check compares instants,
  // so the result can't depend on the visitor's or the server's time zone.
  const now = new Date("2026-12-14T10:00:00-03:00");

  it("is true when the session starts in less than 24 hours", () => {
    expect(isShortNotice("2026-12-15T09:59:59-03:00", now)).toBe(true);
    expect(isShortNotice("2026-12-14T12:00:00-03:00", now)).toBe(true);
  });

  it("is false at exactly 24 hours or more", () => {
    expect(isShortNotice("2026-12-15T10:00:00-03:00", now)).toBe(false);
    expect(isShortNotice("2026-12-20T10:00:00-03:00", now)).toBe(false);
  });

  it("gives the same answer for a UTC (Z) start time as for its Montevideo offset form", () => {
    // 2026-12-15T12:59:59Z == 09:59:59 in Montevideo.
    expect(isShortNotice("2026-12-15T12:59:59Z", now)).toBe(true);
    expect(isShortNotice("2026-12-15T13:00:00Z", now)).toBe(false);
  });

  it("counts hours, not calendar days, across Montevideo midnight", () => {
    const lateNight = new Date("2026-12-14T23:30:00-03:00"); // already 2026-12-15 in UTC
    // Next calendar day in Montevideo, but only 1 hour away.
    expect(isShortNotice("2026-12-15T00:30:00-03:00", lateNight)).toBe(true);
    // Same UTC date as `lateNight`, but more than 24 hours away.
    expect(isShortNotice("2026-12-16T03:00:00Z", lateNight)).toBe(false);
  });

  it("is true for a start time already in the past", () => {
    expect(isShortNotice("2026-12-14T09:00:00-03:00", now)).toBe(true);
  });

  it("is false when the start time is missing or invalid", () => {
    expect(isShortNotice(undefined, now)).toBe(false);
    expect(isShortNotice("not-a-date", now)).toBe(false);
  });

  it("defaults `now` to the current time", () => {
    expect(isShortNotice(new Date(Date.now() + 60 * 60 * 1000).toISOString())).toBe(true);
    expect(isShortNotice(new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString())).toBe(false);
  });
});

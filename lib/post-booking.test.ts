import { describe, expect, it } from "vitest";
import { buildWhatsappUrl, formatBookingDateTime } from "./post-booking";
import { contactInfo } from "./data/contact-info";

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

describe("buildWhatsappUrl", () => {
  const base = {
    serviceLabel: "Masaje descontracturante · 60 min",
    when: "martes, 1 de diciembre, 14:30",
    clientName: "Ana",
    isPackage: false,
  };

  it("points at the configured WhatsApp URL with a single text param", () => {
    const url = buildWhatsappUrl(base);

    expect(url.startsWith(`${contactInfo.whatsappUrl}?text=`)).toBe(true);
    expect(new URL(url).searchParams.getAll("text")).toHaveLength(1);
  });

  it("URL-encodes the message (no raw spaces or reserved characters)", () => {
    const url = buildWhatsappUrl({ ...base, serviceLabel: "Masaje & piedras? 50% off #1" });
    const query = url.slice(url.indexOf("text=") + "text=".length);

    expect(query).not.toMatch(/[ &?#]/);
    expect(decodedMessage(url)).toContain("Masaje & piedras? 50% off #1");
  });

  it("asks to arrange payment for a single session", () => {
    expect(decodedMessage(buildWhatsappUrl(base))).toBe(
      "Hola! Soy Ana. Acabo de reservar: Masaje descontracturante · 60 min, el martes, 1 de diciembre, 14:30. ¿Coordinamos el pago?"
    );
  });

  it("mentions the cuponera instead of payment when it's part of a package", () => {
    const message = decodedMessage(buildWhatsappUrl({ ...base, isPackage: true }));

    expect(message).toContain("Es parte de una cuponera que ya tengo.");
    expect(message).not.toContain("¿Coordinamos el pago?");
  });

  it("omits the name sentence when there's no client name", () => {
    const message = decodedMessage(buildWhatsappUrl({ ...base, clientName: undefined }));

    expect(message.startsWith("Hola! Acabo de reservar:")).toBe(true);
    expect(message).not.toContain("Soy");
  });

  it("omits the date clause when there's no booking time", () => {
    const message = decodedMessage(buildWhatsappUrl({ ...base, when: null }));

    expect(message).toContain("Acabo de reservar: Masaje descontracturante · 60 min. ¿Coordinamos el pago?");
    expect(message).not.toContain(", el ");
  });
});

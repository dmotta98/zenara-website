import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { getInitials, InitialsAvatar, INITIALS_FALLBACK } from "@/components/portal/InitialsAvatar";

describe("getInitials", () => {
  it("uses first and last word of the full name", () => {
    expect(getInitials("María José Pérez", "x@y.com")).toBe("MP");
  });
  it("uses a single initial for a single name", () => {
    expect(getInitials("diego", null)).toBe("D");
  });
  it("ignores extra spaces", () => {
    expect(getInitials("   ana    gómez  ", null)).toBe("AG");
  });
  it("keeps accented letters and uppercases them", () => {
    expect(getInitials("Ágata López", null)).toBe("ÁL");
    expect(getInitials("élida ñuñez", null)).toBe("ÉÑ");
  });
  it("falls back to the first letter of the email when the name is missing or blank", () => {
    expect(getInitials(null, "zoe@example.com")).toBe("Z");
    expect(getInitials("   ", "  bruno@example.com")).toBe("B");
  });
  it("returns the neutral fallback when everything is missing", () => {
    expect(getInitials(null, null)).toBe(INITIALS_FALLBACK);
    expect(getInitials(undefined, "")).toBe(INITIALS_FALLBACK);
  });
});

describe("InitialsAvatar", () => {
  it("renders a decorative light-brown circle with the initials", () => {
    const html = renderToStaticMarkup(createElement(InitialsAvatar, { fullName: "Ágata López", email: null }));
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain(">ÁL<");
    expect(html).toMatch(/class="[^"]*\bh-16 w-16\b[^"]*\bbg-light-brown\b[^"]*\btext-ink\b/);
    expect(html).toContain("rounded-full");
  });
});

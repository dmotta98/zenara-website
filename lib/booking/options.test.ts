import { describe, expect, it } from "vitest";
import {
  bookingServiceLabel,
  buildBookingOptions,
  pickDuration,
  resolveInitialLocationId,
  toCalLink,
} from "@/lib/booking/options";
import { services } from "@/lib/data/services";

const none = { 30: undefined, 50: undefined, 80: undefined };

describe("toCalLink", () => {
  it("strips the cal.com origin and keeps bare paths as-is", () => {
    expect(toCalLink("https://cal.com/zenara/masaje-50")).toBe("zenara/masaje-50");
    expect(toCalLink("http://cal.com/zenara/masaje-50")).toBe("zenara/masaje-50");
    expect(toCalLink("zenara/masaje-50")).toBe("zenara/masaje-50");
  });
});

describe("buildBookingOptions", () => {
  it("falls back to the legacy per-duration links when no location link is configured", () => {
    const options = buildBookingOptions({
      services,
      legacyLinks: { 30: "https://cal.com/z/30", 50: "https://cal.com/z/50", 80: undefined },
      locationLinks: { carrasco: none, pocitos: { 30: "", 50: "  ", 80: undefined } },
    });
    expect(options).toEqual({
      mode: "legacy",
      links: [
        { duration: 30, label: "Masaje / Botas — 30 min", calLink: "z/30" },
        { duration: 50, label: "Masaje — 50 min", calLink: "z/50" },
      ],
    });
  });

  it("legacy mode with nothing configured yields no links (page shows the placeholder)", () => {
    const options = buildBookingOptions({ services, legacyLinks: none, locationLinks: { carrasco: none, pocitos: none } });
    expect(options).toEqual({ mode: "legacy", links: [] });
  });

  it("switches to location mode as soon as one location has a link, ignoring legacy links", () => {
    const options = buildBookingOptions({
      services,
      legacyLinks: { 30: "https://cal.com/z/30", 50: undefined, 80: undefined },
      locationLinks: { carrasco: { 30: undefined, 50: "https://cal.com/z/carrasco-50", 80: undefined }, pocitos: none },
    });
    expect(options.mode).toBe("locations");
    if (options.mode !== "locations") return;
    expect(options.locations).toHaveLength(1);
    expect(options.locations[0].location.id).toBe("carrasco");
    expect(options.locations[0].links).toEqual([
      { duration: 50, label: "Masaje — 50 min", calLink: "z/carrasco-50" },
    ]);
  });

  it("keeps location order and per-location partial durations when both are configured", () => {
    const options = buildBookingOptions({
      services,
      legacyLinks: none,
      locationLinks: {
        carrasco: { 30: "https://cal.com/z/c30", 50: "https://cal.com/z/c50", 80: "https://cal.com/z/c80" },
        pocitos: { 30: undefined, 50: "z/p50", 80: "https://cal.com/z/p80" },
      },
    });
    if (options.mode !== "locations") throw new Error("expected locations mode");
    expect(options.locations.map((option) => option.location.id)).toEqual(["pocitos", "carrasco"]);
    expect(options.locations[0].links.map((link) => [link.duration, link.calLink])).toEqual([
      [50, "z/p50"],
      [80, "z/p80"],
    ]);
    expect(options.locations[1].links.map((link) => link.duration)).toEqual([30, 50, 80]);
  });
});

describe("resolveInitialLocationId", () => {
  const ids = [{ location: { id: "pocitos" as const } }, { location: { id: "carrasco" as const } }];

  it("uses a valid ?sede value (case-insensitive) and otherwise the first location", () => {
    expect(resolveInitialLocationId(ids, "carrasco")).toBe("carrasco");
    expect(resolveInitialLocationId(ids, "Carrasco")).toBe("carrasco");
    expect(resolveInitialLocationId(ids, ["carrasco", "pocitos"])).toBe("carrasco");
    expect(resolveInitialLocationId(ids, "centro")).toBe("pocitos");
    expect(resolveInitialLocationId(ids, undefined)).toBe("pocitos");
  });

  it("ignores a ?sede that points at a location that isn't configured", () => {
    expect(resolveInitialLocationId([{ location: { id: "pocitos" as const } }], "carrasco")).toBe("pocitos");
  });
});

describe("pickDuration", () => {
  const links = [
    { duration: 50, label: "", calLink: "a" },
    { duration: 80, label: "", calLink: "b" },
  ];

  it("keeps the current duration when the new location offers it, else the first one", () => {
    expect(pickDuration(links, 80)).toBe(80);
    expect(pickDuration(links, 30)).toBe(50);
  });
});

describe("bookingServiceLabel", () => {
  it("appends the location name so the WhatsApp follow-up says where the booking is", () => {
    expect(bookingServiceLabel("Masaje — 50 min", "Pocitos")).toBe("Masaje — 50 min (Pocitos)");
    expect(bookingServiceLabel("Masaje — 50 min")).toBe("Masaje — 50 min");
  });
});

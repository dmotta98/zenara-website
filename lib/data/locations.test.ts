import { describe, expect, it } from "vitest";
import { locations } from "@/lib/data/locations";
import { contactInfo } from "@/lib/data/contact-info";

describe("locations", () => {
  it("lists Pocitos then Carrasco, matching the site-wide address line", () => {
    expect(locations.map((location) => location.id)).toEqual(["pocitos", "carrasco"]);
    expect(locations.map((location) => location.name).join(" · ")).toBe(contactInfo.addressDisplay);
  });

  it("Carrasco attends Monday, Friday and Sunday (JS getDay numbers)", () => {
    const carrasco = locations.find((location) => location.id === "carrasco");
    expect(carrasco?.weekdays).toEqual([0, 1, 5]);
    expect(carrasco?.daysLabel).toBe("Lunes, viernes y domingo");
  });

  it("Pocitos attends Tuesday, Wednesday and Thursday", () => {
    const pocitos = locations.find((location) => location.id === "pocitos");
    expect(pocitos?.weekdays).toEqual([2, 3, 4]);
    expect(pocitos?.daysLabel).toBe("Martes, miércoles y jueves");
  });

  it("no weekday is shared between locations and Saturday is closed", () => {
    const all = locations.flatMap((location) => location.weekdays);
    expect(new Set(all).size).toBe(all.length);
    expect(all).not.toContain(6);
  });
});

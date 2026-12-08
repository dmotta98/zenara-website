import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PhotoEntry } from "@/lib/photos/types";

const getEntry = vi.hoisted(() => vi.fn<(slot: string) => PhotoEntry | undefined>());
vi.mock("@/lib/photos/manifest", () => ({ getEntry }));

import HomePage from "@/app/page";
import { PageIntro } from "@/components/layout/PageIntro";
import { services } from "@/lib/data/services";

const entry: PhotoEntry = {
  hash: "h",
  aspect: [16, 9],
  focal: { x: 0.5, y: 0.5 },
  formats: ["avif", "webp"],
  base: "/photos/x-ab12cd34",
  variants: [
    { width: 480, height: 270 },
    { width: 960, height: 540 },
  ],
};

const count = (html: string, needle: string) => html.split(needle).length - 1;
const featured = services.filter((s) => s.featured);

beforeEach(() => getEntry.mockReset());

describe("photo slot wiring", () => {
  it("home renders a picture for hero, services, about and arch when entries exist", () => {
    getEntry.mockReturnValue(entry);
    const html = renderToStaticMarkup(createElement(HomePage));
    expect(count(html, "<picture>")).toBe(3 + featured.length);
    const asked = getEntry.mock.calls.map((c) => c[0]);
    expect(asked).toEqual(expect.arrayContaining(["hero", "about", "arch", `service:${featured[0].id}`]));
  });

  it("home hero is eager with high priority", () => {
    getEntry.mockReturnValue(entry);
    const html = renderToStaticMarkup(createElement(HomePage));
    expect(count(html, 'loading="eager"')).toBe(1);
  });

  it("home keeps gradient markup and no images when no slot has an entry", () => {
    getEntry.mockReturnValue(undefined);
    const html = renderToStaticMarkup(createElement(HomePage));
    expect(html).not.toContain("<picture");
    expect(count(html, "bg-gradient-to-br from-beige to-light-brown/40")).toBe(3 + featured.length);
    expect(html).toContain("h-[420px] w-full sm:h-[520px]");
    expect(html).toContain("mx-auto h-72 w-56");
  });

  it("PageIntro uses the imageSlot override, defaulting to the pageIntro slot", () => {
    getEntry.mockImplementation((slot) => (slot === "pageIntro:/servicios" ? entry : undefined));
    const html = renderToStaticMarkup(
      createElement(PageIntro, {
        title: "T",
        withImage: true,
        imageSlot: "pageIntro:/servicios",
      }),
    );
    expect(html).toContain("<picture>");
    const plain = renderToStaticMarkup(createElement(PageIntro, { title: "T", withImage: true }));
    expect(plain).not.toContain("<picture");
    expect(plain).toContain("h-48 sm:h-56");
  });
});

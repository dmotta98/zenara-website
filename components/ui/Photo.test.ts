import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PhotoEntry } from "@/lib/photos/types";

const getEntry = vi.hoisted(() => vi.fn<(slot: string) => PhotoEntry | undefined>());
vi.mock("@/lib/photos/manifest", () => ({ getEntry }));

import { ImagePlaceholder } from "@/components/ui/ImagePlaceholder";
import { Photo } from "@/components/ui/Photo";

const entry: PhotoEntry = {
  hash: "h",
  aspect: [3, 2],
  focal: { x: 0.5, y: 0.5 },
  formats: ["avif", "webp"],
  base: "/photos/about-ab12cd34",
  variants: [
    { width: 480, height: 320 },
    { width: 960, height: 640 },
  ],
  blur: "data:image/webp;base64,AAAA",
};

beforeEach(() => getEntry.mockReset());

describe("Photo", () => {
  it("renders exactly the gradient placeholder when the slot has no entry", () => {
    getEntry.mockReturnValue(undefined);
    const photo = renderToStaticMarkup(
      createElement(Photo, {
        slot: "about",
        alt: "x",
        sizes: "100vw",
        shape: "rect",
        className: "h-64",
      }),
    );
    const placeholder = renderToStaticMarkup(createElement(ImagePlaceholder, { shape: "rect", className: "h-64" }));
    expect(photo).toBe(placeholder);
    expect(photo).toContain("bg-gradient-to-br from-beige to-light-brown/40");
    expect(photo).not.toContain("<img");
  });

  it("keeps the arch shape classes on the fallback", () => {
    getEntry.mockReturnValue(undefined);
    const photo = renderToStaticMarkup(
      createElement(Photo, {
        slot: "arch",
        alt: "",
        sizes: "224px",
        shape: "arch",
        className: "mx-auto h-72 w-56",
      }),
    );
    expect(photo).toBe(
      renderToStaticMarkup(
        createElement(ImagePlaceholder, {
          shape: "arch",
          className: "mx-auto h-72 w-56",
        }),
      ),
    );
  });

  it("renders a picture with avif and webp sources and the alt text", () => {
    getEntry.mockReturnValue(entry);
    const html = renderToStaticMarkup(
      createElement(Photo, {
        slot: "about",
        alt: "Treatment room",
        sizes: "100vw",
        className: "h-64",
      }),
    );
    expect(html).toContain("<picture>");
    expect(html).toContain('type="image/avif"');
    expect(html).toContain('type="image/webp"');
    expect(html).toContain('alt="Treatment room"');
    expect(html).toContain('loading="lazy"');
    expect(html).toContain('decoding="async"');
    expect(html).toContain("object-cover");
    expect(html).toContain("h-64");
  });

  it("allows an explicit empty alt and eager hero loading", () => {
    getEntry.mockReturnValue(entry);
    const html = renderToStaticMarkup(
      createElement(Photo, {
        slot: "hero",
        alt: "",
        sizes: "100vw",
        priority: true,
      }),
    );
    expect(html).toContain('alt=""');
    expect(html).toContain('loading="eager"');
    expect(html.toLowerCase()).toContain('fetchpriority="high"');
  });

  it("shows the blur placeholder as a background image", () => {
    getEntry.mockReturnValue(entry);
    const html = renderToStaticMarkup(createElement(Photo, { slot: "about", alt: "a", sizes: "100vw" }));
    expect(html).toContain("background-image");
    expect(html).toContain("data:image/webp;base64,AAAA");
  });

  it("requires alt at the type level", () => {
    // @ts-expect-error alt is required
    const props: Parameters<typeof Photo>[0] = { slot: "hero", sizes: "100vw" };
    expect(props.slot).toBe("hero");
  });
});

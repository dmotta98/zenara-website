import { describe, expect, it } from "vitest";
import { pictureModel } from "@/lib/photos/picture";
import type { PhotoEntry } from "@/lib/photos/types";

const entry: PhotoEntry = {
  hash: "h",
  aspect: [16, 9],
  focal: { x: 0.8, y: 0.25 },
  formats: ["avif", "webp"],
  base: "/photos/hero-ab12cd34",
  variants: [
    { width: 480, height: 270 },
    { width: 960, height: 540 },
    { width: 2400, height: 1350 },
  ],
  blur: "data:image/webp;base64,AAAA",
};

describe("pictureModel", () => {
  it("builds avif and webp sources with w-descriptor srcsets and sizes", () => {
    const m = pictureModel(entry, { sizes: "100vw" });
    expect(m.sources.map((s) => s.type)).toEqual(["image/avif", "image/webp"]);
    expect(m.sources[0].srcSet).toBe(
      "/photos/hero-ab12cd34-480.avif 480w, /photos/hero-ab12cd34-960.avif 960w, /photos/hero-ab12cd34-2400.avif 2400w",
    );
    expect(m.sources[1].srcSet).toContain("/photos/hero-ab12cd34-960.webp 960w");
    expect(m.sources.every((s) => s.sizes === "100vw")).toBe(true);
  });

  it("uses the webp variant closest to 960 as fallback src", () => {
    expect(pictureModel(entry, { sizes: "100vw" }).img.src).toBe("/photos/hero-ab12cd34-960.webp");
  });

  it("reserves space from the largest variant", () => {
    const { img } = pictureModel(entry, { sizes: "100vw" });
    expect(img.width).toBe(2400);
    expect(img.height).toBe(1350);
  });

  it("maps focal to object-position", () => {
    expect(pictureModel(entry, { sizes: "100vw" }).img.objectPosition).toBe("80% 25%");
  });

  it("is lazy by default, eager with high fetch priority when priority", () => {
    const lazy = pictureModel(entry, { sizes: "100vw" }).img;
    expect(lazy.loading).toBe("lazy");
    expect(lazy.fetchPriority).toBeUndefined();
    expect(lazy.decoding).toBe("async");
    const hero = pictureModel(entry, { sizes: "100vw", priority: true }).img;
    expect(hero.loading).toBe("eager");
    expect(hero.fetchPriority).toBe("high");
  });

  it("exposes blur and emits only the entry's formats (logo: webp + png)", () => {
    expect(pictureModel(entry, { sizes: "100vw" }).blur).toBe(entry.blur);
    const logo: PhotoEntry = {
      ...entry,
      formats: ["webp", "png"],
      blur: undefined,
      base: "/photos/logo-x",
      variants: [
        { width: 80, height: 80 },
        { width: 160, height: 160 },
      ],
    };
    const m = pictureModel(logo, { sizes: "40px" });
    expect(m.sources.map((s) => s.type)).toEqual(["image/webp"]);
    expect(m.img.src).toBe("/photos/logo-x-160.webp");
    expect(m.blur).toBeUndefined();
  });

  it("falls back to a png src when webp is absent", () => {
    const m = pictureModel({ ...entry, formats: ["png"] }, { sizes: "40px" });
    expect(m.sources).toEqual([]);
    expect(m.img.src).toBe("/photos/hero-ab12cd34-960.png");
  });
});

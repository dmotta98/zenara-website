import { describe, expect, it } from "vitest";
import {
  PIPELINE_VERSION,
  buildEntry,
  orientedSize,
  orphans,
  planCrop,
  selectWidths,
  serializeManifest,
  slotHash,
  slotStem,
  validateConfig,
} from "./plan.mjs";

const root = "/repo";
const slot = { aspect: [16, 9] as [number, number] };

describe("validateConfig", () => {
  it("rejects an unsupported extension, naming the file and the accepted list", () => {
    expect(() => validateConfig({ hero: { ...slot, src: "photos-src/photo.gif" } }, root)).toThrow(
      /photo\.gif.*\.heic \.jpg \.jpeg \.png/,
    );
  });

  it("accepts extensions case-insensitively", () => {
    const plan = validateConfig({ a: { ...slot, src: "photos-src/A.JPG" } }, root);
    expect(plan[0]).toMatchObject({ id: "a", src: "/repo/photos-src/A.JPG", heic: false });
  });

  it("allows a slot without src and plans nothing for it", () => {
    expect(validateConfig({ hero: slot }, root)).toEqual([]);
  });

  it("plans a HEIC step only for .heic sources", () => {
    const plan = validateConfig(
      { a: { ...slot, src: "x.heic" }, b: { ...slot, src: "y.png" }, c: { ...slot, src: "z.jpeg" } },
      root,
    );
    expect(plan.map((p: { heic: boolean }) => p.heic)).toEqual([true, false, false]);
  });

  it("rejects a focal point outside 0..1", () => {
    expect(() => validateConfig({ a: { ...slot, focal: { x: 1.2, y: 0.5 } } }, root)).toThrow(/focal/);
    expect(() => validateConfig({ a: { ...slot, focal: { x: 0.5, y: -0.1 } } }, root)).toThrow(/focal/);
  });

  it("rejects an invalid aspect", () => {
    expect(() => validateConfig({ a: { aspect: [0, 9] } }, root)).toThrow(/aspect/);
    expect(() => validateConfig({ a: { aspect: [16] as unknown as [number, number] } }, root)).toThrow(/aspect/);
  });

  it("rejects a source resolving outside rootDir", () => {
    expect(() => validateConfig({ a: { ...slot, src: "../secret.jpg" } }, root)).toThrow(/outside/);
    expect(() => validateConfig({ a: { ...slot, src: "/etc/passwd.jpg" } }, root)).toThrow(/outside/);
  });
});

describe("orientedSize", () => {
  it("swaps width and height for orientations 5-8", () => {
    expect(orientedSize({ width: 4000, height: 3000, orientation: 6 })).toEqual({ width: 3000, height: 4000 });
    expect(orientedSize({ width: 4000, height: 3000, orientation: 8 })).toEqual({ width: 3000, height: 4000 });
  });

  it("keeps dimensions for upright or missing orientation", () => {
    expect(orientedSize({ width: 4000, height: 3000 })).toEqual({ width: 4000, height: 3000 });
    expect(orientedSize({ width: 4000, height: 3000, orientation: 1 })).toEqual({ width: 4000, height: 3000 });
  });
});

describe("planCrop", () => {
  const size = { width: 4000, height: 3000 };

  it("returns a 16:9 region within bounds", () => {
    const c = planCrop(size, [16, 9], { x: 0.8, y: 0.5 });
    expect(c.width).toBe(4000);
    expect(c.height).toBe(2250);
    expect(c.left + c.width).toBeLessThanOrEqual(4000);
    expect(c.top + c.height).toBeLessThanOrEqual(3000);
  });

  it("biases the region toward the right for focal x=0.8", () => {
    const c = planCrop(size, [1, 1], { x: 0.8, y: 0.5 });
    expect(c.width).toBe(3000);
    expect(c.left).toBeGreaterThan((4000 - 3000) / 2);
  });

  it("clamps focal x=1.0 to the right edge", () => {
    const c = planCrop(size, [1, 1], { x: 1, y: 0.5 });
    expect(c.left + c.width).toBe(4000);
  });

  it("centers by default", () => {
    const c = planCrop(size, [1, 1]);
    expect(c.left).toBe(500);
    expect(c.top).toBe(0);
  });

  it("crops vertically around focal y for wide targets", () => {
    const c = planCrop(size, [4, 1], { x: 0.5, y: 0 });
    expect(c).toMatchObject({ width: 4000, height: 1000, top: 0 });
  });
});

describe("selectWidths", () => {
  const set = [480, 960, 1600, 2400];
  it("limits to widths not exceeding the crop", () => expect(selectWidths(1000, set)).toEqual([480, 960]));
  it("uses the native width for tiny sources", () => expect(selectWidths(300, set)).toEqual([300]));
  it("honors the slot maxWidth", () => expect(selectWidths(3000, set, 960)).toEqual([480, 960]));
  it("falls back to the cap when it is below every standard width", () =>
    expect(selectWidths(3000, set, 300)).toEqual([300]));
});

describe("slotStem", () => {
  it("replaces colons with double dashes", () => {
    expect(slotStem("service:masaje-50")).toBe("service--masaje-50");
    expect(slotStem("hero")).toBe("hero");
  });
});

describe("slotHash", () => {
  const bytes = Buffer.from("pixels");
  const cfg = { ...slot, focal: { x: 0.5, y: 0.5 } };
  const base = slotHash(bytes, cfg, PIPELINE_VERSION);

  it("is stable for identical input, regardless of key order", () => {
    expect(slotHash(bytes, cfg, PIPELINE_VERSION)).toBe(base);
    expect(slotHash(bytes, { focal: { y: 0.5, x: 0.5 }, aspect: [16, 9] }, PIPELINE_VERSION)).toBe(base);
    expect(base).toMatch(/^[0-9a-f]{64}$/);
  });

  it("changes with focal, aspect, widths, bytes and pipeline version", () => {
    const variants = [
      slotHash(bytes, { ...cfg, focal: { x: 0.8, y: 0.5 } }, PIPELINE_VERSION),
      slotHash(bytes, { ...cfg, aspect: [3, 2] }, PIPELINE_VERSION),
      slotHash(bytes, { ...cfg, widths: [480] }, PIPELINE_VERSION),
      slotHash(Buffer.from("other"), cfg, PIPELINE_VERSION),
      slotHash(bytes, cfg, PIPELINE_VERSION + 1),
    ];
    for (const v of variants) expect(v).not.toBe(base);
    expect(new Set(variants).size).toBe(variants.length);
  });

  it("ignores src so renaming a source does not regenerate", () => {
    expect(slotHash(bytes, { ...cfg, src: "a.jpg" }, PIPELINE_VERSION)).toBe(base);
  });
});

describe("buildEntry / serializeManifest", () => {
  const hash = "ab12cd34".repeat(8);
  const variants = [
    { width: 480, height: 270 },
    { width: 960, height: 540 },
  ];
  const entry = buildEntry({
    id: "hero",
    hash,
    cfg: { ...slot, src: "photos-src/secret-name.heic" },
    variants,
    blur: "data:image/webp;base64,AAAA",
  });

  it("has the manifest fields and leaks no source name", () => {
    expect(entry).toEqual({
      hash,
      aspect: [16, 9],
      focal: { x: 0.5, y: 0.5 },
      formats: ["avif", "webp"],
      base: "/photos/hero-ab12cd34",
      variants,
      blur: "data:image/webp;base64,AAAA",
    });
    expect(JSON.stringify(entry)).not.toContain("secret-name");
  });

  it("omits blur when none is given and honors format overrides", () => {
    const e = buildEntry({ id: "logo", hash, cfg: { aspect: [1, 1], formats: ["webp", "png"] }, variants: [] });
    expect(e).not.toHaveProperty("blur");
    expect(e.formats).toEqual(["webp", "png"]);
  });

  it("serializes with stable key order, sorted slots, 2-space indent and trailing newline", () => {
    const a = serializeManifest({ version: 1, slots: { z: entry, a: entry } });
    const shuffled = {
      blur: entry.blur,
      variants: entry.variants,
      base: entry.base,
      formats: entry.formats,
      focal: entry.focal,
      aspect: entry.aspect,
      hash: entry.hash,
    };
    const b = serializeManifest({ version: 1, slots: { a: shuffled, z: shuffled } });
    expect(a).toBe(b);
    expect(a.endsWith("}\n")).toBe(true);
    expect(Object.keys(JSON.parse(a).slots)).toEqual(["a", "z"]);
    expect(a).toContain('\n  "version": 1');
  });

  it("serializes an empty manifest", () => {
    expect(serializeManifest({ version: 1, slots: {} })).toBe('{\n  "version": 1,\n  "slots": {}\n}\n');
  });
});

describe("orphans", () => {
  it("returns only files the manifest does not reference", () => {
    const entry = buildEntry({
      id: "hero",
      hash: "ab12cd34".repeat(8),
      cfg: slot,
      variants: [{ width: 480, height: 270 }],
    });
    const files = [
      "hero-ab12cd34-480.avif",
      "hero-ab12cd34-480.webp",
      "hero-ab12cd34-960.avif", // width no longer planned
      "hero-00000000-480.avif", // old hash
      "service--x-11111111-480.webp",
    ];
    expect(orphans(files, { version: 1, slots: { hero: entry } })).toEqual([
      "hero-ab12cd34-960.avif",
      "hero-00000000-480.avif",
      "service--x-11111111-480.webp",
    ]);
  });
});

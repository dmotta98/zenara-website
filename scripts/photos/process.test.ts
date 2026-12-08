import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { PhotoManifest, PhotosConfig } from "../../lib/photos/types";
// @ts-expect-error plain .mjs module without type declarations
import { runPipeline } from "./process.mjs";

type Run = (opts?: Record<string, unknown>) => Promise<{ slots: { id: string; status: string }[] }>;

let root: string;
let outDir: string;
let manifestPath: string;

beforeEach(async () => {
  root = await mkdtemp(path.join(os.tmpdir(), "photos-test-"));
  outDir = path.join(root, "public", "photos");
  manifestPath = path.join(root, "manifest.json");
  await mkdir(path.join(root, "photos-src"), { recursive: true });
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

const XMP =
  '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"/></x:xmpmeta>';

/** JPEG with fake GPS EXIF, XMP and (optionally) an orientation tag. */
async function writeJpeg(name: string, width: number, height: number, orientation?: number) {
  let img = sharp({ create: { width, height, channels: 3, background: "#c88a2e" } })
    .jpeg()
    .withExif({ IFD0: { Make: "TestCam" }, IFD3: { GPSLatitudeRef: "N", GPSLatitude: "40/1 0/1 0/1" } })
    .withXmp(XMP);
  if (orientation) img = img.withMetadata({ orientation });
  const file = path.join(root, "photos-src", name);
  await writeFile(file, await img.toBuffer());
  return file;
}

const run: Run = (opts = {}) => runPipeline({ rootDir: root, outDir, manifestPath, ...opts });

const cfg = (extra: Partial<PhotosConfig[string]> = {}): PhotosConfig[string] => ({
  src: "photos-src/a.jpg",
  aspect: [3, 2],
  maxWidth: 960,
  ...extra,
});

const readManifest = async (): Promise<PhotoManifest> => JSON.parse(await readFile(manifestPath, "utf8"));
const outFiles = async () => (existsSync(outDir) ? (await readdir(outDir)).sort() : []);

describe("runPipeline", () => {
  it("strips all metadata and writes AVIF + WebP at every selected width", async () => {
    await writeJpeg("a.jpg", 3000, 2000);
    const source = await sharp(path.join(root, "photos-src", "a.jpg")).metadata();
    expect(source.exif).toBeDefined(); // fixture really carries EXIF/XMP
    expect(source.xmp).toBeDefined();

    const res = await run({ config: { hero: cfg() } });
    expect(res.slots).toEqual([{ id: "hero", status: "generated" }]);

    const entry = (await readManifest()).slots.hero;
    expect(entry.variants.map((v) => v.width)).toEqual([480, 960]);
    const hash8 = entry.hash.slice(0, 8);
    expect(await outFiles()).toEqual(
      ["avif", "webp"].flatMap((ext) => [480, 960].map((w) => `hero-${hash8}-${w}.${ext}`)).sort(),
    );
    for (const f of await outFiles()) {
      const meta = await sharp(path.join(outDir, f)).metadata();
      const w = Number(/-(\d+)\.\w+$/.exec(f)?.[1]);
      expect(meta.width).toBe(w);
      expect(meta.height).toBe(Math.round(w / 1.5));
      expect(meta.exif).toBeUndefined();
      expect(meta.xmp).toBeUndefined();
      expect(meta.icc).toBeUndefined();
      expect(meta.orientation).toBeUndefined();
    }
    // manifest leaks neither the source name nor camera data
    const raw = await readFile(manifestPath, "utf8");
    expect(raw).not.toMatch(/a\.jpg|TestCam|photos-src/);
    expect(entry.blur).toMatch(/^data:image\/webp;base64,/);
  });

  it("applies EXIF orientation 6 (landscape source becomes portrait, tag removed)", async () => {
    await writeJpeg("a.jpg", 1200, 800, 6);
    expect((await sharp(path.join(root, "photos-src", "a.jpg")).metadata()).orientation).toBe(6);

    await run({ config: { arch: cfg({ aspect: [3, 4], maxWidth: 480 }) } });

    const files = (await outFiles()).filter((f) => f.endsWith(".webp"));
    expect(files).toHaveLength(1);
    const meta = await sharp(path.join(outDir, files[0])).metadata();
    expect(meta.width).toBeLessThan(meta.height as number);
    expect(meta.orientation).toBeUndefined();
    expect(meta.height).toBe(Math.round((meta.width as number) * (4 / 3)));
  });

  it("rerun with unchanged input writes nothing; deleting an output or changing focal regenerates", async () => {
    await writeJpeg("a.jpg", 1200, 800);
    const config = { hero: cfg() };
    await run({ config });
    const watched = [manifestPath, ...(await outFiles()).map((f) => path.join(outDir, f))];
    const before = await Promise.all(watched.map(async (f) => (await stat(f)).mtimeMs));
    const bytes = await readFile(manifestPath, "utf8");
    await new Promise((r) => setTimeout(r, 30));

    const second = await run({ config });
    expect(second.slots).toEqual([{ id: "hero", status: "skipped" }]);
    expect(await Promise.all(watched.map(async (f) => (await stat(f)).mtimeMs))).toEqual(before);
    expect(await readFile(manifestPath, "utf8")).toBe(bytes);

    await rm(watched[1]);
    expect((await run({ config })).slots[0].status).toBe("generated");
    expect(existsSync(watched[1])).toBe(true);

    const oldHash = (await readManifest()).slots.hero.hash;
    const moved = await run({ config: { hero: cfg({ focal: { x: 0.9, y: 0.1 } }) } });
    expect(moved.slots[0].status).toBe("generated");
    const entry = (await readManifest()).slots.hero;
    expect(entry.hash).not.toBe(oldHash);
    // old content-addressed files pruned after the successful run
    expect((await outFiles()).every((f) => f.includes(entry.hash.slice(0, 8)))).toBe(true);
  });

  it("rejects a corrupt file naming it, leaves the output tree and manifest untouched", async () => {
    await writeJpeg("good.jpg", 1200, 800);
    await writeFile(path.join(root, "photos-src", "bad.jpg"), "definitely not a jpeg");
    await mkdir(outDir, { recursive: true });
    await writeFile(path.join(outDir, "stale-00000000-480.webp"), "x");
    const before = await outFiles();

    await expect(
      run({ config: { bad: cfg({ src: "photos-src/bad.jpg" }), good: cfg({ src: "photos-src/good.jpg" }) } }),
    ).rejects.toThrow(/bad\.jpg/);

    expect(await outFiles()).toEqual(before); // no partial outputs, no pruning on failure
    expect(existsSync(manifestPath)).toBe(false);
  });

  it("rejects a missing source file naming it", async () => {
    await expect(run({ config: { hero: cfg({ src: "photos-src/nope.jpg" }) } })).rejects.toThrow(/nope\.jpg/);
    expect(await outFiles()).toEqual([]);
  });

  it("prunes unreferenced files only after a successful run", async () => {
    await writeJpeg("a.jpg", 1200, 800);
    await mkdir(outDir, { recursive: true });
    await writeFile(path.join(outDir, "old-deadbeef-480.webp"), "x");
    await run({ config: { hero: cfg() } });
    expect(await outFiles()).not.toContain("old-deadbeef-480.webp");
  });

  it("generates only the configured formats (logo: webp + png, no avif, no blur)", async () => {
    await sharp({ create: { width: 400, height: 400, channels: 3, background: "#fff" } })
      .png()
      .toFile(path.join(root, "photos-src", "logo.png"));
    await run({
      config: {
        logo: { src: "photos-src/logo.png", aspect: [1, 1], widths: [80, 160], formats: ["webp", "png"], blur: false },
      },
    });
    const files = await outFiles();
    expect(files.some((f) => f.endsWith(".avif"))).toBe(false);
    expect(files.filter((f) => f.endsWith(".png"))).toHaveLength(2);
    expect(files.filter((f) => f.endsWith(".webp"))).toHaveLength(2);
    const entry = (await readManifest()).slots.logo;
    expect(entry.blur).toBeUndefined();
    expect(entry.variants.map((v) => v.width)).toEqual([80, 160]);
  });

  it("is a no-op for slots without src", async () => {
    const res = await run({ config: { hero: { aspect: [16, 9] } } });
    expect(res.slots).toEqual([]);
    expect(await readManifest()).toEqual({ version: 1, slots: {} });
    expect(await outFiles()).toEqual([]);
  });
});

describe("HEIC handling", () => {
  it("errors clearly off macOS", async () => {
    await writeFile(path.join(root, "photos-src", "a.heic"), "irrelevant");
    await expect(run({ config: { hero: cfg({ src: "photos-src/a.heic" }) }, platform: "linux" })).rejects.toThrow(
      "HEIC requires macOS sips",
    );
  });

  it("removes the temp dir when the converter throws", async () => {
    await writeFile(path.join(root, "photos-src", "a.heic"), "irrelevant");
    let tmpDir = "";
    const execFile = async (_cmd: string, args: string[]) => {
      tmpDir = path.dirname(args[args.length - 1]);
      expect(existsSync(tmpDir)).toBe(true);
      throw new Error("sips exploded");
    };
    await expect(
      run({ config: { hero: cfg({ src: "photos-src/a.heic" }) }, platform: "darwin", execFile }),
    ).rejects.toThrow(/sips exploded/);
    expect(tmpDir).not.toBe("");
    expect(existsSync(tmpDir)).toBe(false);
  });

  it.runIf(process.platform === "darwin")(
    "converts a real HEIC via sips (macOS only)",
    async (ctx) => {
      const jpg = await writeJpeg("seed.jpg", 1200, 800);
      const heicPath = path.join(root, "photos-src", "a.heic");
      try {
        execFileSync("sips", ["-s", "format", "heic", jpg, "--out", heicPath], { stdio: "ignore" });
      } catch {
        ctx.skip("this sips build cannot write HEIC");
      }
      await run({ config: { hero: cfg({ src: "photos-src/a.heic" }) } });
      const files = await outFiles();
      expect(files.some((f) => f.endsWith(".avif"))).toBe(true);
      const meta = await sharp(path.join(outDir, files[0])).metadata();
      expect(meta.exif).toBeUndefined();
    },
  );
});

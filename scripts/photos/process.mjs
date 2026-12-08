/**
 * I/O runner for the photo pipeline: decode, crop, encode, write, prune.
 * Pure decisions live in ./plan.mjs. See openspec/changes/photo-pipeline/design.md.
 */
import { execFile as nodeExecFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import sharp from "sharp";
import {
  DEFAULT_FORMATS,
  DEFAULT_WIDTHS,
  ENCODER_SETTINGS,
  PIPELINE_VERSION,
  buildEntry,
  orphans,
  planCrop,
  selectWidths,
  serializeManifest,
  slotHash,
  slotStem,
  validateConfig,
} from "./plan.mjs";

const SRGB_ICC = "/System/Library/ColorSync/Profiles/sRGB Profile.icc";

/** @typedef {import("../../lib/photos/types").PhotosConfig} PhotosConfig */
/** @typedef {import("../../lib/photos/types").PhotoManifest} PhotoManifest */
/** @typedef {import("../../lib/photos/types").PhotoEntry} PhotoEntry */

/** @param {import("../../lib/photos/types").PhotoFormat} format @param {sharp.Sharp} img */
function encode(format, img) {
  if (format === "avif") return img.avif(ENCODER_SETTINGS.avif).toBuffer();
  if (format === "webp") return img.webp(ENCODER_SETTINGS.webp).toBuffer();
  return img.png(ENCODER_SETTINGS.png).toBuffer();
}

/** Convert a HEIC to JPEG bytes via macOS sips in a throwaway temp dir. */
async function heicToJpeg(src, platform, execFile) {
  if (platform !== "darwin") throw new Error(`HEIC requires macOS sips (${path.basename(src)})`);
  const tmp = await mkdtemp(path.join(os.tmpdir(), "zenara-photos-"));
  try {
    const out = path.join(tmp, "converted.jpg");
    await execFile("sips", ["-s", "format", "jpeg", "-m", SRGB_ICC, src, "--out", out]);
    return await readFile(out);
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
}

/** Encode every variant of one slot in memory; nothing touches disk. */
async function encodeSlot({ id, src, heic, cfg }, bytes, hash, { platform, execFile }) {
  const name = path.basename(src);
  const input = heic ? await heicToJpeg(src, platform, execFile) : bytes;
  let decoded;
  try {
    decoded = await sharp(input, { failOn: "error" }).rotate().toColourspace("srgb").raw().toBuffer({ resolveWithObject: true });
  } catch (err) {
    throw new Error(`Slot "${id}": cannot read ${name}: ${err instanceof Error ? err.message : err}`);
  }
  const { data, info } = decoded;
  const raw = { raw: { width: info.width, height: info.height, channels: info.channels } };
  const crop = planCrop({ width: info.width, height: info.height }, cfg.aspect, cfg.focal);
  const widths = selectWidths(crop.width, cfg.widths ?? DEFAULT_WIDTHS, cfg.maxWidth);
  const formats = cfg.formats ?? DEFAULT_FORMATS;
  const stem = `${slotStem(id)}-${hash.slice(0, 8)}`;
  const files = [];
  const variants = [];
  for (const width of widths) {
    let height = 0;
    for (const format of formats) {
      const img = sharp(data, raw).extract(crop).resize({ width, withoutEnlargement: true });
      const out = await encode(format, img);
      height = (await sharp(out).metadata()).height ?? height;
      files.push({ name: `${stem}-${width}.${format}`, data: out });
    }
    variants.push({ width, height });
  }
  let blur;
  if (cfg.blur !== false) {
    const tiny = await sharp(data, raw).extract(crop).resize({ width: 16 }).webp({ quality: 40 }).toBuffer();
    blur = `data:image/webp;base64,${tiny.toString("base64")}`;
  }
  return { files, entry: buildEntry({ id, hash, cfg, variants, blur }) };
}

/** @param {PhotoEntry} entry @param {string} outDir */
function filesExist(entry, outDir) {
  const stem = entry.base.split("/").pop();
  return entry.variants.every(({ width }) => entry.formats.every((f) => existsSync(path.join(outDir, `${stem}-${width}.${f}`))));
}

/**
 * Regenerate the slots whose inputs changed, write the manifest if its bytes
 * changed, then prune unreferenced outputs. All encoding happens before any
 * write, so a failure leaves the output tree and manifest untouched.
 * @param {{ config: PhotosConfig, rootDir: string, outDir: string, manifestPath: string,
 *   platform?: string, execFile?: (cmd: string, args: string[]) => Promise<unknown> }} opts
 * @returns {Promise<{ slots: { id: string, status: "generated" | "skipped" }[] }>}
 */
export async function runPipeline({
  config,
  rootDir,
  outDir,
  manifestPath,
  platform = process.platform,
  execFile = promisify(nodeExecFile),
}) {
  const plan = validateConfig(config, rootDir);
  /** @type {PhotoManifest} */
  let previous = { version: 1, slots: {} };
  let previousBytes = "";
  try {
    previousBytes = await readFile(manifestPath, "utf8");
    previous = JSON.parse(previousBytes);
  } catch {
    // missing or unreadable manifest: regenerate everything
  }

  /** @type {PhotoManifest} */
  const next = { version: 1, slots: {} };
  const results = [];
  const writes = [];
  for (const slot of plan) {
    let bytes;
    try {
      bytes = await readFile(slot.src);
    } catch {
      throw new Error(`Slot "${slot.id}": source file ${path.basename(slot.src)} not found`);
    }
    const hash = slotHash(bytes, slot.cfg, PIPELINE_VERSION);
    const known = previous.slots?.[slot.id];
    if (known && known.hash === hash && filesExist(known, outDir)) {
      next.slots[slot.id] = known;
      results.push({ id: slot.id, status: /** @type {const} */ ("skipped") });
      continue;
    }
    const { files, entry } = await encodeSlot(slot, bytes, hash, { platform, execFile });
    next.slots[slot.id] = entry;
    writes.push(...files);
    results.push({ id: slot.id, status: /** @type {const} */ ("generated") });
  }

  if (writes.length) await mkdir(outDir, { recursive: true });
  for (const f of writes) await writeFile(path.join(outDir, f.name), f.data);

  const serialized = serializeManifest(next);
  if (serialized !== previousBytes) {
    await mkdir(path.dirname(manifestPath), { recursive: true });
    await writeFile(manifestPath, serialized);
  }

  if (existsSync(outDir)) {
    const present = (await readdir(outDir, { withFileTypes: true })).filter((e) => e.isFile()).map((e) => e.name);
    for (const f of orphans(present, next)) await rm(path.join(outDir, f));
  }
  return { slots: results };
}

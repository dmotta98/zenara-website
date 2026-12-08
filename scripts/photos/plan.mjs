/**
 * Pure planning helpers for the photo pipeline (no sharp/fs/sips imports, no
 * side effects on import). The I/O runner lives in scripts/photos/process.mjs.
 * See openspec/changes/photo-pipeline/design.md.
 */
import { createHash } from "node:crypto";
import path from "node:path";

/** Bump to force regeneration of every slot (part of the slot hash). */
export const PIPELINE_VERSION = 1;

export const ACCEPTED_EXTENSIONS = [".heic", ".jpg", ".jpeg", ".png"];
export const DEFAULT_WIDTHS = [480, 960, 1600, 2400];
export const DEFAULT_FORMATS = ["avif", "webp"];
const DEFAULT_FOCAL = { x: 0.5, y: 0.5 };

/** Encoder settings (design D7); changing them must change every hash. */
export const ENCODER_SETTINGS = {
  avif: { quality: 50, effort: 4, chromaSubsampling: "4:2:0" },
  webp: { quality: 75, effort: 5 },
  png: { palette: true, compressionLevel: 9 },
};

/** @typedef {import("../../lib/photos/types").SlotConfig} SlotConfig */
/** @typedef {import("../../lib/photos/types").PhotosConfig} PhotosConfig */
/** @typedef {import("../../lib/photos/types").PhotoEntry} PhotoEntry */
/** @typedef {import("../../lib/photos/types").PhotoManifest} PhotoManifest */
/** @typedef {import("../../lib/photos/types").Focal} Focal */

/**
 * Validate the config and list the slots that have a source.
 * Slots without `src` are allowed (gradient fallback) and planned as nothing.
 * @param {PhotosConfig} config
 * @param {string} rootDir
 * @returns {{ id: string, src: string, heic: boolean, cfg: SlotConfig }[]}
 */
export function validateConfig(config, rootDir) {
  const root = path.resolve(rootDir);
  /** @type {{ id: string, src: string, heic: boolean, cfg: SlotConfig }[]} */
  const plan = [];
  for (const [id, cfg] of Object.entries(config)) {
    const { aspect, focal } = cfg;
    if (!Array.isArray(aspect) || aspect.length !== 2 || !aspect.every((n) => Number.isFinite(n) && n > 0)) {
      throw new Error(`Slot "${id}": invalid aspect ${JSON.stringify(aspect)}; expected [w, h] with positive numbers`);
    }
    if (focal && ![focal.x, focal.y].every((n) => Number.isFinite(n) && n >= 0 && n <= 1)) {
      throw new Error(`Slot "${id}": invalid focal ${JSON.stringify(focal)}; x and y must be within 0..1`);
    }
    if (!cfg.src) continue;
    const ext = path.extname(cfg.src).toLowerCase();
    if (!ACCEPTED_EXTENSIONS.includes(ext)) {
      throw new Error(
        `Slot "${id}": unsupported source ${path.basename(cfg.src)}; accepted extensions: ${ACCEPTED_EXTENSIONS.join(" ")}`,
      );
    }
    const src = path.resolve(root, cfg.src);
    if (src !== root && !src.startsWith(root + path.sep)) {
      throw new Error(`Slot "${id}": source ${cfg.src} resolves outside the project root`);
    }
    plan.push({ id, src, heic: ext === ".heic", cfg });
  }
  return plan;
}

/**
 * Dimensions after applying EXIF orientation (5-8 are rotated 90 degrees).
 * @param {{ width: number, height: number, orientation?: number }} meta
 */
export function orientedSize({ width, height, orientation }) {
  return orientation !== undefined && orientation >= 5 && orientation <= 8
    ? { width: height, height: width }
    : { width, height };
}

/** @param {number} v @param {number} min @param {number} max */
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

/**
 * Largest crop of the given aspect inside the image, centered on the focal
 * point and clamped to the image bounds.
 * @param {{ width: number, height: number }} size oriented source size
 * @param {[number, number]} aspect
 * @param {Focal} [focal]
 * @returns {{ left: number, top: number, width: number, height: number }}
 */
export function planCrop(size, aspect, focal = DEFAULT_FOCAL) {
  const ratio = aspect[0] / aspect[1];
  let width = size.width;
  let height = Math.round(width / ratio);
  if (height > size.height) {
    height = size.height;
    width = Math.round(height * ratio);
  }
  const left = clamp(Math.round(focal.x * size.width - width / 2), 0, size.width - width);
  const top = clamp(Math.round(focal.y * size.height - height / 2), 0, size.height - height);
  return { left, top, width, height };
}

/**
 * Widths from `set` that fit the crop (and the optional slot cap). Never
 * upscales; if nothing fits, one output at the largest allowed native width.
 * @param {number} cropWidth
 * @param {number[]} set
 * @param {number} [maxWidth]
 */
export function selectWidths(cropWidth, set, maxWidth) {
  const limit = Math.min(cropWidth, maxWidth ?? Infinity);
  const widths = [...set].sort((a, b) => a - b).filter((w) => w <= limit);
  return widths.length ? widths : [limit];
}

/** File stem for a slot id; colons are unsafe in URLs/filenames. @param {string} id */
export const slotStem = (id) => id.replaceAll(":", "--");

/** @param {unknown} v @returns {string} JSON with sorted object keys */
function canonicalJSON(v) {
  if (Array.isArray(v)) return `[${v.map(canonicalJSON).join(",")}]`;
  if (v && typeof v === "object") {
    const o = /** @type {Record<string, unknown>} */ (v);
    const body = Object.keys(o)
      .filter((k) => o[k] !== undefined)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonicalJSON(o[k])}`);
    return `{${body.join(",")}}`;
  }
  return JSON.stringify(v);
}

/**
 * Idempotency hash over source bytes, output-relevant config, pipeline version
 * and encoder settings. `src` is excluded so renaming a source is a no-op.
 * @param {Uint8Array} bytes
 * @param {SlotConfig} cfg
 * @param {number} version
 */
export function slotHash(bytes, cfg, version) {
  const { src: _src, ...relevant } = cfg;
  return createHash("sha256")
    .update(bytes)
    .update("\0")
    .update(canonicalJSON(relevant))
    .update("\0")
    .update(String(version))
    .update("\0")
    .update(canonicalJSON(ENCODER_SETTINGS))
    .digest("hex");
}

/**
 * Manifest entry for a processed slot. Carries no source path or metadata.
 * @param {{ id: string, hash: string, cfg: SlotConfig, variants: { width: number, height: number }[], blur?: string }} p
 * @returns {PhotoEntry}
 */
export function buildEntry({ id, hash, cfg, variants, blur }) {
  /** @type {PhotoEntry} */
  const entry = {
    hash,
    aspect: [cfg.aspect[0], cfg.aspect[1]],
    focal: { x: cfg.focal?.x ?? DEFAULT_FOCAL.x, y: cfg.focal?.y ?? DEFAULT_FOCAL.y },
    formats: [...(cfg.formats ?? /** @type {import("../../lib/photos/types").PhotoFormat[]} */ (DEFAULT_FORMATS))],
    base: `/photos/${slotStem(id)}-${hash.slice(0, 8)}`,
    variants: variants.map(({ width, height }) => ({ width, height })),
  };
  if (blur) entry.blur = blur;
  return entry;
}

/**
 * Deterministic manifest bytes: sorted slots, fixed key order, 2-space indent.
 * @param {PhotoManifest} manifest
 */
export function serializeManifest(manifest) {
  /** @type {Record<string, PhotoEntry>} */
  const slots = {};
  for (const id of Object.keys(manifest.slots).sort()) {
    const e = manifest.slots[id];
    /** @type {PhotoEntry} */
    const ordered = {
      hash: e.hash,
      aspect: e.aspect,
      focal: { x: e.focal.x, y: e.focal.y },
      formats: e.formats,
      base: e.base,
      variants: e.variants.map(({ width, height }) => ({ width, height })),
    };
    if (e.blur) ordered.blur = e.blur;
    slots[id] = ordered;
  }
  return `${JSON.stringify({ version: manifest.version, slots }, null, 2)}\n`;
}

/**
 * Files in public/photos that the manifest no longer references.
 * @param {string[]} files base names
 * @param {PhotoManifest} manifest
 */
export function orphans(files, manifest) {
  const keep = new Set();
  for (const e of Object.values(manifest.slots)) {
    const stem = e.base.split("/").pop();
    for (const { width } of e.variants) for (const f of e.formats) keep.add(`${stem}-${width}.${f}`);
  }
  return files.filter((f) => !keep.has(f));
}

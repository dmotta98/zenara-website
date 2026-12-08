/** Shared types for the photo pipeline (config, manifest). See openspec/changes/photo-pipeline/design.md. */

/** Focal point in 0..1 of the oriented image; default is the center. */
export type Focal = { x: number; y: number };

export type PhotoFormat = "avif" | "webp" | "png";

export type SlotConfig = {
  /** Source path relative to the repo root. Undefined = no photo yet (gradient fallback). */
  src?: string;
  /** Width:height ratio of the slot box, e.g. [16, 9]. */
  aspect: [number, number];
  focal?: Focal;
  /** Upper bound for generated widths (limits repo growth for small slots). */
  maxWidth?: number;
  /** Overrides the default width set. */
  widths?: number[];
  /** Overrides the default formats (avif + webp). */
  formats?: PhotoFormat[];
  /** Generate a tiny blur placeholder (default true). */
  blur?: boolean;
};

/** Keyed by slot id: `hero`, `service:masaje-50`, `pageIntro:<route>`, `logo`, ... */
export type PhotosConfig = Record<string, SlotConfig>;

export type PhotoEntry = {
  hash: string;
  aspect: [number, number];
  focal: Focal;
  formats: PhotoFormat[];
  /** Public URL base without width/extension, e.g. "/photos/hero-ab12cd34". */
  base: string;
  variants: { width: number; height: number }[];
  /** Base64 data URI of a tiny placeholder. */
  blur?: string;
};

export type PhotoManifest = { version: 1; slots: Record<string, PhotoEntry> };

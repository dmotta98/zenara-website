import type { PhotoEntry, PhotoFormat } from "./types";

export type PictureOptions = { sizes: string; priority?: boolean };

export type PictureModel = {
  sources: { type: string; srcSet: string; sizes: string }[];
  img: {
    src: string;
    width: number;
    height: number;
    objectPosition: string;
    loading: "eager" | "lazy";
    fetchPriority?: "high";
    decoding: "async";
  };
  blur?: string;
};

const MIME: Record<PhotoFormat, string> = {
  avif: "image/avif",
  webp: "image/webp",
  png: "image/png",
};
const FALLBACK_WIDTH = 960;

const url = (base: string, width: number, format: PhotoFormat) => `${base}-${width}.${format}`;

/** Pure: turns a manifest entry into the data `<picture>` needs. AVIF/WebP get sources; PNG is only a fallback. */
export function pictureModel(entry: PhotoEntry, { sizes, priority = false }: PictureOptions): PictureModel {
  const { base, variants, formats } = entry;
  const largest = variants.reduce((a, b) => (b.width > a.width ? b : a));
  const sources = (["avif", "webp"] as const)
    .filter((format) => formats.includes(format))
    .map((format) => ({
      type: MIME[format],
      srcSet: variants.map((v) => `${url(base, v.width, format)} ${v.width}w`).join(", "),
      sizes,
    }));
  const fallbackFormat: PhotoFormat = formats.includes("webp") ? "webp" : formats.includes("png") ? "png" : formats[0];
  const closest = variants.reduce((a, b) =>
    Math.abs(b.width - FALLBACK_WIDTH) < Math.abs(a.width - FALLBACK_WIDTH) ? b : a,
  );
  return {
    sources,
    img: {
      src: url(base, closest.width, fallbackFormat),
      width: largest.width,
      height: largest.height,
      objectPosition: `${entry.focal.x * 100}% ${entry.focal.y * 100}%`,
      loading: priority ? "eager" : "lazy",
      ...(priority ? { fetchPriority: "high" as const } : {}),
      decoding: "async",
    },
    blur: entry.blur,
  };
}

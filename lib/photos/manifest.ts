import manifestJson from "./manifest.generated.json";
import type { PhotoEntry, PhotoManifest } from "./types";

const manifest = manifestJson as unknown as PhotoManifest;

/** Build-time lookup. Server components only: importing this in a client component ships the whole manifest. */
export function getEntry(slot: string): PhotoEntry | undefined {
  return manifest.slots[slot];
}

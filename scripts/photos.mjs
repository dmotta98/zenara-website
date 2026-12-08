#!/usr/bin/env node
/** `npm run photos`: regenerate responsive photo outputs from photos.config.mjs. */
import path from "node:path";
import { fileURLToPath } from "node:url";
import config from "../photos.config.mjs";
import { runPipeline } from "./photos/process.mjs";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

try {
  const { slots } = await runPipeline({
    config,
    rootDir,
    outDir: path.join(rootDir, "public", "photos"),
    manifestPath: path.join(rootDir, "lib", "photos", "manifest.generated.json"),
  });
  if (!slots.length) console.log("photos: no slots with a source; nothing to do");
  for (const { id, status } of slots) console.log(`photos: ${id} ${status}`);
} catch (err) {
  console.error(`photos: ${err instanceof Error ? err.message : err}`);
  process.exit(1);
}

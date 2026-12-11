// @ts-check
/**
 * Photo slots for `npm run photos`. Set `src` (a file in the gitignored
 * `photos-src/`) and `focal` once the owner's originals arrive; slots without
 * `src` keep rendering the gradient placeholder. Aspects mirror the CSS boxes
 * (design D3). See openspec/changes/photo-pipeline/design.md.
 */

/** @type {import("./lib/photos/types").PhotosConfig} */
const config = {
  // Full-bleed home hero, behind a soft gradient. Crop: keep the subject clear of the centered headline.
  hero: { src: "photos-src/hero.jpg", focal: { x: 0.5, y: 0.6 }, aspect: [16, 9], maxWidth: 2400 },
  // Home "about" card. Crop: the owner's face/hands, landscape.
  about: { src: "photos-src/about.jpeg", focal: { x: 0.5, y: 0.45 }, aspect: [3, 2], maxWidth: 1600 },
  // Arch-shaped portrait on the home page. Crop: tight portrait, subject centered.
  arch: { src: "photos-src/arch.heic", focal: { x: 0.5, y: 0.6 }, aspect: [7, 9], maxWidth: 960 },
  // Default intro banner for inner pages (override per route with "pageIntro:<route>").
  pageIntro: { aspect: [16, 9], maxWidth: 1600 },
  // Service cards: short wide strip, so crop around the main subject (hands, treatment area).
  "service:masaje-botas-30": { src: "photos-src/tools.jpeg", focal: { x: 0.5, y: 0.6 }, aspect: [3, 1], maxWidth: 960 },
  "service:masaje-50": { src: "photos-src/face.jpeg", focal: { x: 0.5, y: 0.3 }, aspect: [3, 1], maxWidth: 960 },
  "service:masaje-80": { src: "photos-src/stones.heic", focal: { x: 0.5, y: 0.72 }, aspect: [3, 1], maxWidth: 960 },
  // Header badge: 40 px box, 80 = 2x, 160 covers 3x DPR. Already square; no blur needed.
  logo: { src: "public/logo.png", aspect: [1, 1], widths: [80, 160], formats: ["webp", "png"], blur: false },
};

export default config;

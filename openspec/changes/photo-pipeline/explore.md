# Exploration: photo pipeline

Change: `photo-pipeline` · Phase: explore · Date: 2026-12-08 · Findings verified by the coordinator.

## Current state

- Only real image: `public/logo.png` (PNG, 174 KB, 2000x2000) rendered with `next/image` `fill` in a 40x40 badge (`components/layout/HeaderNav.tsx:70`, no `sizes`). Favicon: `app/icon.png`.
- Five empty photo slots use `components/ui/ImagePlaceholder.tsx` (gradient box, `rect` | `arch`, optional `src` → `next/image` fill):

| Slot | Location | Size |
|---|---|---|
| Home hero (text card over it) | `app/page.tsx:43` | `h-[420px] sm:h-[520px]`, full width |
| Featured-service thumbnails | `app/page.tsx:74` | `h-32` |
| "Sobre Zenara" | `app/page.tsx:100` | `h-64`, half width on desktop |
| Arch | `app/page.tsx:111` | `h-72 w-56` |
| `PageIntro` `withImage` | `components/layout/PageIntro.tsx:27` | `h-48 sm:h-56` (unused by the 6 pages) |

- No `sharp` dependency, no pipeline. [docs/08-roadmap.md](../../../docs/08-roadmap.md) "Photos/video pipeline" already describes `npm run photos`; [docs/01-brand-guide.md](../../../docs/01-brand-guide.md) "Imagery": no photos provided yet.

## Constraints

- **`next/image` optimization does not work on the Worker:** `/_next/image?url=/logo.png&w=64` returns the original 177,835-byte PNG (no `IMAGES` binding, default OpenNext config). Responsive variants must be pre-generated and served as static assets.
- **Source format:** owner shoots iPhone 16 — HEIC with GPS EXIF; HEVC `.MOV`, possibly HDR.
- **HEIC decode:** sharp's prebuilt libvips cannot decode HEIC (HEVC). Convert with macOS built-in `sips` first (script runs on Diego's Mac). Accept `.heic/.jpg/.jpeg/.png`.
- **Public repo:** originals must never be committed (gitignored `photos-src/`); only processed, metadata-free outputs.
- **Workers static assets: 25 MiB per file** → videos need other hosting (R2 or similar) and ffmpeg (H.264, HDR→SDR tone-map, metadata strip). Out of this change.
- **Owner-approved design:** ship tooling + component + slot wiring; photo-per-slot choice is owner content. Gradient placeholder stays as fallback.

## Options

| Topic | Option | Tradeoff |
|---|---|---|
| Serving | (a) Pre-generated `<picture>` + `srcset` | Works on Workers today, zero runtime cost; repo grows with outputs |
| | (b) Cloudflare Images binding / paid transforms | Runtime resizing; paid/extra setup, originals still need metadata stripping |
| | (c) `next/image` `unoptimized` | Simple; no responsive variants |
| Slot config | (a) `photos.config.mjs` | Comments, typed via JSDoc; executable |
| | (b) JSON | Pure data; no comments |
| HEIC | (a) `sips` pre-step | Built-in on macOS; Mac-only |
| | (b) `heic-convert` (WASM) | Cross-platform; slower, extra dep |

**Recommendation:** pre-generated `<picture>` (a), `photos.config.mjs`, `sips` pre-step, `sharp` devDependency.

## Ready for proposal

Yes.

# Design: Photo pipeline

Change: `photo-pipeline` · Phase: design · Date: 2026-12-08 · Inputs: [proposal.md](proposal.md) (approved), [explore.md](explore.md), [specs/](specs/), `openspec/config.yaml`, [docs/07](../../../docs/07-tech-architecture.md).

## Technical Approach

A local Node CLI (`npm run photos`, Diego's Mac) reads `photos.config.mjs`, hashes each configured source, and regenerates only changed slots: `sips` (HEIC only) → `sharp` decode + orient + sRGB → crop around focal point → AVIF/WebP per width → `public/photos/`. It writes a committed manifest `lib/photos/manifest.generated.json`. At build time, a server component `<Photo>` imports the manifest and renders a `<picture>`. Slots with no entry render today's `ImagePlaceholder` gradient unchanged. Pure planning lives apart from sharp/fs/sips I/O (same split as `scripts/lib/migrations.mjs`). There is no runtime image work on the Worker.

## Architecture Decisions

| # | Decision | Rejected alternatives | Rationale |
|---|---|---|---|
| D1 | Config is `photos.config.mjs` with `// @ts-check` and a JSDoc `@type` from `lib/photos/types.ts` | JSON | Comments document crop intent. tsc checks it (`allowJs`). Pure data, no logic. |
| D2 | Slot ids: `hero`, `about`, `arch`, `pageIntro`, `pageIntro:<route>`, `service:<id>` (ids `masaje-botas-30`, `masaje-50`, `masaje-80`), `logo`. The file stem replaces `:` with `--`. | One flat name per slot | Covers optional per-page/per-card photos (approval answer 4). Colons are unsafe in URLs/filenames. |
| D3 | Aspects come from current CSS boxes (table below). `object-cover` and `object-position` = focal still apply at runtime. | Art direction (`<source media>`) per breakpoint | Keeps the layout unchanged (out of scope). Art direction is a follow-up for hero. |
| D4 | Focal is `{ x, y }` in 0..1, default `{0.5, 0.5}`. Crop math is pure `planCrop`. | Pixel offsets; sharp `attention` strategy | Independent of resolution. Deterministic and testable. |
| D5 | Widths `[480, 960, 1600, 2400]` filtered to ≤ min(crop width, optional slot `maxWidth`). If the result is empty, use `[cropWidth]`. | Fixed set with upscaling | Spec "No upscaling". `maxWidth: 960` on `arch`/`service:*` (≤ 224/410 CSS px × 2–3 DPR) limits repo growth. |
| D6 | One decode per slot: `sharp(src, { failOn: "error" }).rotate().toColourspace("srgb").raw()` → buffer. Each variant is `extract` → `resize({ width, withoutEnlargement: true })` → encode. `withMetadata`/`keepIccProfile` are never called. | Single chained pipeline per variant | Avoids sharp's rotate/extract ordering pitfalls, decodes 24 MP once, and the default sharp output strips EXIF/XMP/ICC. Browsers treat untagged files as sRGB. |
| D7 | Encoders: AVIF `{ quality: 50, effort: 4, chromaSubsampling: "4:2:0" }`, WebP `{ quality: 75, effort: 5 }`, PNG (logo only) `{ palette: true, compressionLevel: 9 }` | Higher quality | Photos sit behind soft gradients and cards. These are sharp/web-common defaults. Tune after the manual visual check. |
| D8 | HEIC: only on `darwin`, `execFile("sips", ["-s","format","jpeg","-m",SRGB_ICC,src,"--out",tmp])` into `fs.mkdtemp(os.tmpdir())`, removed in `finally`. Off darwin, throw `HEIC requires macOS sips`. | `heic-convert` WASM | Approval: only Diego runs it. `-m` matches to sRGB (HDR gain map dropped → SDR). sharp converts to sRGB again anyway. |
| D9 | Idempotency: `hash = sha256(sourceBytes ‖ canonicalJSON(slotConfig) ‖ PIPELINE_VERSION ‖ encoderSettings)`. Skip the slot if the manifest hash matches and all files exist. Write the manifest only if its serialized bytes change. | mtime | Spec "Unchanged rerun". The hash covers the original bytes, so no `sips` run is needed to decide. |
| D10 | Output `public/photos/<stem>-<hash8>-<w>.<ext>`. After a successful run, prune `public/photos/*` files not referenced by the manifest. | Stable names | Content-addressed names allow `immutable` caching. Pruning prevents orphan growth. |
| D11 | Atomic per slot: encode all variants into memory first, then write. Any error → exit 1, nothing written for that slot. | Stream to disk | Spec "no partial outputs". |
| D12 | Manifest is committed JSON: `{ version: 1, slots: { [id]: entry } }`, with stable key order and 2-space indent | Generated `.ts` | Reviewable diffs, `resolveJsonModule`. No paths/EXIF (spec). |
| D13 | Placeholder: 16 px-wide WebP (q 40) as a base64 data URI (~200–400 B), used as `background-image` on the `<img>` | Dominant color; LQIP 32 px | Gives a recognisable shape for a few hundred bytes. With ≤ 8 slots this stays under 3 KB of HTML. 32 px is about 4× larger for little gain. |
| D14 | `ImagePlaceholder` swaps its unused `src` (next/image) for `children`. `<Photo>` renders `ImagePlaceholder` + `<picture>` child, or the bare placeholder when the slot is missing. | New wrapper markup | Call sites change one tag each. The gradient stays identical (spec fallback). |
| D15 | Logo is slot `logo` (`public/logo.png`, 1:1, `widths: [80, 160]`, formats `webp` + `png`, no blur). Server `Logo.tsx` is passed by `Header.tsx` into client `HeaderNav` as a `logo: ReactNode` prop. | Import the manifest in `HeaderNav` | A client import would ship the whole manifest JS. 80 = 2× of the 40 px badge, 160 covers 3× DPR. Should be < 10 KB. |
| D16 | `public/_headers`: `/photos/*` → `Cache-Control: public, max-age=31536000, immutable` | `next.config` `headers()` | Workers static assets serve `_headers` from the assets dir (OpenNext copies `public/`). This is **unverified for this setup**: confirm with `curl -I` on desa. If it is not honored, it becomes a follow-up. It is harmless either way. |

### Slot geometry (D3/D5)

| Slot | CSS box (mobile → desktop) | Aspect | maxWidth | `sizes` at call site |
|---|---|---|---|---|
| `hero` | 390×420 → full×520 | 16:9 | 2400 | `100vw` |
| `about` | 342×256 → ~472×256 | 3:2 | 1600 | `(min-width: 640px) 50vw, 100vw` |
| `arch` | 224×288 | 7:9 | 960 | `224px` |
| `service:<id>` | ~340×128 → ~410×128 | 3:1 | 960 | `(min-width: 640px) 50vw, 100vw` |
| `pageIntro[:route]` | 342×192 → ~430×224 | 16:9 | 1600 | `(min-width: 640px) 45vw, 100vw` |

## Data Flow

```
photos-src/*.heic|jpg|png ─(gitignored)
        │ read bytes → hash ──[unchanged]──→ skip
        ▼ [changed]
 heic? sips→tmp.jpg ─→ sharp rotate+sRGB raw ─→ planCrop/selectWidths (pure)
        ▼
 encode avif/webp (+blur) in memory ─→ write public/photos/<stem>-<h8>-<w>.<ext>
        ▼
 manifest.generated.json (if bytes changed) ─→ prune orphans
        ▼ (next build)
 <Photo slot> → lib/photos/manifest.ts → <picture> | ImagePlaceholder
```

## Interfaces / Contracts

```ts
// lib/photos/types.ts
export type Focal = { x: number; y: number };
export type PhotoFormat = "avif" | "webp" | "png";
export type SlotConfig = { src?: string; aspect: [number, number]; focal?: Focal;
  maxWidth?: number; widths?: number[]; formats?: PhotoFormat[]; blur?: boolean };
export type PhotosConfig = Record<string, SlotConfig>; // src undefined = no photo yet
export type PhotoEntry = { hash: string; aspect: [number, number]; focal: Focal;
  formats: PhotoFormat[]; base: string; // "/photos/hero-ab12cd34"
  variants: { width: number; height: number }[]; blur?: string };
export type PhotoManifest = { version: 1; slots: Record<string, PhotoEntry> };
```

`scripts/photos/plan.mjs` (pure): `validateConfig`, `orientedSize(meta)`, `planCrop(size, aspect, focal)`, `selectWidths(cropW, set, maxWidth?)`, `slotStem(id)`, `slotHash(bytes, cfg, version)`, `buildEntry(...)`, `serializeManifest(m)`, `orphans(files, manifest)`.
`scripts/photos/process.mjs` (I/O): `runPipeline({ config, rootDir, outDir, manifestPath, platform, execFile })`, with everything injected so tests can use temp dirs.
`<Photo slot alt sizes priority? shape? className? badge?>`: `alt` is required (`""` for decorative hero/arch). `priority` → `loading="eager" fetchPriority="high"`, otherwise `loading="lazy"`. Always `decoding="async"`. `<img>` is `absolute inset-0 h-full w-full object-cover` with `width`/`height` from the largest variant and `object-position` from focal. Fallback `src` = WebP variant closest to 960. No CLS, because the wrapper box is fixed by CSS. Pure `pictureModel(entry, opts)` in `lib/photos/picture.ts` builds the srcsets.

## File Changes

| PR | File | Action | ~Lines |
|---|---|---|---|
| 1 | `.gitignore` (`/photos-src/`), `package.json` (`photos` script) | Modify | 4 |
| 1 | `lib/photos/types.ts` | Create | 30 |
| 1 | `photos.config.mjs` (all slots, `src` unset except `logo`) | Create | 45 |
| 1 | `scripts/photos/plan.mjs` / `plan.test.ts` | Create | 120 / 150 |
| 2 | `package.json` (`sharp ^0.34` devDep) | Modify | 1 |
| 2 | `scripts/photos/process.mjs`, `scripts/photos.mjs` (CLI) | Create | 130 + 25 |
| 2 | `scripts/photos/process.test.ts` | Create | 120 |
| 2 | `lib/photos/manifest.generated.json` (`{version:1,slots:{}}`) | Create (generated) | — |
| 3 | `lib/photos/manifest.ts`, `lib/photos/picture.ts` + `picture.test.ts` | Create | 20 + 50 + 70 |
| 3 | `components/ui/Photo.tsx` + `Photo.test.ts`, `components/ui/Logo.tsx` | Create | 50 + 50 + 30 |
| 3 | `components/ui/ImagePlaceholder.tsx`, `app/page.tsx`, `PageIntro.tsx` (`imageSlot` prop), `Header.tsx`, `HeaderNav.tsx` | Modify | 45 |
| 3 | `public/_headers`; logo outputs + manifest (generated) | Create | 3 |
| 3 | docs/01, 07, 08, 11, README | Modify | 50 |

The proposal's PR1 (≈ 625 lines) exceeds 400 and is split into PR1 (pure plan, ≈ 350) and PR2 (I/O runner, ≈ 275). The proposal's PR2 becomes PR3 (≈ 370). Generated binaries, the manifest, and `package-lock.json` are excluded from the count.

## Testing Strategy (strict TDD, RED first)

| Layer | What | Approach |
|---|---|---|
| Unit | `planCrop` (4000×3000 16:9 x=0.8 biased right, x=1.0 clamped), `selectWidths` (1000→[480,960], 300→[300], maxWidth), `orientedSize` (orientation 6 swaps), `validateConfig` (gif rejected, lists extensions, bad focal), `slotHash` (focal change → new hash), `serializeManifest` stable, `orphans`, `pictureModel` srcsets | Vitest, no I/O |
| Integration | Fixture built in-test: `sharp({create}).jpeg().withExif({ IFD0:{…}, IFD3:{ GPSLatitude… } }).withXmp(…)` plus an orientation-6 fixture. `runPipeline` writes into `fs.mkdtemp`. Assertions: `metadata()` of every output has no `exif`/`xmp`/`icc`/`orientation`, portrait output, widths decode correctly, second run leaves mtimes and manifest bytes unchanged, a corrupt `.jpg` exits with an error and writes no files. A HEIC case uses `it.runIf(darwin)` with `sips -s format heic`. A non-darwin HEIC case uses injected `platform: "linux"` and expects the error. | Vitest, real sharp |
| Render | `Photo` without an entry === `ImagePlaceholder` markup. With an entry: `<picture>` has avif and webp sources, `lazy` vs `priority` | `renderToStaticMarkup` in `.test.ts` (Vitest include is `*.test.ts`); `vi.mock("@/lib/photos/manifest")` |
| Manual | Visual crop/colour check, logo < 10 KB, `curl -I` cache header on desa | docs/11 |

## Threat Matrix

| Boundary | Applicability | Design response | Planned RED tests |
|---|---|---|---|
| Documentation-like paths | N/A: no file classification | — | — |
| Git repository selection | N/A: no git commands | — | — |
| Commit state | N/A: nothing committed by the script; `.gitignore` only | — | — |
| Push state | N/A | — | — |
| PR commands | N/A | — | — |
| Subprocess (`sips`), added row | Applicable | `execFile` with an argv array and no shell. The source must resolve inside `rootDir`. The temp dir is always removed. | Path escaping root rejected; non-darwin HEIC error; temp dir removed after a sips failure (injected `execFile`) |

## Migration / Rollout

No migration. PR1 → PR2 → PR3, each green on `npm test` + `npm run typecheck`. Slots stay as gradients until Diego adds `src` and runs `npm run photos`. Rollback per the proposal.

## Open Questions

- [ ] Does the Workers assets `_headers` file apply under OpenNext here? Verify on desa (D16).
- [ ] Hero 16:9 on a 0.93:1 mobile box crops heavily. Is art direction needed once the real photo is in?

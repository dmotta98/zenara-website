# Tasks: Photo pipeline

Change: `photo-pipeline` · Inputs: proposal.md, specs/photo-asset-pipeline, specs/responsive-photo-rendering, design.md (approved 2026-12-08) · Strict TDD: a RED test task precedes every Vitest-testable GREEN task (`npm test`, `npm run typecheck`).

Legend: **[agent]** code/docs by the agent · **[human]** Diego (device, files, browser, dashboard) · `BLOCKS` = must finish before the named task starts. Each unit = one PR to `main` (protected: PR + `checks`). Spec scenario tags: (a) unit, (b) fixture/integration, (c) manual. Spec refs: PAP = photo-asset-pipeline, RPR = responsive-photo-rendering.

## Review Workload Forecast

| Field | Value |
|-------|-------|
| Estimated changed lines | ~995 (PR1 ~360, PR2 ~275, PR3 ~370); generated binaries, manifest and `package-lock.json` excluded |
| 400-line budget risk | Low per PR (max ~370), High as a single PR (proposal's PR1 alone was ~625) |
| Chained PRs recommended | Yes |
| Suggested split | PR1 (pure planning) → PR2 (sharp runner + CLI) → PR3 (`<Photo>`/Logo/wiring/`_headers`/docs) |
| Delivery strategy | ask-always |
| Chain strategy | stacked-to-main (pending confirmation) |

Decision needed before apply: Yes
Chained PRs recommended: Yes
Chain strategy: stacked-to-main
400-line budget risk: Low

| Unit | Est. lines | PR boundary |
|------|-----------|-------------|
| 1 | ~360 (gitignore/package 4, types 30, config 45, plan 120, plan test 150, spec amendment ~10) | PR 1 |
| 2 | ~275 (process 130, CLI 25, test 120; sharp devDep 1) | PR 2, after PR 1 merged |
| 3 | ~370 (manifest 20, picture 50 + test 70, Photo 50 + test 50, Logo 30, modified files 45, `_headers` 3, docs 50) | PR 3, after PR 2 merged |

### Suggested Work Units

| Unit | Goal | Likely PR | Focused test command | Runtime harness | Rollback boundary |
|------|------|-----------|----------------------|-----------------|-------------------|
| 1 | Pure planning core + config + spec amendment | PR 1 | `npx vitest run scripts/photos/plan.test.ts` | `git check-ignore photos-src/a.heic` | Revert PR (no runtime effect) |
| 2 | Sharp runner + CLI with fixture tests | PR 2 | `npx vitest run scripts/photos/process.test.ts` | `npm run photos` with empty config = no-op | Revert PR; nothing consumes outputs yet |
| 3 | `<Photo>`, Logo, slot wiring, `_headers`, docs | PR 3 | `npx vitest run lib/photos components/ui/Photo.test.ts` | `npm run build`; desa `curl -I` | Revert PR; slots return to gradients, logo to `logo.png` |

## Unit 1: Pure planning core (PR 1)

Human (can run in parallel with PR 1, none block it):
- [ ] H1.1 [human] Ask the owner to send the originals: AirDrop, cable, or iCloud "Original" (NOT WhatsApp, which recompresses and strips orientation/metadata). Wanted: hero, about, arch, optional page-intro and per-service photos. BLOCKS H3.1.
- [x] H1.2 [human] Confirm `sharp` resolves to `>= 0.34` (`npm ls sharp` after PR 2 installs it, or `npm view sharp version`): `withExif`/`withXmp` are needed by the PR 2 fixtures. BLOCKS 2.1. Resolved: sharp 0.34.5 installed in PR 2 (supports withExif/withXmp).

Agent:
- [x] 1.1 [agent] Amend `specs/photo-asset-pipeline/spec.md` (design D5 goes beyond the spec): extend "No upscaling" with "widths SHALL also not exceed the slot's optional `maxWidth`" and add a scenario "Slot max width (a): GIVEN cropped width 3000 and slot maxWidth 960 WHEN widths are selected THEN widths are `[480, 960]`". Add a matching "Slot max width" case to 1.3. Spec: PAP No upscaling.
- [x] 1.2 [agent] Add `/photos-src/` to `.gitignore` and the `photos` script (`node scripts/photos.mjs`) to `package.json`. Spec: PAP Originals never committed (scenario "Ignore rule (b)", verified by `git check-ignore photos-src/a.heic`).
- [x] 1.3 [agent] RED: `scripts/photos/plan.test.ts` (no I/O). Cases:
  - `validateConfig`: `photo.gif` rejected with the file name and `.heic .jpg .jpeg .png` listed (PAP "Unsupported extension"); case-insensitive extensions accepted; bad focal (outside 0..1) and bad aspect rejected; slot without `src` allowed; `JPEG/PNG without sips` plans no HEIC step (PAP "JPEG/PNG without sips"); source resolving outside `rootDir` rejected (threat row).
  - `orientedSize`: orientation 6 swaps width/height (PAP "Rotated source", unit half).
  - `planCrop`: 4000x3000, 16:9, focal x=0.8 y=0.5 → 16:9 region, within bounds, biased right (PAP "Crop math"); focal x=1.0 clamped to the right edge (PAP "Focal point near edge"); default focal centers.
  - `selectWidths`: 1000 → `[480, 960]` (PAP "Small source"); 300 → `[300]` (PAP "Tiny source"); 3000 with `maxWidth: 960` → `[480, 960]` (amended requirement).
  - `slotStem`: `service:masaje-50` → `service--masaje-50`.
  - `slotHash`: stable for same input; focal change → different hash (PAP "Focal point changed"); aspect/widths/`PIPELINE_VERSION` also change it; unchanged input matches (idempotency, unit half of "Unchanged rerun").
  - `buildEntry`/`serializeManifest`: entry has `hash`, `aspect`, `focal`, `formats`, `base`, per-width `width`/`height`, `blur`, and no source filename or EXIF-derived values; stable key order and bytes (PAP "Manifest content").
  - `orphans(files, manifest)`: returns only unreferenced files.
- [x] 1.4 [agent] GREEN: `lib/photos/types.ts` (design Interfaces block) and `scripts/photos/plan.mjs` with the nine pure exports (JSDoc, no side effects on import, no sharp/fs/sips imports). Makes 1.3 pass.
- [x] 1.5 [agent] Create `photos.config.mjs` (`// @ts-check`, JSDoc `@type` from `lib/photos/types.ts`) with every slot from design D2/slot geometry (`hero`, `about`, `arch`, `pageIntro`, `service:masaje-botas-30`, `service:masaje-50`, `service:masaje-80`, `logo`), aspects and `maxWidth` per the geometry table, crop-intent comments, `src` unset except `logo` (`public/logo.png`, `widths: [80, 160]`, `formats: ["webp","png"]`, `blur: false`). Spec: RPR Gradient fallback (no photo ships).
- [x] 1.6 [agent] Verify: `npm test`, `npm run typecheck` (checks `photos.config.mjs` via `allowJs`). Open PR 1 (~360 lines).

## Unit 2: Sharp runner + CLI (PR 2, requires PR 1 merged and H1.2)

- [x] 2.1 [agent] RED: `scripts/photos/process.test.ts` (real sharp, temp dirs from `fs.mkdtemp`; fixtures built in-test with `sharp({create})`). Cases:
  - GPS fixture: `.jpeg().withExif({ IFD0, IFD3 GPS… }).withXmp(…)` → every AVIF/WebP output has no `exif`, `xmp`, `icc`, or `orientation` in `metadata()` (PAP "Metadata fully stripped", "GPS fixture").
  - Orientation-6 landscape fixture → portrait output, no orientation tag (PAP "Rotated source").
  - 3000 px source → each selected width has `.avif` and `.webp` that decode at that width (PAP "Both formats"); files are named `<stem>-<hash8>-<w>.<ext>` (design D10).
  - Second run: no output mtime and no manifest bytes change (PAP "Unchanged rerun"); deleting one output regenerates; focal change regenerates.
  - Corrupt `.jpg` → rejects with the file name, writes no outputs for the slot, other slots untouched (PAP "Corrupt file"; D11 atomic).
  - Missing source file → error naming the file (PAP Unsupported input rejected).
  - HEIC: `it.runIf(process.platform === "darwin")` using `sips -s format heic` produces outputs (PAP "HEIC source converted"); injected `platform: "linux"` → error "HEIC requires macOS sips" (PAP "HEIC on a machine without sips"); injected `execFile` that throws → temp dir removed (threat row).
  - Orphan pruning removes unreferenced `public/photos/*` files after a successful run only.
  - Logo slot (`widths: [80,160]`, webp+png) output files each < 10 KB for a synthetic logo-like fixture is covered in 3.x; here assert png/webp formats are produced without avif.
- [x] 2.2 [agent] Add `sharp` `^0.34` to `devDependencies` (lockfile excluded from the line count).
- [x] 2.3 [agent] GREEN: `scripts/photos/process.mjs` `runPipeline({ config, rootDir, outDir, manifestPath, platform, execFile })`: single `.rotate().toColourspace("srgb").raw()` decode per slot, `extract` → `resize({ withoutEnlargement: true })` → encode with design D7 settings, never `withMetadata`/`keepIccProfile`; encode all variants in memory, then write (D11); HEIC via `execFile("sips", [...])` argv array into `mkdtemp` removed in `finally` (D8); write the manifest only if its bytes change; prune orphans last.
- [x] 2.4 [agent] `scripts/photos.mjs` thin CLI (reads `photos.config.mjs`, calls `runPipeline`, prints per-slot `skipped|generated`, exit 1 with message on error) and committed empty `lib/photos/manifest.generated.json` (`{ "version": 1, "slots": {} }`). With an empty/no-`src` config the command is a no-op.
- [x] 2.5 [agent] Verify: `npm test`, `npm run typecheck`; `npm run photos` runs clean on the repo (only `logo` configured: generates logo assets, confirm manifest bytes stable on a second run). Open PR 2 (~275 lines).

## Unit 3: `<Photo>`, Logo, wiring, `_headers`, docs (PR 3, requires PR 2 merged)

Agent:
- [x] 3.1 [agent] RED: `lib/photos/picture.test.ts` for `pictureModel(entry, opts)`: AVIF and WebP sources with `480w, 960w` srcsets and `sizes` (RPR "Markup"); fallback `src` = WebP closest to 960; `width`/`height` from the largest variant and aspect-matched (RPR "Reserved space"); focal → `object-position`; `priority` → `eager` + `fetchPriority="high"`, else `lazy`; `formats: ["webp","png"]` (logo) emits only those types.
- [x] 3.2 [agent] GREEN: `lib/photos/picture.ts` and `lib/photos/manifest.ts` (typed import of `manifest.generated.json`, `getEntry(slot)`).
- [x] 3.3 [agent] RED: `components/ui/Photo.test.ts` (`renderToStaticMarkup`, `vi.mock("@/lib/photos/manifest")`): without an entry → output equals current `ImagePlaceholder` markup, same variant and size classes (RPR "Unassigned slot"); with an entry → `<picture>` with avif + webp sources and `<img alt="Treatment room">` (RPR "Markup", "Alt rendered"); blur placeholder as `background-image` (RPR No layout shift); never imports `next/image` optimizer path. `alt` required: add `// @ts-expect-error` usage without `alt` so `npm run typecheck` fails when the prop is optional (RPR "Missing alt").
- [x] 3.4 [agent] GREEN: `components/ui/Photo.tsx` (props `slot alt sizes priority? shape? className? badge?`) and modify `components/ui/ImagePlaceholder.tsx` to accept `children` in place of its unused `src` (D14), keeping gradient markup identical.
- [x] 3.5 [agent] RED then GREEN: a Logo test (`components/ui/Logo.test.ts`) asserting the generated logo assets in `public/photos/` are each < 10 KB and the badge `<img>` references the small asset, not `/logo.png` (RPR "Logo size", "Badge appearance" unit half). Then `components/ui/Logo.tsx` (server) and wire `Header.tsx` to pass `logo: ReactNode` into client `HeaderNav.tsx` (D15). Requires the logo outputs/manifest generated by 2.5.
- [x] 3.6 [agent] Wire slots (one tag change each): `app/page.tsx` hero, service thumbnails (`service:<id>`), "Sobre Zenara", arch; `PageIntro.tsx` `imageSlot` prop (default `pageIntro`, per-route `pageIntro:<route>`) with `sizes` per the slot geometry table. Add a wiring test: with mocked entries every wired slot renders `<picture>` (RPR "Slots wired"); with none, markup is unchanged.
- [x] 3.7 [agent] Create `public/_headers`: `/photos/*` → `Cache-Control: public, max-age=31536000, immutable` (D16).
- [x] 3.8 [agent] Verify: `npm test`, `npm run typecheck`, `npm run build`. Open PR 3 (~370 lines, excluding generated binaries/manifest).

Human after PR 3 merges to `main` and is deployed on desa (BLOCKS 3.10 docs claims, not code):
- [ ] H3.1 [human] Place the owner's originals in `photos-src/` (gitignored), fill `photos.config.mjs` (`src`, `focal`), run `npm run photos`, review output sizes, commit the generated `public/photos/*` and manifest in a follow-up (`feat: add owner photos`); that PR may exceed lines only by generated binaries. Requires H1.1.
- [ ] H3.2 [human] Verify `_headers` on desa (D16 open question): `curl -I https://<desa-url>/photos/<file>` shows `cache-control: public, max-age=31536000, immutable`. If absent or overridden under OpenNext/Workers: record in docs/11, keep `_headers` (harmless), and open a follow-up (e.g. Worker-side headers or `next.config` `headers()` for `/photos/*`). Do not block the change.
- [ ] H3.3 [human] Visual checks on desa at mobile and desktop widths (RPR c scenarios):
  - Hero crop on mobile (16:9 into a ~0.93:1 box crops heavily): adjust `focal`, or file a follow-up for art direction (design open question 2).
  - Throttled load (DevTools Slow 4G): content below photos does not move; blur placeholder shows ("Throttled load").
  - Design unchanged versus the pre-change site except assigned photos: layout, spacing, overlays, text card ("Design unchanged").
  - Mixed cards: one service photo, others stay gradients ("Mixed cards").
  - Header logo badge looks identical to before, loads the small asset (Network tab < 10 KB) ("Badge appearance").
  - Colour/crop sanity of AVIF vs WebP; tune design D7 quality if banding appears (PIPELINE_VERSION bump).

## Closing

- [ ] 4.1 [agent] Docs sync (rides in PR 3, finalised after H3.2/H3.3 results): docs/08-roadmap.md (photos item checkbox), docs/11-mvp-status.md ("Accomplished": pipeline shipped, `_headers` verification result, visual checks), docs/07-tech-architecture.md (pipeline, `public/photos/`, `_headers` caveat on Workers), docs/01 and docs/README.md "Decisions confirmed" (originals gitignored, local-only generation, no runtime image work, `<Photo>` over `next/image`). Confirm no doc claim contradicts `git log`; if H3.2/H3.3 finish after PR 3 merges, land the result in a docs-only PR.

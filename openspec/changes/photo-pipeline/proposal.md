# Proposal: Photo pipeline

Change: `photo-pipeline` · Phase: propose · Date: 2026-12-08 · Source: [explore.md](explore.md)

## Intent

The owner-approved design has five photo slots that show only gradients, and the owner's iPhone photos (HEIC with GPS EXIF) cannot be published raw in a public repo. `next/image` optimization does not run on the Worker, so a 2000px logo ships to a 40px badge. Goal: one local command turns owner photos into private-safe, responsive, slot-cropped assets, and the site renders them with a graceful fallback.

## Scope

### In Scope
- `npm run photos` (Mac): HEIC→JPEG via `sips`, then `sharp` auto-rotate, strip all metadata, crop per slot aspect + focal point, AVIF + WebP at widths `[480, 960, 1600, 2400]` (no upscaling) into `public/photos/`.
- Slot config `photos.config.mjs` (slot → source file, aspect, focal point); generated manifest (widths, dimensions, tiny blur placeholder).
- Idempotent runs (skip unchanged by content hash); `photos-src/` gitignored.
- `<Photo slot>` component rendering `<picture>` with `srcset`/`sizes`; falls back to `ImagePlaceholder` when the slot has no photo.
- Wire the five slots (home hero, service thumbnails, "Sobre Zenara", arch, `PageIntro`).
- Logo quick win: small pre-generated logo for the 40px badge.
- Docs sync.

### Out of Scope
Videos (ffmpeg, HDR→SDR, R2 hosting — phase 2); choosing which photo goes in which slot (owner content); Cloudflare Images / runtime resizing; layout or design changes; favicon.

## Capabilities

### New Capabilities
- `photo-asset-pipeline`: local processing of source photos into metadata-free, cropped, multi-width AVIF/WebP plus manifest.
- `responsive-photo-rendering`: slot-based `<picture>` rendering with placeholder fallback.

### Modified Capabilities
None.

## Approach

Pure planning module (crop math, width selection, manifest shape) separate from a thin I/O runner using `sharp`. Strict TDD: Vitest unit tests for planning; fixture-based integration test asserting outputs contain no EXIF/GPS. Component reads the generated manifest at build time; no `next/image` optimizer.

**Alternatives:** Cloudflare Images binding (runtime resize, paid, still needs stripping); `next/image unoptimized` (no responsive variants); `heic-convert` WASM instead of `sips` (cross-platform, slower, extra dep).

### PR split (400-line budget)

| PR | Content |
|---|---|
| 1 | `sharp` devDep, config, planning module + tests, runner + metadata-strip integration test, `.gitignore` |
| 2 | `<Photo>` component + tests, slot wiring, logo variant, docs |

## Affected Areas

| Area | Impact |
|---|---|
| `scripts/photos/*`, `photos.config.mjs`, `package.json`, `.gitignore` | New/Modified |
| `public/photos/`, generated manifest | New |
| `components/ui/Photo.tsx`, `components/ui/ImagePlaceholder.tsx` | New/Modified |
| `app/page.tsx`, `components/layout/PageIntro.tsx`, `components/layout/HeaderNav.tsx` | Modified |

## Risks

| Risk | Likelihood | Mitigation |
|---|---|---|
| Original with GPS committed | Med | Gitignored `photos-src/`; integration test asserts no EXIF/GPS in outputs |
| `sips` Mac-only | High | Documented; JPEG/PNG sources work anywhere |
| Repo/asset size growth | Med | Width cap, no upscaling, AVIF |
| Bad crop on owner photos | Med | Per-slot focal point in config |
| HDR HEIC colors shift | Low | Convert to sRGB; manual visual check |

## Rollback Plan

PR1: remove script, config, devDep (no runtime impact). PR2: revert component/wiring — slots return to `ImagePlaceholder`; delete `public/photos/`. Redeploy previous Worker version via dashboard if needed.

## Dependencies

`sharp` (devDependency); macOS `sips`; owner photos for real content.

## Success Criteria

- [ ] `npm run photos` on an iPhone HEIC produces AVIF/WebP with zero EXIF/GPS (tested).
- [ ] Second run with unchanged sources writes nothing.
- [ ] Slots without a photo render the gradient exactly as today.
- [ ] Logo badge transfers < 10 KB.
- [ ] `npm test` and `npm run typecheck` green per PR.

## Docs to update

[docs/08-roadmap.md](../../../docs/08-roadmap.md), [docs/11-mvp-status.md](../../../docs/11-mvp-status.md), [docs/07-tech-architecture.md](../../../docs/07-tech-architecture.md) (image serving), [docs/01-brand-guide.md](../../../docs/01-brand-guide.md) "Imagery", [docs/README.md](../../../docs/README.md) (decisions).

## Proposal question round

Assumptions needing user review:
1. Who runs `npm run photos` — only Diego, or should the owner be able to drop photos herself (affects Mac-only `sips`)?
2. Should sample/stock photos ever appear before the owner provides hers, or gradients until then?
3. Is face/client privacy a concern (photos of clients in treatment need consent)?
4. One photo per slot, or should service thumbnails support one photo per service?

## Approval

Approved by Diego on 2026-12-08, with these answers to the open questions:

1. **Who runs the script:** only Diego, on his Mac (`sips` is acceptable). The owner sends originals (AirDrop/cable/iCloud original size, not WhatsApp).
2. **Sample photos before the owner's arrive:** no. Slots keep the `ImagePlaceholder` gradient until real photos are assigned; no stock photos.
3. **Photos of clients during treatment:** require the client's written consent (image is personal data under Ley 18.331). Preferred: hands, back, or the space, without identifiable faces.
4. **Per-service card thumbnails:** optional per card; the config allows it, cards without a photo keep the gradient.

Specs (`photo-asset-pipeline`, `responsive-photo-rendering`) and design (3-PR split) approved by Diego on 2026-12-08.

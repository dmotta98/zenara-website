# Responsive Photo Rendering Specification

## Purpose

`<Photo slot>` renders pre-generated assets responsively with a gradient fallback, and the site wires the five approved slots plus a small logo. Depends on the manifest from `photo-asset-pipeline`. Verification tags: (a) Vitest unit, (b) Vitest fixture/integration, (c) manual/visual.

## Requirements

### Requirement: Responsive picture markup

For a slot with a photo, `<Photo>` SHALL render `<picture>` with AVIF and WebP `<source>` elements carrying `srcset` (all manifest widths) and `sizes`, and a fallback `<img>`. It SHALL NOT use the `next/image` optimizer.

#### Scenario: Markup (a)
- GIVEN a manifest entry with widths 480, 960
- WHEN `<Photo slot="hero">` renders
- THEN output has `image/avif` and `image/webp` sources with `480w, 960w` srcset, `sizes`, and an `<img>`

### Requirement: Alt text required

`<Photo>` SHALL require an `alt` prop (compile-time). A decorative photo SHALL use an explicit empty `alt=""`.

#### Scenario: Missing alt (a)
- GIVEN a usage without `alt`
- WHEN typechecked
- THEN `npm run typecheck` fails

#### Scenario: Alt rendered (a)
- GIVEN `alt="Treatment room"`
- WHEN rendered
- THEN the `<img>` has that alt

### Requirement: Gradient fallback

If a slot has no manifest entry, `<Photo>` SHALL render `ImagePlaceholder` exactly as before (same variant, size classes, gradient). No stock or sample photos SHALL ship. Service cards without a photo SHALL keep the gradient.

#### Scenario: Unassigned slot (a)
- GIVEN no manifest entry for `service-1`
- WHEN rendered
- THEN output equals the current `ImagePlaceholder` markup

#### Scenario: Mixed cards (c)
- GIVEN only one of several service cards has a photo
- WHEN the home page loads
- THEN that card shows the photo and the others show gradients

### Requirement: No layout shift

`<Photo>` SHALL reserve space via manifest dimensions or aspect ratio, and SHALL show the blur placeholder until loaded, so loading causes no layout shift.

#### Scenario: Reserved space (a)
- GIVEN a manifest entry with width, height, aspect
- WHEN rendered
- THEN the img has width/height attributes or an aspect-ratio style matching the entry

#### Scenario: Throttled load (c)
- GIVEN a throttled network
- WHEN the home page loads
- THEN content below photos does not move

### Requirement: Slot wiring

Home hero, service thumbnails, "Sobre Zenara", arch, and `PageIntro` `withImage` SHALL use `<Photo>`. Each slot's `sizes` SHALL reflect its rendered width.

#### Scenario: Slots wired (a)
- GIVEN the config assigns a photo to each slot
- WHEN the pages render
- THEN each slot renders a `<picture>`

#### Scenario: Design unchanged (c)
- GIVEN the approved design
- WHEN compared with the pre-change site at mobile and desktop widths
- THEN only the assigned photos differ; layout, spacing, overlays, and text card are identical

### Requirement: Logo badge variant

The 40px header badge SHALL load a pre-generated small logo (not the 2000x2000 PNG) totaling under 10 KB transferred, with unchanged appearance.

#### Scenario: Logo size (b)
- GIVEN the generated logo asset
- WHEN its file size is checked
- THEN it is under 10 KB

#### Scenario: Badge appearance (c)
- GIVEN the header on desktop and mobile
- WHEN compared with the previous badge
- THEN it looks the same and references the small asset

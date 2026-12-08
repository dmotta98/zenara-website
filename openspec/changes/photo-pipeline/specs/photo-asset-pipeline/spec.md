# Photo Asset Pipeline Specification

## Purpose

Local command (`npm run photos`, run by Diego on macOS) that turns owner source photos into private-safe, slot-cropped, multi-width AVIF/WebP assets plus a manifest. Context: [proposal](../../proposal.md), docs/08-roadmap.md.

Verification tags: (a) Vitest unit, (b) Vitest fixture/integration, (c) manual/visual.

## Requirements

### Requirement: Accepted inputs

The system SHALL accept `.heic`, `.jpg`, `.jpeg`, `.png` sources (case-insensitive). HEIC SHALL be converted to JPEG with `sips` before processing. JPEG/PNG SHALL NOT require `sips`.

#### Scenario: HEIC source converted (b)
- GIVEN a HEIC fixture assigned to a slot, on macOS
- WHEN the pipeline runs
- THEN outputs are produced for that slot

#### Scenario: JPEG/PNG without sips (a)
- GIVEN a `.jpg` or `.png` source and `sips` unavailable
- WHEN the plan is built
- THEN no HEIC conversion step is planned and no error occurs

### Requirement: Unsupported input rejected

The system SHALL fail with a non-zero exit and a message naming the file and the accepted extensions when a configured source has an unsupported extension, is missing, or is undecodable. It SHALL NOT write partial outputs for that slot.

#### Scenario: Unsupported extension (a)
- GIVEN a slot whose source is `photo.gif`
- WHEN the config is validated
- THEN an error names `photo.gif` and lists `.heic .jpg .jpeg .png`

#### Scenario: HEIC on a machine without sips (a)
- GIVEN a HEIC source and `sips` missing
- WHEN the pipeline runs
- THEN it fails clearly stating HEIC requires macOS `sips`

#### Scenario: Corrupt file (b)
- GIVEN a `.jpg` with invalid bytes
- WHEN the pipeline runs
- THEN it exits non-zero and writes no outputs for the slot

### Requirement: Metadata fully stripped

Every output file SHALL contain no GPS, EXIF, or XMP data. ICC handling is a design decision, but outputs SHALL render in sRGB.

#### Scenario: GPS fixture (b)
- GIVEN a fixture with GPS EXIF and XMP
- WHEN processed
- THEN no output (AVIF or WebP) contains GPS, EXIF, or XMP segments

### Requirement: Orientation applied

The system SHALL apply the source orientation to pixels so outputs display upright without relying on an orientation tag.

#### Scenario: Rotated source (b)
- GIVEN a fixture with EXIF orientation 6 (landscape pixels)
- WHEN processed
- THEN output dimensions are portrait and no orientation tag remains

### Requirement: Crop to slot aspect around focal point

Each output SHALL match its slot's configured aspect ratio, cropped around the slot's focal point (default center), staying inside the image bounds.

#### Scenario: Crop math (a)
- GIVEN a 4000x3000 source, aspect 16:9, focal x=0.8 y=0.5
- WHEN the crop is planned
- THEN the region is 16:9, within bounds, and biased toward the right

#### Scenario: Focal point near edge (a)
- GIVEN focal x=1.0
- WHEN the crop is planned
- THEN the region is clamped to the right edge, not outside the image

### Requirement: No upscaling

Output widths SHALL come from `[480, 960, 1600, 2400]` and SHALL be limited to widths not exceeding the cropped source width. Widths SHALL also not exceed the slot's optional `maxWidth`. If no standard width remains (cropped width smaller than 480), one output at the native width SHALL be produced.

#### Scenario: Small source (a)
- GIVEN a cropped width of 1000
- WHEN widths are selected
- THEN widths are `[480, 960]`

#### Scenario: Slot max width (a)
- GIVEN a cropped width of 3000 and a slot `maxWidth` of 960
- WHEN widths are selected
- THEN widths are `[480, 960]`

#### Scenario: Tiny source (a)
- GIVEN a cropped width of 300
- WHEN widths are selected
- THEN the only width is 300

### Requirement: Output formats

For each width the system SHALL write one AVIF and one WebP file under `public/photos/`.

#### Scenario: Both formats (b)
- GIVEN a 3000px source
- WHEN processed
- THEN each selected width has `.avif` and `.webp` files that decode at that width

### Requirement: Idempotent runs

The system SHALL skip a slot when the hash of its source content and relevant config (aspect, focal, widths) is unchanged and outputs exist, writing nothing. Changed input or config, or missing outputs, SHALL regenerate.

#### Scenario: Unchanged rerun (b)
- GIVEN a completed run
- WHEN run again unchanged
- THEN no output file or manifest is modified

#### Scenario: Focal point changed (a)
- GIVEN a changed focal point
- WHEN the plan is built
- THEN the slot is marked for regeneration

### Requirement: Originals never committed

`photos-src/` SHALL be gitignored. Only processed outputs and the manifest SHALL be committable.

#### Scenario: Ignore rule (b)
- GIVEN a file at `photos-src/a.heic`
- WHEN git ignore status is checked
- THEN the file is ignored

### Requirement: Manifest shape

The pipeline SHALL emit a generated manifest keyed by slot id. Each entry SHALL contain `widths`, per-width `width` and `height`, `aspect`, formats available, public URL base, and a tiny blur placeholder. It SHALL contain no source paths or metadata.

#### Scenario: Manifest content (a)
- GIVEN a processed slot
- WHEN the manifest is built
- THEN the entry has all listed fields and no source filename or EXIF-derived values

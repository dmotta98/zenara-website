# Desa Seed Data Specification (OPTIONAL, Unit 5, separate slice)

## Purpose
Synthetic desa data only. Prod data (incl. `medical_notes`, Ley 18.331) MUST NEVER be copied to desa.
Tags: (a) Vitest, (c) manual.

## Requirements

### Requirement: Prod guard
`scripts/seed-desa.mjs` MUST abort when the target URL contains the prod project ref, or is missing, before any write.

#### Scenario: Prod URL (a)
- GIVEN the prod Supabase URL
- WHEN the script starts
- THEN it exits non-zero and performs no write

#### Scenario: Missing URL (a)
- GIVEN no URL
- WHEN it starts
- THEN it exits non-zero

#### Scenario: Desa URL (a/c)
- GIVEN the desa URL
- WHEN it runs
- THEN only synthetic rows are written (verified on the desa project)

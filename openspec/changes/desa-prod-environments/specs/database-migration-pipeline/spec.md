# Database Migration Pipeline Specification

## Purpose
Per-env migrations via `scripts/migrate.mjs` from GitHub Actions. Data model: [docs/10-data-model.md](../../../../../docs/10-data-model.md).
Tags: (a) Vitest, (b) CI, (c) manual.

## Requirements

### Requirement: Explicit target URL
`migrate.mjs` MUST resolve the target DB URL from its input per environment and MUST abort without touching the DB when none is provided.

#### Scenario: URL resolved (a)
- GIVEN a URL for `desa`
- WHEN resolution runs
- THEN that URL is used and no other env's URL is read

#### Scenario: Missing URL (a)
- GIVEN no URL
- WHEN the script starts
- THEN it exits non-zero with a clear message and runs no SQL

### Requirement: Ordered per-env runs
Push to `desa` MUST run migrations automatically against desa. Prod MUST run only after desa succeeded and Diego (sole required reviewer, GitHub Environment `prod`) approves.

#### Scenario: Desa auto (b)
- GIVEN a push to `desa` touching migrations
- WHEN the workflow runs
- THEN the `desa` job applies pending files with no approval

#### Scenario: Prod gated (c)
- GIVEN a push to `prod`
- WHEN the job starts
- THEN it waits for approval and uses the `prod` secret `SUPABASE_DB_URL`

#### Scenario: Idempotent (a)
- GIVEN `_migrations` lists all files
- WHEN the script runs
- THEN nothing is applied; `_migrations` matches per env (c)

### Requirement: Single migration system
Supabase GitHub integration deploys MUST be disabled; the runner MUST use the IPv4 pooler URL.

#### Scenario: Pooler connect (b)
- GIVEN a GitHub runner
- WHEN the job connects with the pooler URL
- THEN it succeeds; integration deploy off is checked in the dashboard (c)

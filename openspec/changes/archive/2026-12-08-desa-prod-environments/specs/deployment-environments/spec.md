# Deployment Environments Specification

## Purpose
Isolated `desa` and `prod` Workers, per-env config, build-time env guard. Context: [docs/07-tech-architecture.md](../../../../../docs/07-tech-architecture.md).
Verification tags: (a) Vitest, (b) CI/workflow run, (c) manual/dashboard.

## Requirements

### Requirement: Per-branch Worker topology
Push to `prod` MUST deploy only `zenara-website`; push to `desa` MUST deploy only `zenara-website-desa`. `wrangler.jsonc` top level MUST be prod; `env.desa` MUST override name and vars.

#### Scenario: Desa push (c)
- GIVEN Workers Builds is connected per branch
- WHEN a commit is pushed to `desa`
- THEN only `zenara-website-desa` deploys, serving desa Supabase and Cal.com values

#### Scenario: Spike gate (c)
- GIVEN Unit 1 is not yet verified
- WHEN `opennextjs-cloudflare build/deploy --env=desa` runs
- THEN the worker name and vars match `env.desa` before prod is reconnected

### Requirement: Branch rules
`prod` MUST reject force-push and deletion and require `checks`; `desa` MUST allow force-push.

#### Scenario: Force-push to prod (c)
- GIVEN the rule is active
- WHEN a force-push targets `prod`
- THEN it is rejected

#### Scenario: Fast-forward promotion (b)
- GIVEN `desa` passed `checks`
- WHEN `desa` is fast-forwarded to `prod`
- THEN the push is accepted without a PR

### Requirement: Build-time env guard
The build (`npm run cf:build` -> `scripts/check-env.mjs`) MUST fail before anything is uploaded when the build-time `NEXT_PUBLIC_APP_ENV` is missing or not a registry key, when the Supabase project ref in `NEXT_PUBLIC_SUPABASE_URL` does not match that env, or when the anon key does not match it (a legacy JWT `ref` must match; an `sb_publishable_` key carries no ref, so only the URL check applies). When `WORKERS_CI_BRANCH` is present it MUST equal the env. The runtime Worker var `APP_ENV` (set in `wrangler.jsonc`) is separate and is not read by the guard.

#### Scenario: Mismatch (a)
- GIVEN `NEXT_PUBLIC_APP_ENV=desa` with the prod ref
- WHEN the guard runs
- THEN it exits non-zero naming the mismatch

#### Scenario: Match and missing (a)
- GIVEN matching values, or an unset `NEXT_PUBLIC_APP_ENV`
- WHEN the guard runs
- THEN it exits 0, or non-zero respectively

#### Scenario: Live failure (c)
- GIVEN a desa Workers Builds build with wrong or missing env values
- WHEN Workers Builds runs
- THEN the build fails before upload (one manual run; accepted evidence 2026-12-07: a preview build on `zenara-website-desa` logged `env-guard: FAIL NEXT_PUBLIC_APP_ENV must be one of prod, desa (got nothing)` and uploaded nothing)

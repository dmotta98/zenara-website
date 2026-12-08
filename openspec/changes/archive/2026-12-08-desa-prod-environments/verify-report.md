# Verify Report: desa-prod-environments

Date: 2026-12-08 · Source: origin/main e7c9b54 · Verdict: **PASS WITH WARNINGS**

Tests: `npm test` 11 files / 119 tests pass; `npx next typegen && npm run typecheck` clean.
Scope decision (user, 2026-12-08): Unit 4b and Unit 5 are deferred out of this change. Task 3.7 accepted via live Workers Builds failure log (PR #34 branch preview build on desa, 2026-12-07: `env-guard: FAIL ... Failed: error occurred while running build command`, nothing uploaded).

Tags: T = Vitest, L = live evidence, M = manual-only, U = unmet/deferred.

## Deployment environments
- Desa push (c): L (desa/prod auto-deploy from branches, smoke PASS 2026-12-08; spike 1.6 passed 2026-12-04)
- Spike gate (c): L (task 1.6 result recorded)
- Force-push to prod (c): L (rejected). "Require `checks`" not evidenced here: M, confirm
- Fast-forward promotion (b): L partial (prod deploys from fast-forward; no explicit run id recorded)
- Guard mismatch (a): T (env-guard.test.ts)
- Guard match/missing (a): T
- Live failure (c): L (3.7 evidence; mismatch variant was a missing-var failure, accepted)

## Database migration pipeline
- URL resolved / Missing URL (a): T (migrations.test.ts)
- Idempotent (a): T; per-env `_migrations` parity (c): L (runs 47873270260, 48133491693)
- Desa auto (b): L
- Prod gated (c): L (approval-gated, encrypted backup decrypted by owner)
- Pooler connect (b): L (TLS verify-full); integration deploy off (c): L (H2.1 checked)

## Keepalive
- Both succeed (b): L (matrix green both envs)
- One env down (b): M/L partial (fail-fast:false in workflow; wrong-secret leg failure recorded under 3.6)
- Wrong secret (a): T (existing keepalive coverage)
- Docs check (c): L (docs/07 line 59 states 60-day limit + default-branch-only)

## Contact spam protection
- Secret unset, warning (a): T (turnstile.test.ts, warn spy)
- Secret set, no token (a): T
- Contact works today (a): T (app/api/contact tests unchanged and green)
- Config check, desa inbox (c): U (desa `CONTACT_INBOX_EMAIL` not set per docs/09)
- 4b scenarios (prod missing secret, form sends token): DEFERRED (policy function `reject-misconfigured` branch is tested at unit level, UI not built)

## Desa seed: DEFERRED (Unit 5, no code).

## Issues

CRITICAL: none.

WARNING
1. Spec/code naming drift: spec says `DEPLOY_ENV`; implementation and live log use `NEXT_PUBLIC_APP_ENV`. Update spec wording on archive (delta merge) so main specs match code.
2. Desa `CONTACT_INBOX_EMAIL` unset: "Config check" scenario unverifiable (M, open in docs/09).
3. tasks.md checkboxes stale: H1.7, H1.8, 1.10, H1.11 unchecked though live evidence shows prod Worker connected, branch protected, force-push rejected, and docs/07 updated. 3.7 and 4.4 also unchecked. Tick them (3.7 with the evidence above) before archive.
4. Task H1.5 (desa Cal.com test calendar/webhook) not confirmed.
5. "Require `checks` on prod" and the explicit fast-forward promotion run are not recorded as evidence.
6. Task 4.4 (contact form submits with no secret on desa/prod; per-env Turnstile widgets created) not recorded.
7. Task 6.1 closing docs (docs/08 checkboxes, README decisions, docs/11) unchecked; verify no contradiction with git log.

SUGGESTION
- `WORKERS_CI_BRANCH` availability still unverified (task 1.8 note); record it from a real build log.
- Add a short docs/11 note recording the 3.7 live evidence.

## Move to follow-up change(s)
- Unit 4b: widget, prod fail-closed, site key/secret per Worker (tasks 4.5-4.9), blocked on owner approval
- Unit 5: desa seed (5.1-5.3) and `desa-seed-data` spec
- Desa `CONTACT_INBOX_EMAIL` + Resend/Cal.com desa wiring (H1.5, Config check scenario)
- Task 4.4 Turnstile widget creation (hostnames only) if still wanted

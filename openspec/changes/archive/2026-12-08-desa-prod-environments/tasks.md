# Tasks: Isolated desa/prod environments

Change: `desa-prod-environments` · Inputs: proposal.md, specs/*, design.md (approved 2026-12-04) · Strict TDD: RED test task precedes every Vitest-testable GREEN task (`npm test`, `npm run typecheck`).

Legend: **[agent]** code/docs by the agent · **[human]** dashboard/CLI by Diego · `BLOCKS` = must finish before the named agent task starts. Each unit = one PR to `main` (protected: PR + `checks`).

## Review Workload Forecast

| Field | Value |
|-------|-------|
| Estimated changed lines | ~960 without 4b (range 900-1,050); ~1,040 with 4b |
| 400-line budget risk | Low per PR (max ~205), High as a single PR |
| Chained PRs recommended | Yes |
| Suggested split | PR1 (U1) → PR2a → PR2b → PR3 → PR4a → [PR4b blocked] → [PR5 optional] |
| Delivery strategy | ask-always |
| Chain strategy | stacked-to-main (pending confirmation) |

Decision needed before apply: Yes
Chained PRs recommended: Yes
Chain strategy: stacked-to-main
400-line budget risk: Low

| Unit | Est. lines | PR boundary |
|------|-----------|-------------|
| 1a | ~110 (wrangler 15, registry 25, test 50, docs 20) | PR 1 (spike), merged before 1b |
| 1b | ~55 (wrangler vars removal, docs/CLAUDE.md) | PR 1b (after spike passes) |
| 2a | ~200 (lib 70, migrate.mjs 45, test 85) | PR 2a |
| 2b | ~95 (workflow 60, docs/package.json 35) | PR 2b |
| 3 | ~165 (guard+CLI 50, test 70, keepalive/pkg/docs 45) | PR 3 |
| 4a | ~110 (turnstile 35, test 60, docs 15) | PR 4a |
| 4b | ~80, BLOCKED | PR 4b |
| 5 | ~140, optional | PR 5 |

Docs 08/README decisions (~20 lines) ride along in the PR that lands each item.

### Suggested Work Units

| Unit | Goal | Likely PR | Focused test command | Runtime harness | Rollback boundary |
|------|------|-----------|----------------------|-----------------|-------------------|
| 1 | desa Worker via `env.desa`, registry | PR 1 / 1b | `npx vitest run scripts/environments.test.ts` | Push `desa`; spike checks a-e | Revert `wrangler.jsonc`; delete desa Worker |
| 2a | Testable migration core | PR 2a | `npx vitest run scripts/migrations.test.ts` | `MIGRATE_ENV=desa npm run db:migrate` | Revert 2 scripts + test |
| 2b | Migration workflow | PR 2b | `npm test` | Push to `desa`, then approved `prod` run | Disable workflow; run manually |
| 3 | Keepalive matrix + env guard | PR 3 | `npx vitest run scripts/env-guard.test.ts` | `workflow_dispatch` keepalive; mismatched build | Revert workflow/script |
| 4a | Turnstile server policy | PR 4a | `npx vitest run lib/turnstile.test.ts` | POST `/api/contact` with no secret | Revert `lib/turnstile.ts` |
| 4b | Widget + prod fail-closed (BLOCKED) | PR 4b | `npx vitest run app/api/contact` | Submit form on desa | Unset secret per Worker |
| 5 | Guarded desa seed (optional) | PR 5 | `npx vitest run scripts/seed.test.ts` | Seed desa; run with prod URL aborts | Delete script |

## Unit 1: Desa spike + wrangler env (PR 1, then PR 1b)

Human (prod Worker untouched throughout 1a):
- [x] H1.1 [human] Supabase: New project (desa). Record the ref. BLOCKS 1.3.
- [x] H1.2 [human] Supabase desa: Authentication → URL Configuration → Site URL = desa Worker URL; Redirect URLs += `<desa-url>/auth/callback`. Auth emails go only to Diego's inbox.
- [x] H1.3 [human] Cloudflare: Workers & Pages → Create → Import repository → Worker `zenara-website-desa`; production branch `desa`; build `npm run cf:build -- --env=desa`; deploy `npx opennextjs-cloudflare deploy --env=desa`; Non-production branch builds Off. BLOCKS 1.6.
- [x] H1.4 [human] Desa Worker → Settings → Build → Variables: `NEXT_PUBLIC_APP_ENV=desa`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_CALCOM_LINK_30/50/80` (test event links), `NODE_VERSION=24`. Settings → Variables and Secrets: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `CALCOM_WEBHOOK_SECRET`, `RESEND_API_KEY`, `KEEPALIVE_SECRET`, `CONTACT_INBOX_EMAIL` (Diego's inbox only). BLOCKS 1.6.
- [ ] H1.5 [human] DEFERRED to `env-followups` (not done as of 2026-12-08; desa Cal.com calendar + webhook still open). Original: Cal.com: test calendar/event types; webhook → `<desa-url>/api/calcom-webhook` with a desa secret. (Not confirmed as of 2026-12-04.)
- [x] H1.6 [human] GitHub: `git push origin main:desa` to create branch `desa`; add `desa` rule (open). BLOCKS 1.6 trigger.

Agent 1a:
- [x] 1.1 [agent] RED: `scripts/environments.test.ts` covering registry keys/refs, `refFromSupabaseUrl` (valid/invalid), `wrangler.jsonc` consistency (strip `^\s*//`, `JSON.parse`; `env.desa.name` = registry desa workerName, `APP_ENV` per env). Spec: deployment-environments.
- [x] 1.2 [agent] GREEN: `scripts/lib/environments.mjs` (registry + `refFromSupabaseUrl`); prod ref `dtknnvtljxurtdsqpykj`, desa ref from H1.1.
- [x] 1.3 [agent] GREEN: add `env.desa` to `wrangler.jsonc` (name `zenara-website-desa`, `vars.APP_ENV=desa`); leave top-level `vars` untouched.
- [x] 1.4 [agent] Add `cf:build` script (placeholder `opennextjs-cloudflare build`; guard added in Unit 3) to `package.json`; keep `cf:deploy`.
- [x] 1.5 [agent] Verify: `npm test`, `npm run typecheck`; open PR 1 (~110 lines).
- [x] 1.6 [human+agent] SPIKE: merge PR 1, push `desa`. PASS requires all: (a) build log uploads `zenara-website-desa`; (b) `zenara-website` has no new deployment; (c) `curl` desa chunks + `rg`: desa ref present, `dtknnvtljxurtdsqpykj` absent; (d) desa `/api/keepalive` returns `ok` and auth middleware works; (e) dashboard Variables shows `APP_ENV=desa`.
  - Result 2026-12-04: **PASSED.** (a) build deployed `zenara-website-desa`; (b) prod `zenara-website` untouched (latest version still `ae16c266`, the manual 2026-12-04 deploy); (c) desa client bundle contains `ndymelzwvucjbwdmfwhq`, not the prod ref; (d) routes OK (`/portal` → 307 to `/ingresar`); `/api/keepalive` and check (e) were not recorded separately. Note: the first build ran before the Build Variables were set and shipped with no Supabase URL (`/portal` 500); a dashboard "Retry build" fixed it.
- [x] 1.7 [agent] NOT NEEDED — spike passed, `env.desa` in one `wrangler.jsonc` is sufficient. Original FAIL branch (any check fails): commit full `wrangler.desa.jsonc`; deploy command `npx opennextjs-cloudflare deploy --config wrangler.desa.jsonc` (if rejected: `npx wrangler deploy --config wrangler.desa.jsonc`); extend registry test to read both files. Resolves open question on `--config`.
- [x] 1.8 [agent] Record spike result and `WORKERS_CI_BRANCH` availability in docs/11; update docs/09. (`WORKERS_CI_BRANCH` availability still unverified — re-check in Unit 3.)

Unit 1b (only after 1.6 passes):
- [x] H1.7 [human] Prod Worker `zenara-website` → Settings → Build → Variables: add the NEXT_PUBLIC set with `NEXT_PUBLIC_APP_ENV=prod`, `NODE_VERSION=24`. Then connect Git (branch `prod`, build `npm run cf:build`, deploy `npx opennextjs-cloudflare deploy`, non-production builds Off). BLOCKS 1.9.
  - Done 2026-12-07: prod Worker `zenara-website` connected to Workers Builds on branch `prod` with the NEXT_PUBLIC build variables (docs/07 "Prod connected").
- [x] H1.8 [human] GitHub: `git push origin main:prod` to create `prod`; Settings → Branches → rule `prod`: block force-push and deletion, require status check `checks`, no PR requirement.
  - Done 2026-12-07: branch `prod` exists (Workers Builds deploys from it); protection set via GitHub API: required status check `checks`, `enforce_admins` true, force-push and deletion blocked, no PR requirement.
- [x] 1.9 [agent] RED then GREEN: extend environments test so top-level `vars` equals `{ APP_ENV: "prod" }`, then remove the `NEXT_PUBLIC` entries from `wrangler.jsonc` `vars`.
- [x] 1.10 [agent] Docs: docs/07 (topology, env table), docs/09, docs/11, `CLAUDE.md` (deploy = push; `cf:deploy` is a manual escape hatch). Open PR 1b (~55 lines).
  - Done: docs/07 "Desa environment"/"Prod connected" (topology, Build variables, promotion `git push origin desa:prod`, `cf:deploy` = manual escape hatch), docs/09 and docs/11 updated by PRs through #39; `CLAUDE.md` branch line corrected at archive (2026-12-08).
- [x] 1.11 [human] Verify: fast-forward `main:prod` deploys only `zenara-website`; `git push --force origin prod` is rejected.
  - Done 2026-12-07/08: a force-push to `prod` was rejected with GH006; every promotion `git push origin desa:prod` was a fast-forward (e.g. cc8dc88 -> 50d393a) and deployed via the prod Worker's Workers Builds (desa Worker builds only branch `desa`, non-production builds Off).

## Unit 2a: migrate.mjs refactor (PR 2a, requires 1.2 merged)

- [x] 2.1 [agent] RED: `scripts/migrations.test.ts` using fake `{ query: vi.fn() }`: `resolveTarget` (URL resolved; missing URL, unknown env, ref mismatch all throw), `refFromDbUrl` (pooler `postgres.<ref>`, direct `db.<ref>.supabase.co`, garbage → null), `selectMigrationFiles` (sorted `.sql` only), `planMigrations` (idempotent: applied set yields nothing), `applyMigrations` (begin/insert/commit order; rollback and rethrow on failure).
- [x] 2.2 [agent] GREEN: `scripts/lib/migrations.mjs` with the five pure exports, JSDoc, no side effects on import.
- [x] 2.3 [agent] Refactor `scripts/migrate.mjs` into a thin CLI (`pg.Client`, `fs`, `process.exit`); require `MIGRATE_ENV`; same `_migrations` ledger. Create `_migrations` with RLS enabled from the start (follow-up from `0005_lock_migrations_table.sql`, PR #25).
- [x] 2.4 [agent] Verify: `npm test`, `npm run typecheck`; manual `MIGRATE_ENV=desa npm run db:migrate` is a no-op or applies cleanly (needs H2.2). Open PR 2a (~200 lines).
- [x] H2.1 [human] Supabase prod and desa: Project Settings → Integrations → GitHub → disconnect (or disable "Deploy to production"). Leave `supabase_migrations` alone. BLOCKS 3.6 first workflow run (2b).
- [x] H2.2 [human] Supabase each project: Connect → Session pooler (port 5432, user `postgres.<ref>`); copy the string. BLOCKS 2.4 manual check and 2b.

## Unit 2b: Migration workflow + docs (PR 2b)

- [x] H2.3 [human] GitHub: Settings → Environments → New `desa` (deployment branch `desa`, no reviewer); secret `SUPABASE_DB_URL`. New `prod` (deployment branch `prod`, required reviewer Diego); secret `SUPABASE_DB_URL`. BLOCKS 2.7.
- [x] H2.4 [human] Local: `brew install age && age-keygen -o ~/.age/zenara-backup.txt`; store the private key in a password manager; GitHub `prod` Environment → Variables → `BACKUP_AGE_RECIPIENT` = the public key (`age1...`). BLOCKS 2.7.
- [x] 2.5 [agent] Create `.github/workflows/migrate.yml` per design section 4: push to `[desa, prod]` with paths, `workflow_dispatch`, `environment: ${{ github.ref_name }}`, `concurrency: migrate-${{ github.ref_name }}` (no cancel), `permissions: contents: read`, checkout `fetch-depth: 0`, Node 24, `npm ci`. All `${{ }}` values pass via `env:`.
- [x] 2.6 [agent] Prod-only steps: `git merge-base --is-ancestor "$GITHUB_SHA" origin/desa`; PGDG `postgresql-client-17` `pg_dump` piped to `age -r "$BACKUP_AGE_RECIPIENT"`; fail if the recipient is empty; upload with `retention-days: 7`; then `node scripts/migrate.mjs` with `MIGRATE_ENV`.
- [x] 2.7 [agent] Docs: docs/07, 09, 10 (`_migrations` is the only ledger; `supabase_migrations` inert), 11; `package.json` `db:migrate` doc note (`MIGRATE_ENV=desa npm run db:migrate`). Open PR 2b (~95 lines).
- [x] 2.8 [human] Verify: push a no-op migration touch to `desa`, the job runs automatically and connects over the pooler (IPv4); `_migrations` matches. Push to `prod`: job waits for approval; ancestor check fails if the SHA is not on `desa`; encrypted artifact decrypts with `age -d -i`.

## Unit 3: Keepalive matrix + env guard (PR 3)

- [x] H3.1 [human] GitHub: Settings → Secrets and variables → Actions → repository secrets `SITE_URL_DESA`, `SITE_URL_PROD`, `KEEPALIVE_SECRET_DESA`, `KEEPALIVE_SECRET_PROD` (rename the old values to `_PROD`). BLOCKS merging 3.5.
- [x] H3.2 [human] Cloudflare: each Worker → Settings → Variables and Secrets: `KEEPALIVE_SECRET` matching its GitHub counterpart. BLOCKS 3.7.
- [x] 3.1 [agent] RED: `scripts/env-guard.test.ts` for `assertBuildEnv`: unknown `NEXT_PUBLIC_APP_ENV`; URL ref mismatch; anon-key JWT `ref` mismatch; `WORKERS_CI_BRANCH` ≠ env rejected (push-state threat row); match passes; missing vars fail; `WORKERS_CI` unset still applies checks 1-3; branch var absent is skipped.
- [x] 3.2 [agent] GREEN: `scripts/lib/env-guard.mjs` (base64url JWT decode, no signature check) and `scripts/check-env.mjs` CLI (prints `env-guard: <env> -> <ref> OK`; single-line failure, exit 1).
- [x] 3.3 [agent] `package.json`: `cf:build` = `node scripts/check-env.mjs && opennextjs-cloudflare build`.
- [x] 3.4 [agent] `.github/workflows/keepalive.yml`: `fail-fast: false`, matrix `env: [DESA, PROD]`, `secrets[format('SITE_URL_{0}', matrix.env)]`, same for secret, `curl -fsS`.
- [x] 3.5 [agent] Docs: docs/07 (60-day idle disable, default-branch-only schedule), docs/09, docs/11. Open PR 3 (~165 lines).
- [x] 3.6 [human] Verify: Actions → keepalive → Run workflow: both matrix jobs green; wrong secret on one job fails only that job.
- [x] 3.7 [human] Verify guard live: temporarily set desa `NEXT_PUBLIC_SUPABASE_URL` to the prod value, push `desa`, build fails before upload; restore and redeploy. Record in docs/11.
  - Accepted 2026-12-08 (user decision) with live evidence instead of the URL-swap variant: a Workers Builds preview build on `zenara-website-desa` (2026-12-07) logged `env-guard: FAIL NEXT_PUBLIC_APP_ENV must be one of prod, desa (got nothing)` and uploaded nothing. Ref-mismatch path covered by `scripts/env-guard.test.ts`. Recorded in docs/11.

## Unit 4a: Turnstile server policy (PR 4a, no UI)

- [x] 4.1 [agent] RED: extend `lib/turnstile.test.ts` (6 existing tests unchanged) for `turnstilePolicy` over the design matrix (secret set → `verify`; unset+prod+site key → `reject-misconfigured`; unset+prod+no site key → `allow-unprotected`; unset+other → `allow-unprotected`), `readTurnstileConfig`, `console.warn`/`console.error` spies, and secret set + null token → false. Spec: contact-spam-protection.
- [x] 4.2 [agent] GREEN: add `TurnstileConfig`, `TurnstilePolicy`, `turnstilePolicy`, `readTurnstileConfig`, `verifyTurnstile(token, ip, config = readTurnstileConfig())` to `lib/turnstile.ts`. The route call site and `app/api/contact/route.test.ts` stay unchanged and green.
- [x] 4.3 [agent] Docs: docs/07 and 09 ("do not set `TURNSTILE_SECRET_KEY` until 4b ships"; APP_ENV=prod added to wrangler vars). Caveat: desa `CONTACT_INBOX_EMAIL` is NOT set yet, so confirming it is Diego's inbox remains open (docs/09). Open PR 4a (~110 lines).
- [ ] 4.4 [human] DEFERRED to `env-followups` (not recorded as of 2026-12-08). Original: Verify: contact form still submits on desa and prod with no secret set; Cloudflare dashboard → Turnstile: create one widget per env with hostnames only (no secrets set).

## Unit 4b: Turnstile widget + prod fail-closed (BLOCKED on owner approval)

DEFERRED 2026-12-08 (user decision): whole unit carried to change `env-followups`.

- [ ] 4.5 [DEFERRED to `env-followups`] [BLOCKED] [human] Owner approves the visible widget on the contact form. BLOCKS 4.6-4.9.
- [ ] 4.6 [DEFERRED to `env-followups`] [BLOCKED] [agent] RED: component/route tests: form sends `cf-turnstile-response`; prod missing secret → rejected.
- [ ] 4.7 [DEFERRED to `env-followups`] [BLOCKED] [agent] GREEN: widget in `components/contact/ContactForm.tsx`; token in the POST body.
- [ ] 4.8 [DEFERRED to `env-followups`] [BLOCKED] [human] Set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (build variable) and `TURNSTILE_SECRET_KEY` (secret) per Worker, desa first.
- [ ] 4.9 [DEFERRED to `env-followups`] [BLOCKED] [agent] Docs: docs/07, 08, 09, 11.

## Unit 5: Desa seed (optional, PR 5)

DEFERRED 2026-12-08 (user decision): whole unit and the `desa-seed-data` spec carried to change `env-followups`; spec not merged into `openspec/specs/`.

- [ ] 5.1 [agent] DEFERRED. RED: `scripts/seed.test.ts`: prod URL aborts (even via pooler form); missing URL aborts; desa URL proceeds; synthetic data only (no real client data). Spec: desa-seed-data.
- [ ] 5.2 [agent] DEFERRED. GREEN: `scripts/lib/seed.mjs`, `scripts/seed-desa.mjs`, `package.json` `db:seed:desa`, reusing the registry. Docs: docs/09, 11. Open PR 5 (~140 lines).
- [ ] 5.3 [human] DEFERRED. Run once locally with the desa DB URL; confirm running with the prod URL aborts.

## Closing (final PR carrying the last item, or a docs-only PR)

- [x] 6.1 [agent] docs/08 (backlog checkboxes), docs/README.md "Decisions confirmed" (desa/prod topology, Diego-only prod approver, synthetic desa data, Turnstile split), docs/11 "Accomplished"; confirm no doc claim contradicts `git log`.
  - Done at archive (2026-12-08): docs/08 Unit 1b + change checkbox ticked, docs/README.md "Decisions confirmed" gained the desa/prod topology entry, docs/11 records 3.7 and the archive, docs/09 stale items reconciled.

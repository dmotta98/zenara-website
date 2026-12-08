# Design: Isolated desa/prod environments

Change: `desa-prod-environments` · Phase: design · Date: 2026-12-04 · Inputs: [proposal.md](proposal.md) (approved), [explore.md](explore.md), `openspec/config.yaml`, [docs/07](../../../docs/07-tech-architecture.md), [docs/10](../../../docs/10-data-model.md).

## Technical Approach

One repo, one `wrangler.jsonc` (top-level = prod, `env.desa`), two Workers connected to Workers Builds (branch `prod` / `desa`). Build-time public values come from each Worker's **build variables**, never from `.env.local` or `vars`. A shared, committed environment registry (`scripts/lib/environments.mjs`) is the single source of truth for "which Supabase project ref belongs to which env". The build guard, the migration runner, and the seed script all check against it. Migrations run from GitHub Actions through `migrate.mjs`, auto on `desa` and gated behind Diego's approval on `prod`. No runtime architecture changes: `lib/supabase/*` is not touched, and the only app-code change is `lib/turnstile.ts`.

## Architecture Decisions

| # | Decision | Rejected alternatives | Rationale |
|---|---|---|---|
| D1 | `NEXT_PUBLIC_*` move to Workers Builds build variables and are removed from `vars`. Runtime `vars` hold only `APP_ENV`. | Keep them in `vars` and `.env.local` (today) | Next inlines `NEXT_PUBLIC_*` at build time, so `vars` were always redundant and caused drift. One source per Worker. |
| D2 | Committed registry `{ prod: { supabaseRef, workerName }, desa: {...} }` | Refs only in dashboards; an env-var allow-list | Refs are already public (anon key, URL). A reviewed file makes mix-ups show up in diffs and lets Vitest test them. |
| D3 | Build guard runs before `opennextjs-cloudflare build`, compares `NEXT_PUBLIC_APP_ENV` with the URL ref, the anon-key JWT `ref` claim, and `WORKERS_CI_BRANCH` when it is present | Runtime check only; checking in CI | It fails before anything ships. CI has no build variables. |
| D4 | `migrate.mjs` is split into a CLI plus a pure `scripts/lib/migrations.mjs`, and it requires `MIGRATE_ENV`, which must match the DB URL ref | Rewrite in TS; adopt the Supabase CLI | Keeps the existing filenames and the `_migrations` table. The pure parts can be tested with a mocked `pg`-like client. |
| D5 | Use the Supavisor **session** pooler (port 5432, user `postgres.<ref>`) | Direct `db.<ref>.supabase.co` (likely IPv6-only); transaction pooler (6543) | GitHub runners only have IPv4. Session mode supports `begin/commit` across statements. The pooler username also gives us the ref to guard. |
| D6 | Prod pre-migration `pg_dump` is **encrypted with `age`** to Diego's public key, uploaded as an artifact with 7-day retention, and the job fails if the recipient is missing | Plaintext artifact; manual local dump only | This is a public repo and prod holds `medical_notes` (Ley 18.331). A plaintext artifact would expose health data. A manual-only dump is easy to forget. |
| D7 | Keepalive uses **repo-level** secrets `SITE_URL_{DESA,PROD}` and `KEEPALIVE_SECRET_{DESA,PROD}`, not Environments | GitHub Environments `desa`/`prod` | The `prod` Environment has a required reviewer and a `prod` branch rule, so a scheduled run from `main` would block or be rejected. |
| D8 | Turnstile policy is a pure function. Fail-closed applies only in prod **and** only when the widget is present (`NEXT_PUBLIC_TURNSTILE_SITE_KEY` set). Otherwise it allows the request and warns. | Fail-closed in prod now | The form sends no token (verified), so fail-closed today would reject every contact message. |
| D9 | `supabase_migrations` schema is **left as-is** | Drop it | It is inert once the integration is disabled. Dropping it is a destructive prod DDL with no benefit, and it would come back if the CLI is ever used again. |
| D10 | `SUPABASE_URL`, `CONTACT_INBOX_EMAIL`, and other runtime values stay as per-Worker **secrets** | Move them into `vars` | `SUPABASE_URL` is already a secret (docs/07). A var with the same name would collide. Desa's inbox is Diego's personal email, which must not be committed. |

## 1. `wrangler.jsonc` shape and Unit 1 spike

Target shape after Unit 1. Comments must stay on their own lines (the Vitest consistency test strips `^\s*//` lines before `JSON.parse`), and there are no trailing commas.

```jsonc
{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "zenara-website",
  "main": ".open-next/worker.js",
  "compatibility_date": "2025-01-01",
  "compatibility_flags": ["nodejs_compat"],
  "assets": { "directory": ".open-next/assets", "binding": "ASSETS" },
  "vars": { "APP_ENV": "prod" },
  "env": {
    "desa": {
      "name": "zenara-website-desa",
      "vars": { "APP_ENV": "desa" }
    }
  }
}
```

`main`, `assets`, and compatibility settings are inherited by `env.desa`. `vars` is not inherited, which is intentional. Secrets go per Worker in the dashboard: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `CALCOM_WEBHOOK_SECRET`, `RESEND_API_KEY`, `KEEPALIVE_SECRET`, `CONTACT_INBOX_EMAIL` (desa only: Diego's inbox), and later `TURNSTILE_SECRET_KEY`.

**Sequencing:**
- **1a (spike):** add `env.desa` only and leave the top-level `vars` untouched, so prod is unaffected.
- **1b (after the spike passes and the prod build variables are set):** replace the top-level `vars` with `{ "APP_ENV": "prod" }`.

**Spike procedure:**
1. Create the desa Supabase project and put its ref in the registry.
2. Create Worker `zenara-website-desa` and connect it per the settings in section 2.
3. Push to `desa`.

**Pass** requires all of these:
- (a) The build log shows the upload of `zenara-website-desa`.
- (b) `zenara-website` has no new deployment.
- (c) The desa client JS chunks contain the desa ref and not `dtknnvtljxurtdsqpykj` (check with `curl` plus `rg`).
- (d) `/api/keepalive` on desa returns `ok`, and auth middleware works. This proves `NEXT_PUBLIC_*` is inlined server-side even though `vars` is empty.
- (e) The dashboard Variables page shows `APP_ENV=desa`.

**Fail** means any check fails. Fallback:
- Commit a full `wrangler.desa.jsonc` (name `zenara-website-desa`).
- Change the deploy command to `npx opennextjs-cloudflare deploy --config wrangler.desa.jsonc`. If OpenNext rejects `--config`, use `npx wrangler deploy --config wrangler.desa.jsonc`. That is safe because `open-next.config.ts` uses the defaults and has no incremental cache to populate.
- The registry test then reads both files.

## 2. Workers Builds settings

| Setting | `zenara-website` | `zenara-website-desa` |
|---|---|---|
| Production branch | `prod` | `desa` |
| Build command | `npm run cf:build` | `npm run cf:build -- --env=desa` |
| Deploy command | `npx opennextjs-cloudflare deploy` | `npx opennextjs-cloudflare deploy --env=desa` |
| Non-production branch builds | Off | Off |
| Build variables | `NEXT_PUBLIC_APP_ENV=prod`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_CALCOM_LINK_30/50/80`, `NODE_VERSION=24` | Same keys, desa values |

`cf:build` = `node scripts/check-env.mjs && opennextjs-cloudflare build`. npm appends `--env=desa` to the last command. `cf:deploy` stays as a manual escape hatch for prod.

## 3. Env-mixup guard (Unit 3)

`scripts/check-env.mjs` is a thin CLI over `assertBuildEnv(env, registry)` in `scripts/lib/env-guard.mjs`. On success it prints `env-guard: <env> -> <ref> OK`. On failure it prints a single-line reason and exits 1, which fails the Workers Build before `next build`, so nothing is uploaded. The checks, in order:

1. `NEXT_PUBLIC_APP_ENV` ∈ registry keys.
2. `refFromSupabaseUrl(NEXT_PUBLIC_SUPABASE_URL) === registry[env].supabaseRef`.
3. The anon key's JWT payload `ref` matches the same ref (base64url-decoded, signature not verified).
4. If `WORKERS_CI_BRANCH` is set, it equals `env`.
5. When `WORKERS_CI` is unset (local), checks 1–3 still apply.

## 4. Migration workflow (Unit 2)

`.github/workflows/migrate.yml`:
- **Trigger:** `push` to `[desa, prod]` with paths `supabase/migrations/**`, `scripts/migrate.mjs`, `scripts/lib/**`, plus `workflow_dispatch`.
- **Job settings:** `environment: ${{ github.ref_name }}`, `concurrency: migrate-${{ github.ref_name }}` (no cancel), `permissions: contents: read`.
- **Steps:**
  1. Checkout (`fetch-depth: 0`).
  2. Node 24, `npm ci`.
  3. **prod only:** `git merge-base --is-ancestor "$GITHUB_SHA" origin/desa`. This is the desa-first rule.
  4. **prod only:** install `postgresql-client-17` (PGDG), run `pg_dump`, encrypt with `age -r "$BACKUP_AGE_RECIPIENT"`, upload the encrypted artifact with `retention-days: 7`.
  5. `node scripts/migrate.mjs` with `MIGRATE_ENV=${{ github.ref_name }}`.
- All `${{ }}` values reach shell steps only through `env:` and are never interpolated into `run:`.

| GitHub Environment | Protection | Secrets / vars |
|---|---|---|
| `desa` | Branch rule `desa`, no reviewer | secret `SUPABASE_DB_URL` (session pooler) |
| `prod` | Branch rule `prod`, required reviewer Diego | secret `SUPABASE_DB_URL`; var `BACKUP_AGE_RECIPIENT` |

`scripts/lib/migrations.mjs` exports these pure functions, with JSDoc types and no side effects on import:

```js
resolveTarget({ SUPABASE_DB_URL, MIGRATE_ENV }, registry) // -> { dbUrl, env } | throws (missing URL, unknown env, ref mismatch)
refFromDbUrl(url)                  // postgres.<ref>@…pooler… | db.<ref>.supabase.co -> ref | null
selectMigrationFiles(names)        // *.sql, sorted
planMigrations(files, appliedSet)  // -> pending[]
applyMigrations(client, pending, readSql, log) // begin/insert/commit, rollback + rethrow
```

`scripts/migrate.mjs` keeps the same behavior. It only wires `pg.Client`, `fs`, and `process.exit`. Local use becomes `MIGRATE_ENV=desa npm run db:migrate`.

Tests go in `scripts/migrations.test.ts`. It imports the `.mjs` file, which works because `allowJs` is on and Vitest's include pattern is `**/*.test.ts`. The client is a fake `{ query: vi.fn() }` that records SQL, following the mocked-Supabase pattern in `app/api/contact/route.test.ts`. There is no real Postgres.

## 5. Keepalive matrix (Unit 3)

In `keepalive.yml`:
- `strategy: { fail-fast: false, matrix: { env: [DESA, PROD] } }`.
- The step env is `SITE_URL: ${{ secrets[format('SITE_URL_{0}', matrix.env)] }}` (and the same pattern for `KEEPALIVE_SECRET`).
- Existing `SITE_URL` and `KEEPALIVE_SECRET` are renamed to `_PROD`.
- `curl -fsS` stays.

Scheduled runs only fire from the default branch (`main`). The workflow change only takes effect once merged to `main`, and GitHub disables it after 60 days without repo activity. Both points are documented in docs/07.

## 6. Turnstile Unit 4a

```ts
export type TurnstileConfig = { secretKey?: string; siteKey?: string; appEnv?: string };
export type TurnstilePolicy = "verify" | "allow-unprotected" | "reject-misconfigured";
export function turnstilePolicy(c: TurnstileConfig): TurnstilePolicy;
export function readTurnstileConfig(env?: NodeJS.ProcessEnv): TurnstileConfig; // APP_ENV, NEXT_PUBLIC_TURNSTILE_SITE_KEY, TURNSTILE_SECRET_KEY
export async function verifyTurnstile(token: string | null, remoteIp?: string, config = readTurnstileConfig()): Promise<boolean>;
```

| Secret | appEnv | Site key | Policy |
|---|---|---|---|
| Set | any | any | `verify` (unchanged; logs `console.error` if the site key is missing) |
| Unset | `prod` | Set | `reject-misconfigured` + `console.error` |
| Unset | `prod` | Unset | `allow-unprotected` + `console.warn` |
| Unset | other/unset | any | `allow-unprotected` |

The route call site and all 6 existing tests stay unchanged. Docs state: do not set `TURNSTILE_SECRET_KEY` until 4b ships.

## 7. Supabase GitHub integration

This is a manual step in Unit 2, done before the first workflow run: Supabase dashboard → Project Settings → Integrations → GitHub → disconnect (or disable "Deploy to production"). Leave `supabase_migrations` alone (D9). `_migrations` is the only ledger, and docs/10 records this. The desa project never had the integration connected.

## Data Flow

```
push desa ──→ Workers Builds(desa): check-env ─✗→ build fails
          │                         └─✓→ opennext build/deploy --env=desa
          └─→ Actions migrate(desa) ──→ migrate.mjs (ref guard) ──→ desa DB
push prod ──→ Workers Builds(prod) ... (same, prod)
          └─→ Actions migrate(prod) ─[Diego approves]→ ancestor check → age(pg_dump) → migrate.mjs ──→ prod DB
```

## File Changes (per unit, estimated changed lines)

| Unit | File | Action | ~Lines |
|---|---|---|---|
| 1 | `wrangler.jsonc` | Modify (1a `env.desa`, 1b drop `NEXT_PUBLIC` vars) | 30 |
| 1 | `scripts/lib/environments.mjs` | Create (registry, `refFromSupabaseUrl`) | 25 |
| 1 | `scripts/environments.test.ts` | Create (registry + wrangler `APP_ENV`/name consistency) | 50 |
| 1 | docs/07, 09, 11, `CLAUDE.md` | Modify | 60 |
| 2a | `scripts/lib/migrations.mjs` / `scripts/migrate.mjs` | Create / Modify | 70 / 45 |
| 2a | `scripts/migrations.test.ts` | Create | 85 |
| 2b | `.github/workflows/migrate.yml` | Create | 60 |
| 2b | docs/07, 09, 10, 11, `package.json` | Modify | 35 |
| 3 | `scripts/lib/env-guard.mjs`, `scripts/check-env.mjs` | Create | 50 |
| 3 | `scripts/env-guard.test.ts` | Create | 70 |
| 3 | `.github/workflows/keepalive.yml`, `package.json`, docs | Modify | 45 |
| 4a | `lib/turnstile.ts` / `lib/turnstile.test.ts` | Modify | 35 / 60 |
| 4a | docs/07, 09 | Modify | 15 |
| 5 | `scripts/seed-desa.mjs`, `scripts/lib/seed.mjs`, `scripts/seed.test.ts`, `package.json` | Create/Modify | 140 |
| all | docs/08, docs/README.md (decisions) | Modify | 20 |

Unit 2 is split into 2a and 2b to stay under ~200 lines each.

## Testing Strategy

| Layer | What | Approach |
|---|---|---|
| Unit | registry, ref extraction, `assertBuildEnv`, `resolveTarget`, `planMigrations`, `applyMigrations` rollback, seed refusal, `turnstilePolicy` | Vitest, pure functions, fake client, strict RED-first |
| Integration | `verifyTurnstile` + contact route | Existing `fetch` spy pattern |
| Manual | spike pass checks, one deliberate mismatched build, desa/prod migration run | Documented in docs/11 |

## Threat Matrix

| Boundary | Applicability | Design response | Planned RED tests |
|---|---|---|---|
| Documentation-like paths | N/A: no file classification | — | — |
| Git repository selection | N/A: single checkout, the runner's cwd | — | — |
| Commit state | N/A: no commits are automated | — | — |
| Push state | Applicable: the target env comes from the pushed ref (`github.ref_name`) and `WORKERS_CI_BRANCH` | Env must equal the registry key and match the DB/Supabase ref. A prod SHA must be an ancestor of `origin/desa`. | `resolveTarget` rejects unknown env / ref mismatch; `assertBuildEnv` rejects branch≠env |
| PR commands | N/A: no PR automation | — | — |

## Migration / Rollout

Units run in order 1a → 1b → 2a → 2b → 3 → 4a → (5). Prod stays on manual `cf:deploy` until 1b. Rollback per unit follows the proposal. Schema changes must be expand/contract, because Workers Builds can deploy code before the prod migration is approved.

## Open Questions

- [ ] Does `opennextjs-cloudflare deploy` accept `--config` (only relevant if the spike fails)? Verify during the fallback.
- [ ] Is `WORKERS_CI_BRANCH` exposed to build commands? If it is absent, check 4 is skipped and nothing blocks.

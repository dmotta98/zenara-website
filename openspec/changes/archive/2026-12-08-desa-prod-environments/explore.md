# Exploration: desa/prod isolated environments

Change: `desa-prod-environments` · Phase: explore · Date: 2026-12-04 · Also stored in Engram as `sdd/desa-prod-environments/explore`.

## Current state

- `wrangler.jsonc`: single top-level Worker `zenara-website`; `vars` hardcode the NEXT_PUBLIC values for the one Supabase project and the owner's Cal.com links.
- Deploy: `cf:deploy` = `opennextjs-cloudflare build && deploy`, build reads `.env.local`. Worker is NOT connected to GitHub (manual deploys only). Nothing is environment-aware.
- Migrations: `scripts/migrate.mjs` (`SUPABASE_DB_URL`, `_migrations` table, sorted, per-file transaction) conflicts with the Supabase GitHub integration (`supabase_migrations.schema_migrations`, fails on 0002 on every push to `main`).
- CI: `ci.yml` already runs on `main`/`desa`/`prod`. Keepalive: `keepalive.yml` pings a single `SITE_URL`.

## Config inventory (from code grep)

| Kind | Variables | Read in |
|---|---|---|
| Build-time (inlined by Next) | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_CALCOM_LINK_30/50/80` | `lib/supabase/*`, `app/turnos/page.tsx` |
| Build-time, no consumer in code | `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | docs + `wrangler.jsonc` comment only |
| Runtime secret | `SUPABASE_SERVICE_ROLE_KEY`, `CALCOM_WEBHOOK_SECRET`, `RESEND_API_KEY`, `TURNSTILE_SECRET_KEY`, `KEEPALIVE_SECRET` | `lib/supabase/server.ts`, `lib/calcom-signature.ts`, `app/api/contact/route.ts`, `lib/turnstile.ts`, `app/api/keepalive/route.ts` |
| Runtime plain | `SUPABASE_URL` (duplicate of NEXT_PUBLIC), `CONTACT_INBOX_EMAIL` | `lib/supabase/server.ts`, `app/api/keepalive/route.ts`, `app/api/contact/route.ts` |
| Future | `MP_ACCESS_TOKEN` | Mercado Pago (not built) |
| Migrations/CI only | `SUPABASE_DB_URL` | `scripts/migrate.mjs` |

Non-code, per environment: Cal.com calendar + event links + webhook (`<url>/api/calcom-webhook`, own secret); Supabase Auth Site URL + redirect allow-list (`<url>/auth/callback`; code uses `window.location.origin`); Turnstile widget/hostnames (one widget per env recommended); keepalive URL + secret; Resend (shared account, different `CONTACT_INBOX_EMAIL`).

## 1. Cloudflare approaches

| Approach | Pros | Cons | Effort |
|---|---|---|---|
| (a) Two Workers, each with Workers Builds | Auto-deploy on push ("deploy = push"); build variables per Worker | Worker name must match wrangler `name` → needs override or second config | Med |
| (b) One `wrangler.jsonc` with `env.desa` | Single file; desa deploys as `zenara-website-desa`, prod stays `zenara-website` | `vars`/secrets not inherited (repeat per env); no auto-deploy by itself | Low |
| (c) GitHub Actions + scoped API token | Full control, environment approvals | Extra token; replaces free native Workers Builds | Med |

**Recommendation: (a) + (b).** Top-level config = prod; `env.desa` with `name: zenara-website-desa`. Prod Worker: Workers Builds on branch `prod`. Desa Worker: branch `desa`, deploy command `npx opennextjs-cloudflare deploy --env=desa`. NEXT_PUBLIC values as each Worker's Build variables (drop `.env.local` dependency and duplicated `vars` once confirmed); runtime secrets per Worker.

- Cloudflare docs confirm build/deploy commands accept `--env`; OpenNext documents `--env` as pass-through.
- **Unverified — spike on desa first:** that `build --env=desa` yields matching worker name and vars.
- Free plan: 3,000 build min/month, 1 concurrent build, 20 min timeout. Disable non-production-branch builds to save minutes.
- Sources (2026-12-04): developers.cloudflare.com/workers/ci-cd/builds/configuration/ · /workers/ci-cd/builds/limits-and-pricing/ · /workers/wrangler/environments/ · opennext.js.org/cloudflare/cli · opennext.js.org/cloudflare/howtos/env-vars

## 2. Supabase migrations

| Approach | Pros | Cons | Effort |
|---|---|---|---|
| (a) Adopt Supabase GitHub integration | Native, no workflow code | Rename to `<14-digit timestamp>_x.sql`; `supabase migration repair --status applied` for 0002–0004; multi-project-per-repo and free-plan production deploys undocumented | Med |
| (b) Disable integration deploys; run `migrate.mjs` from Actions with GitHub Environment approval per env | Keeps filenames and tested runner; desa-first ordering; manual approval for prod | Pooler connection likely needed; optional pre-migration dump | Low–Med |

**Recommendation: (b).** GitHub Environments `desa`/`prod` (prod with required reviewers, deployment-branch rules — available on Free for public repos). Workflow runs `migrate.mjs` on push to the matching branch. GitHub runners are IPv4-only; Supabase direct connection may be IPv6-only on free → use the pooler URL (unverified). Disable the integration in the Supabase dashboard. Sources: supabase.com/docs/reference/cli/supabase-migration-repair · supabase.com/docs/guides/deployment/managing-environments

## 3. Branch protection and promotion

- `desa`: allow direct push and force-push (`main:desa`, feature-branch testing).
- `prod`: block force-push and deletion, require `checks`, no PR requirement (promotion `git push origin desa:prod` is a fast-forward of a SHA CI already passed).
- Keep `desa` as a pointer to `main` or a feature branch; land changes on `main` via PRs so `main:desa` stays a fast-forward.

## 4. Risks and rollback

- Cloudflare: rollback via dashboard Deployments or `wrangler rollback`; NEXT_PUBLIC inlined per build keeps rolled-back versions self-consistent.
- Migrations are forward-only: manual down-scripts for risky ones; dump prod before applying.
- Desa data: seed script that refuses to run against the prod URL.
- **Turnstile fail-open:** `verifyTurnstile` returns true when its secret is unset — a missing secret on prod silently disables spam protection.
- Keepalive: matrix over both envs; scheduled workflows run only from the default branch and are disabled after 60 days of repo inactivity.
- Auth email: built-in SMTP reaches team members only (accepted).
- Env mix-ups: a desa build with prod values would hit the real DB → distinct variable sets + build-time assertion.
- Review budget: split into ~3 units of ~150 lines (wrangler env + docs; migration workflow + `migrate.mjs`; keepalive matrix).

## 5. Split of work

- **Code (agents, TDD where testable):** `wrangler.jsonc` `env.desa`; `migrate.mjs` URL argument + tests; migration workflow; keepalive matrix; optional `SUPABASE_URL` fallback; seed script; `docs/`.
- **Human (dashboards):** Cloudflare (desa Worker, Git connections, build variables, secrets); Supabase (desa project, disable integration deploys, Auth URLs, pooler URL); Cal.com (test calendar, desa webhook + secret); GitHub (Environments + secrets, branch rules); Turnstile (hostnames/widgets).

## Decisions needed

1. Cloudflare topology — recommended: two Workers with Workers Builds per branch + `env.desa`, spike on desa first.
2. Migration system — recommended: Actions + `migrate.mjs` + Environment approval; disable Supabase integration deploys.
3. Branch rules — recommended: desa open; prod fast-forward-only with required `checks`, no PR requirement, no force-push.

## Ready for proposal

Yes, once the decisions are answered. First task: the desa spike.

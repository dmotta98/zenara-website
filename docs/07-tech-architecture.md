# Tech Architecture

Superseded 2026-08-08: hosting moved from Vercel to **Cloudflare**, and a real database (**Supabase**) enters the stack from the start. Both changes are user-directed: keep cost near-zero ("medianamente gratis") while enabling a client/booking data layer that grows with the roadmap in [08-roadmap.md](08-roadmap.md).

## Stack

- **Framework**: Next.js (App Router), React, TypeScript — unchanged. Reason to keep it despite the Cloudflare move: best-documented framework, largest hiring/maintenance pool, and Cloudflare's official adapter (`@opennextjs/cloudflare`) supports the App Router well, including most Route Handlers and ISR.
- **Hosting/deploy**: **Cloudflare Workers** (via the `@opennextjs/cloudflare` build adapter — the currently Cloudflare-recommended path for Next.js, superseding the older `@cloudflare/next-on-pages`). Free tier: 100k requests/day, which is far more than this site needs.
- **Styling**: Tailwind CSS, theme mapped to the tokens in [01-brand-guide.md](01-brand-guide.md). No default Tailwind blue/indigo left reachable.
- **Database/backend**: **Supabase** (managed Postgres + Auth + Storage). Free tier: 500 MB DB, 1 GB storage, 50k monthly active auth users. **Caveat that matters for a low-traffic MVP**: free-tier Supabase projects pause after 7 days with zero activity and need a manual "restore" — mitigate with a scheduled Cloudflare Cron Trigger that pings the DB weekly (a `SELECT 1`), or accept the once-off manual unpause if traffic is that low. Flagging this now so it isn't a surprise later — see [09-open-questions.md](09-open-questions.md).
- **Content (catalog)**: structured data files (TypeScript) for services/pricing/FAQ — same reasoning as before, this is catalog content that changes rarely and doesn't need a DB round-trip. Client and booking data, which is genuinely dynamic, is what goes into Supabase (see [10-data-model.md](10-data-model.md)).
- **Forms/email** (Contacto): Resend, called via `fetch` from a Route Handler — Resend's API is plain HTTP, so it works fine on the Workers runtime (no Node-only SDK dependency needed).
- **Booking**: Cal.com embed for the actual calendar/availability/reminders (see [05-booking-integration.md](05-booking-integration.md)) — **plus** a Cal.com webhook → Cloudflare Worker (Route Handler) → Supabase, so every confirmed booking upserts a client record and a booking row. This is how "catálogo + booking" in the MVP also gives the owner the client database she asked for, without reinventing calendar logic Cal.com already does well.
- **Payments**: Mercado Pago's **REST API called directly via `fetch`**, not their Node SDK — the SDK assumes a Node runtime; Workers run on `workerd` (V8 isolates), and while `nodejs_compat` can paper over some gaps, a plain REST call is more portable and has zero dependency risk. Same Route Handler pattern as before (see [06-payments.md](06-payments.md)).
- **Coupon image export**: unchanged — client-side canvas/`html-to-image`, no backend involved.
- **Bot/spam protection**: Cloudflare Turnstile (free, and it's a natural fit since we're already on Cloudflare) on the contact form and any public write endpoint, instead of a paid CAPTCHA.
- **Analytics**: Cloudflare Web Analytics (free, no cookies, no config beyond enabling it) — feeds the real "servicios más populares" feature later instead of guessing.

## Why Supabase changes the MVP boundary (and why it doesn't change it more than it should)

Previously the plan had zero backend data because nothing in scope needed persistence. Now the owner explicitly wants a client database. As architect, the call is: **use Supabase for what's genuinely dynamic and owned by this app (clients, bookings synced from Cal.com, later coupon codes) — don't use it to duplicate what a specialized tool already does better** (Cal.com for calendar/availability, Mercado Pago for transaction records). See [10-data-model.md](10-data-model.md) for the actual schema and what's MVP vs. later.

## Environment variables / secrets

**`NEXT_PUBLIC_*` vars are not secrets and don't go through `wrangler secret put`** — Next.js inlines them into the client bundle at *build* time, and `wrangler secret put` only makes a value available at Worker *runtime*, which is too late.

**Where `NEXT_PUBLIC_*` live (2026-12-08, supersedes the 2026-08-13 "set both places" correction):** only in each Worker's Workers Builds **Settings → Build → Variables** (prod and desa), plus `.env.local` for local `npm run dev`. A clean build verified 2026-12-07 that `wrangler.jsonc` `vars` are **not** read at build time, so the `NEXT_PUBLIC_*` copies were removed from `wrangler.jsonc`; its top-level `vars` is now only `APP_ENV` (guarded by `scripts/environments.test.ts`). **Local-deploy impact:** `npm run cf:deploy` (manual escape hatch) only produces a working bundle if `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_CALCOM_LINK_30/50/80` and `NEXT_PUBLIC_APP_ENV` (checked by `scripts/check-env.mjs`) are in the shell or `.env.local` with the target env's values. Everything else (real secrets, and server-only non-public config like `SUPABASE_URL`) is a Worker runtime **Secret**, never committed, and only needed in `.env.local` for local `npm run dev`.

| Variable | Where it's set | Purpose |
|---|---|---|
| `SUPABASE_URL` | `wrangler secret put` | Supabase project URL, server-only, used by the admin/service-role client (`lib/supabase/server.ts`) |
| `SUPABASE_SERVICE_ROLE_KEY` | `wrangler secret put` | Server-side (Worker) writes — never exposed to the client |
| `NEXT_PUBLIC_SUPABASE_URL` | Workers Builds Build variables | Same project URL, public — used by the browser and by session-scoped Server Components/Route Handlers (`lib/supabase/browser.ts`, `lib/supabase/server-session.ts`, `middleware.ts`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Workers Builds Build variables | Client-side reads/writes under Row Level Security — powers the client portal (`/ingresar`, `/portal`), added `feature/client-portal` 2026-08-13. Safe to commit: RLS protects the data, not secrecy of this key. |
| `MP_ACCESS_TOKEN` | `wrangler secret put` | Mercado Pago server-side API access |
| `RESEND_API_KEY` | `wrangler secret put` | Contact form delivery |
| `NEXT_PUBLIC_CALCOM_LINK_30/50/80` | Workers Builds Build variables | Cal.com booking page/embed URLs, one per duration (legacy, used only while no per-location link is set) |
| `NEXT_PUBLIC_CALCOM_LINK_{POCITOS,CARRASCO}_{30,50,80}` | Workers Builds Build variables (optional) | Per-location Cal.com links; any one set switches `/turnos` to the location selector (see [05-booking-integration.md](05-booking-integration.md)) |
| `CALCOM_WEBHOOK_SECRET` | `wrangler secret put` | Verify incoming Cal.com webhook signatures before writing to Supabase |
| `TURNSTILE_SECRET_KEY` | `wrangler secret put` | Spam protection, server-side check |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Workers Builds Build variables (not set yet) | Spam protection, client-side widget |

**Turnstile policy and `APP_ENV` (Unit 4a, 2026-12-07):** `lib/turnstile.ts` decides via a pure `turnstilePolicy({ secretKey, siteKey, appEnv })`: secret set -> `verify`; secret unset + `APP_ENV=prod` + site key set -> `reject-misconfigured` (fail closed, `console.error`); anything else with no secret -> `allow-unprotected` (`console.warn`). `APP_ENV` is a runtime `vars` entry: top-level `wrangler.jsonc` sets `"APP_ENV": "prod"` (the deployed prod Worker had none before this change, so prod would have been classified as "other") and `env.desa` sets `"desa"`. `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is not set anywhere yet, so prod resolves to `allow-unprotected`, the intended pre-4b state. **Do not set `TURNSTILE_SECRET_KEY` until Unit 4b ships the widget and token**, or every contact submission would be rejected.

**Correction (2026-12-07):** the "set via `wrangler secret put`" entries above were documented as done but no Worker had any runtime secret until 2026-12-07 (see [09-open-questions.md](09-open-questions.md) for what is still missing per Worker). Runtime values must be type **Secret** in the dashboard (or `wrangler secret bulk`): plain-text variables added in the dashboard are wiped by the next `wrangler deploy` from Workers Builds, and only `wrangler.jsonc` vars survive.

The table applies to both Workers; neither uses `wrangler.jsonc` `vars` for public values — see below.

## Environments & deploy (decided 2026-12-02 — desa live 2026-12-04, prod connection pending)

- **Branches**: `main` = integration baseline. Two long-lived deploy branches cut from `main`: `desa` (testing — rebrandings, photo/video integrations, new sections) and `prod` (real production).
- **Deploy = push to the branch**: `git push origin main:desa` to test; promote what was tested with `git push origin desa:prod` (preferred over `main:prod`, so prod gets exactly the commits that were tested).
- **Cloudflare**: two Workers with Workers Builds — `zenara-website` (production branch `prod`) and `zenara-website-desa` (production branch `desa`), each with its own vars/secrets. **Correction (2026-12-04): the Worker is NOT connected to GitHub — there is no auto-deploy today.** Production is whatever was last deployed by hand with `npm run cf:deploy` (run from a clean, up-to-date `main` checkout, since the build reads `.env.local`). Last manual deploy: 2026-12-04, `main` @ `a6de0bc` (Next 16.4.6 security upgrade, PR #21), version `ae16c266`; previous one was 2026-08-17. How Wrangler env config interacts with OpenNext is still to be verified when implementing.
- **Supabase**: two projects — the current one (`dtknnvtljxurtdsqpykj`) becomes prod, a new free project becomes desa. Keepalive must cover both. Migrations go to desa first, then prod.
- **Two migration systems (found 2026-12-04, must be resolved):** the Supabase GitHub integration is connected to the repo and, on every push to `main`, tries to apply `supabase/migrations/` to the live project, tracking them in `supabase_migrations.schema_migrations` — separately from `scripts/migrate.mjs` and its `_migrations` table. It recorded `0001` (idempotent, harmless) and then fails on `0002` ("policy already exists"), so it changes nothing today and shows a red "Supabase Preview" check on `main`. Verified the live DB policies and `0004` column grants are intact. Fix when setting up desa/prod: either adopt the integration as the single system (mark `0002`–`0004` applied with `supabase migration repair --status applied`, one Supabase project per deploy branch) or disable its production deploys and keep `migrate.mjs`.
- **Cal.com**: test calendar → desa, owner's real calendar → prod.
- Tracked as P0 in [08-roadmap.md](08-roadmap.md) "Platform & tooling backlog".

## Desa environment (live since 2026-12-04)

Change `desa-prod-environments`, Unit 1a (plan: `openspec/changes/archive/2026-12-08-desa-prod-environments/`).

- **Worker**: `zenara-website-desa` — https://zenara-website-desa.mottadie-go.workers.dev. Defined as `env.desa` in the single `wrangler.jsonc` (spike task 1.6 passed 2026-12-04, so no separate `wrangler.desa.jsonc` is needed).
- **Deploy**: Cloudflare Workers Builds, connected to branch `desa` (created from `main` @ `cd440f4`). Build `npm run cf:build -- --env=desa`, deploy `npx opennextjs-cloudflare deploy --env=desa`, non-production branch builds Off. Deploy = push to `desa`. **Gotcha (2026-12-04):** the "Cloudflare Workers and Pages" GitHub App must have this repo selected (GitHub → Settings → Applications → Installed GitHub Apps → Configure → Repository access). Without it, the Worker still imports and builds once (initial clone) but never receives push events, so later pushes silently deploy nothing. **Gotcha (2026-12-07):** editing a secret in the dashboard (or `wrangler secret put`) creates a new Worker version that is not always deployed — desa kept serving the old key ("Invalid API key") until `npx wrangler versions deploy <id>@100%`; afterwards `wrangler secret put` refuses edits while the latest version is undeployed. After any secret change, check `npx wrangler deployments status --name <worker>` shows the newest version at 100%.
- **Build variables** (`NEXT_PUBLIC_*`, `NEXT_PUBLIC_APP_ENV=desa`, `NODE_VERSION=24`) live in the Worker's **Settings → Build → Variables**, not Variables and Secrets. They must be set *before* the build: the first desa build ran without them and shipped with no Supabase URL (`/portal` returned 500) until a dashboard "Retry build". Runtime secrets (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, etc.) are set per Worker in Settings → Variables and Secrets.
- **Supabase**: separate project `ndymelzwvucjbwdmfwhq` (us-east-1, reached via the session pooler for migrations). It uses Supabase's **new API keys**: the publishable key (`sb_publishable_…`) as `NEXT_PUBLIC_SUPABASE_ANON_KEY` and the secret key (`sb_secret_…`) as `SUPABASE_SERVICE_ROLE_KEY`. Drop-in with supabase-js 2.112 / `@supabase/ssr` 0.12, no code change. Prod still uses the legacy `anon`/`service_role` JWT keys — migration tracked in [08-roadmap.md](08-roadmap.md).
- **Prod connected (2026-12-07)**: `zenara-website` is connected via Workers Builds to branch `prod` (created from `desa` @ `ee741a4`); build `npm run cf:build`, deploy `npx opennextjs-cloudflare deploy` (no `--env`), non-production branch builds Off. Build variables (`NEXT_PUBLIC_*` with the prod Supabase URL and legacy anon key, `NEXT_PUBLIC_APP_ENV=prod`, `NODE_VERSION=24`) set in Settings → Build → Variables. Promotion: `git push origin desa:prod`. `npm run cf:deploy` remains only as a manual escape hatch. **Gotcha:** connect the Worker only after the production branch exists on GitHub — connecting first left the branch unselected and pushes to `prod` triggered nothing; connecting does not trigger an initial build, the next push does.
- **Migrations (Unit 2b)**: `.github/workflows/migrate.yml` runs on push to `desa`/`prod` (paths: `supabase/migrations/**`, `scripts/migrate.mjs`, `scripts/lib/**`, the workflow itself) and `workflow_dispatch`. The job uses the GitHub Environment named after the branch (`desa`: no reviewer; `prod`: required reviewer) for `SUPABASE_DB_URL` (session pooler), then runs `node scripts/migrate.mjs` with `MIGRATE_ENV=<branch>`. **TLS (2026-12-08):** `migrate.mjs` verifies the server certificate chain and hostname against the Supabase root CA committed at `supabase/certs/supabase-root-ca.crt` (public cert, official download linked from Supabase docs: `https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt`, SHA-256 `80:70:25:AD:…:CA:FA`, valid to 2031-04-26; the pooler chains to it, not to a public CA). Previously `rejectUnauthorized: false` (encrypted, no identity check). `SUPABASE_DB_URL` must not carry `ssl*` params (rejected, since pg would override the verified config). The prod `pg_dump` backup step still uses libpq's default `sslmode=prefer` (follow-up). On `prod` it first (1) requires the commit to be an ancestor of `origin/desa` (desa-first rule), (2) requires the `BACKUP_AGE_RECIPIENT` Environment variable, and (3) takes a `pg_dump` (PGDG client 17) piped straight into `age`, uploaded as an artifact with 7-day retention. The repo is public, so artifacts are downloadable by anyone: the dump is never written unencrypted. Restore: `age -d -i ~/.age/zenara-backup.txt prod-backup.sql.age | psql ...`. Runs for the same branch are serialized (`concurrency: migrate-<branch>`, no cancel).
- **Build guard (Unit 3)**: `npm run cf:build` runs `node scripts/check-env.mjs` before `opennextjs-cloudflare build` (the desa build's `-- --env=desa` is still forwarded to opennext). The guard reads `NEXT_PUBLIC_APP_ENV` from the environment, not the CLI arg, and fails the build unless the Supabase URL ref and anon key match the env's registry entry; `WORKERS_CI_BRANCH` must equal the env when Workers Builds provides it (availability unverified, skipped when absent). A new-format `sb_publishable_` anon key carries no ref, so for desa only the URL ref is checked. **Network check (2026-12-08):** after the static checks, `scripts/check-env.mjs` runs `verifyAnonKeyAgainstProject`: `GET ${NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings` with header `apikey` (200 = key belongs to the project, 401 otherwise), 10 s timeout, fail-closed on network errors (message never includes the key). This catches a key from the wrong project, including `sb_publishable_` keys. Offline local builds can skip it with `ENV_GUARD_SKIP_NETWORK=1`; CI and Workers Builds must never set it.
- **Keepalive (Unit 3)**: `.github/workflows/keepalive.yml` pings `/api/keepalive` on both Workers via a `DESA`/`PROD` matrix using repo secrets `SITE_URL_*` and `KEEPALIVE_SECRET_*` (repo-level, not Environments, so the scheduled run from `main` is not blocked by the `prod` reviewer). GitHub **disables scheduled workflows after 60 days without repo activity** (re-enable in the Actions tab or push a commit), and `schedule` only runs from the **default branch** (`main`), so `desa`/`prod` copies of the file never run on their own.
- **Promotion/verification tooling (2026-12-07)**: `node scripts/smoke-env.mjs <desa|prod>` (logic in `scripts/lib/smoke.mjs`, URLs from the registry's `siteUrl`) checks public routes = 200, `/portal` = 307 to `/ingresar`, `/api/keepalive` without secret = 401, and that `/` and `/ingresar` HTML + chunks contain the env's own Supabase ref and not the other's. `node scripts/env-audit.mjs` reports secret/variable names (never values) per Worker, GitHub repo/Environments and local env files against the expected sets. Both are wrapped by the `promote` and `env-audit` project skills (see `CLAUDE.md` "Project tooling").
- **Migration ledger**: `_migrations` (created by `scripts/migrate.mjs`) is the **only** ledger. `supabase_migrations` (Supabase's own) is inert: the Supabase GitHub integration was disconnected on both projects on 2026-12-07 so it cannot apply migrations behind the runner's back.
- **Migration commands (local)**: `npm run db:migrate:desa` (uses `.env.desa.local`) or `MIGRATE_ENV=prod npm run db:migrate` (uses `.env.local`). `MIGRATE_ENV` is required and the DB URL ref must match it. Normal flow is CI: merge to `main`, push to `desa`, then `git push origin desa:prod`.

## Suggested folder structure

```
zenara-website/
  app/
    page.tsx                     → Home
    servicios/page.tsx
    turnos/page.tsx
    coupons/page.tsx
    preguntas-frecuentes/page.tsx
    contacto/page.tsx
    api/
      contact/route.ts           → sends email via Resend
      mp-preference/route.ts     → creates Mercado Pago preference
      mp-webhook/route.ts        → confirms payment status
      calcom-webhook/route.ts    → receives booking confirmations, upserts client+booking in Supabase
  components/
    ui/                          → buttons, cards, accordion, etc. (brand-themed)
    coupon/                      → generator form + canvas preview
    services/                    → price table, service card
  lib/
    data/
      services.ts                → the Service/SessionTier data from 02-services-pricing.md
      faq.ts
      bank-info.ts
    supabase/
      client.ts                  → server-side Supabase client (service role, Worker-only)
    mercadopago.ts
  docs/                           ← this documentation set
  assets/                          ← source brand assets (logo, coupon template, PDF, policies)
```

## Photo pipeline

- Config: `photos.config.mjs` (slots, aspect, `focal`, `src` under the gitignored `photos-src/`). Run `npm run photos` locally; it re-encodes only changed slots (AVIF + WebP, widths capped by `maxWidth`, EXIF/GPS/ICC stripped, orientation applied) into `public/photos/` and updates the committed `lib/photos/manifest.generated.json`.
- Rendering: server component `components/ui/Photo.tsx` looks the slot up in the manifest (`lib/photos/manifest.ts`) and renders `<picture>` (`lib/photos/picture.ts`); no entry means the unchanged gradient `ImagePlaceholder`. Hero is `eager` + `fetchpriority=high`, everything else lazy. `alt` is required (`""` for decorative).
- Header badge: `components/ui/Logo.tsx` (server) loads the `logo` slot's 80/160 px variants and is passed to the client `HeaderNav` as a prop, so the manifest is never bundled into client JS.
- Caching: `public/_headers` sets `/photos/*` to `public, max-age=31536000, immutable` (file names carry a content hash). **Verified on desa 2026-12-09** (`curl -I` on `/photos/*` returns `cache-control: public, max-age=31536000, immutable`, task H3.2 passes).
- Source files: `photos.config.mjs` currently points at `photos-src/*.jpeg`, which exist only on Diego's main machine (gitignored). Rerunning `npm run photos` on another machine needs those files copied first. Watch for double rotation on the first real HEIC converted with `sips` (orientation may be applied twice).

## Domain and auth email (2026-12-09)

- Domain `zenara-centro.com` on Cloudflare Registrar, DNS on Cloudflare. Not yet attached to the Workers (pending: `zenara-centro.com` → prod `zenara-website`, `desa.zenara-centro.com` → `zenara-website-desa`).
- Resend: domain verified (region `sa-east-1`); DNS records DKIM TXT `resend._domainkey`, CNAMEs `send` and `rsend` (DNS only, not proxied), DMARC TXT `_dmarc`.
- Supabase Auth custom SMTP on **both** projects: `smtp.resend.com:465`, user `resend`, sender `Zenara <acceso@zenara-centro.com>`, separate Resend API keys `supabase-desa` / `supabase-prod` (Sending access only). Limits: Supabase custom-SMTP rate limit ~30 emails/h; Resend free tier 100/day, 3000/month.
- Branded templates: `supabase/templates/{magic-link,confirm-signup}.html` are the source of truth but are **not** deployed automatically; paste them into each project's Auth → Email Templates on every change (see `supabase/templates/README.md`).

## Not decided yet

Exact fonts, Cloudflare/Supabase account ownership — see [09-open-questions.md](09-open-questions.md).

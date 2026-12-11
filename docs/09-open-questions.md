# Open Questions — needed before/during implementation

These don't block writing more documentation, but they block building the real thing accurately. Updated 2026-12-09: domain bought, Resend SMTP live for Supabase Auth, real contact info, temporary photos.

## Content (needed for real copy, currently placeholder-able)

- [x] Business phone / WhatsApp number — resolved 2026-12-09: +598 93 328 612 (`lib/data/contact-info.ts`)
- [x] Domain — `zenara-centro.com` bought on Cloudflare Registrar 2026-12-09 (Resend SMTP done 2026-12-09; Worker custom domain and Email Routing for `hola@` still pending)
- [x] Instagram handle — resolved: `@zenara_ccentro` (`lib/data/contact-info.ts`)
- [x] Physical address — resolved 2026-12-09: two locations, shown as "Pocitos · Carrasco" (no street address)
- [ ] Owner's full name and short bio/intro copy for Home "about" strip
- [x] Owner's original photos — live 2026-12-11 (hero, about, arch, stones full-res; service 30/50 sources are 1536/999px). Future photos must come via AirDrop or WhatsApp **as a document** (not a shared album or WhatsApp photo, which recompress). Videos are phase 2 (ffmpeg + R2).
- [ ] Contact email `hola@zenara-centro.com` is a placeholder until Cloudflare Email Routing forwards it.
- [ ] "Mi perfil" dark-brown intro band (`PageIntro tone="dark"`, `bg-ink`) — proposal awaiting owner approval.

~~Which services are "más elegidos"~~ — resolved: manual `featured` flag for MVP (`lib/data/services.ts`), replaced by real Supabase/analytics data in Phase 3 (see [08-roadmap.md](08-roadmap.md)).

## Payments (blocking for Phase 4, not the MVP)

- [x] Payment model for bookings (owner, 2026-12-11): bank transfer only, **50% deposit (seña)**, rest paid at the session; owner confirms each booking in Cal.com after seeing the transfer. Cancellation policy (owner-confirmed): cancel/reschedule ≥ 24 h before, otherwise the seña isn't refunded; bookings made < 24 h ahead get an explicit "seña no reembolsable" notice. Receipt must be sent right after booking — without it the booking isn't confirmed. Minimum notice 2 h. Built: see [05-booking-integration.md](05-booking-integration.md) "Payment".
- [ ] Bank details (bank, account type, currency, number, holder name) **provided by the owner** — **Diego** must set them as Workers Builds Build variables `NEXT_PUBLIC_PAYMENT_*` on desa and prod (never in the repo or docs). Alias: none provided (optional var).
- [x] Receipt deadline (owner, 2026-12-11): immediately after booking; no receipt → not confirmed (`RECEIPT_REQUIRED_TEXT`). Open: how long she waits before rejecting an unpaid PENDING booking in Cal.com (manual).
- [ ] Set Cal.com "Aviso mínimo" = 2 hours on the 6 event types (owner/Diego).
- [ ] Enable Cal.com "Requiere confirmación" on the 6 event types — only after the payment panel is on prod (order in [05-booking-integration.md](05-booking-integration.md)).
- [x] `/contacto` bank placeholders removed (2026-12-11) — replaced by a short "Pagos" note; details only appear after booking.
- [ ] Mercado Pago business account already exists, or does the owner need to create one?
- [ ] Who holds/manages the `MP_ACCESS_TOKEN` once created — confirm the owner is comfortable generating it in her MP dashboard and sharing only via Cloudflare's secret store (never pasted into chat/committed to git)

## Booking (blocking the MVP going live, code already scaffolded)

- [x] Cal.com confirmed as the provider.
- [x] Cal.com account created and connected — event types for 30/50/80 min wired via `NEXT_PUBLIC_CALCOM_LINK_30/50/80` (Workers Builds Build variables per Worker; removed from `wrangler.jsonc` 2026-12-08). **Currently pointing at a test calendar, not the owner's real one** — creating/switching to the real Cal.com account+calendar is still pending and depends on the site owner, not a code change.
- [x] Booking without login (2026-12-09, owner asked): kept by design — Cal.com needs no account; the webhook links bookings to clients by email.
- [ ] Which calendar the owner wants connected for real availability (Google Calendar assumed) — open until the real Cal.com account exists.
- [x] **Prod on the custom domain (2026-12-11):** `zenara-centro.com` and `www.zenara-centro.com` attached as Custom Domains to Worker `zenara-website` (apex/www had no prior DNS records). `scripts/lib/environments.mjs` siteUrls now `https://zenara-centro.com` (prod) and `https://desa.zenara-centro.com` (desa); smoke passes on both. Email templates load the logo from `https://zenara-centro.com/photos/...` (re-paste both templates in both Supabase projects). Diego to set prod Supabase Auth Site URL `https://zenara-centro.com` + redirects `https://zenara-centro.com/**`, `https://www.zenara-centro.com/**`.
- [ ] **Cal.com webhook (2026-12-11):** it pointed at an OLD Worker on another Cloudflare account (`zenara-website.dieggcasp.workers.dev`, still serving an old build) and neither current Worker had the runtime secret `CALCOM_WEBHOOK_SECRET` (desa only had it as a build var, which the route doesn't read at runtime), so bookings were not reaching the current databases. Fixed for prod: new random secret set with `wrangler secret put CALCOM_WEBHOOK_SECRET --name zenara-website` (value never printed; handed to Diego via clipboard). Cal.com webhook to be pointed at `https://zenara-centro.com/api/calcom-webhook` with triggers BOOKING_CREATED, BOOKING_REJECTED, BOOKING_CANCELLED, BOOKING_RESCHEDULED. Pending: verify with a real booking; desa has no webhook (optional second webhook + its own secret); shut down the old `dieggcasp` Worker; then enable "Requiere confirmación" and 2h minimum notice on the 6 events.
- [ ] **Per-location booking — live on desa 2026-12-11.** Cal.com (account username `zenara`, display name "Zenara Centro", still under Diego's Gmail login): availability schedules "Pocitos" (Tue/Wed/Thu) and "Carrasco" (Sun/Mon/Fri), hours confirmed with owner 2026-12-11: Pocitos Tue/Wed/Thu 09:00–19:00; Carrasco Mon/Fri 14:00–20:00, Sun 09:00–18:00, America/Montevideo, Saturday closed. Event types `zenara/pocitos-30|50|80` (new) and `zenara/carrasco-30|50|80` (the 3 original events renamed; old slugs `30min`, `sesion-de-50-min`, `sesion-de-80-min` no longer exist, so **prod `/turnos` embed is broken until promoted**). Slots verified per weekday via Cal.com public v2 slots API. desa Workers Builds now has `NEXT_PUBLIC_CALCOM_LINK_{POCITOS,CARRASCO}_{30,50,80}` (set via Builds API with a Diego-owned user API token stored at `~/.config/zenara/cf-builds-token`, Workers Builds Configuration: Edit). **Next:** set the same 6 vars on prod at promotion, then remove the legacy `NEXT_PUBLIC_CALCOM_LINK_30/50/80` vars and fallback code (Diego's decision: selector always visible). No Google Calendar connected yet (Zenara's connection failed; Zenara Google account blocks new devices — owner should add a recovery phone + 2-step verification). Account handover: owner deletes her separate Cal.com account (it holds the Zenara email), then Diego sets that email as primary and she takes over via password reset. Storing the location on `bookings` would need a migration — not done.
- [ ] Does "Botas" (presoterapia) need its own event type/duration distinct from the 30-min massage, or is it always bundled?
- [ ] Cal.com webhook (`BOOKING_CREATED`/`CANCELLED`/`RESCHEDULED` → `/api/calcom-webhook`): **correction 2026-12-07** — the earlier claim that `CALCOM_WEBHOOK_SECRET` was set on both sides was wrong; no Worker had any runtime secret. The route fails closed without it, so no booking has been captured. Needs the secret on prod (and desa) plus the webhook configured in Cal.com.

## Infra/accounts — status after this session

- [x] Cloudflare stack decided (Workers via `@opennextjs/cloudflare`) and **deployed — live**.
- [x] Supabase project created by the owner: `dtknnvtljxurtdsqpykj`.
- [x] Supabase database password rotated (was pasted in chat during initial setup).
- [x] `SUPABASE_SERVICE_ROLE_KEY` set as a Cloudflare secret on prod — **only since 2026-12-07** (earlier docs claimed it was set; it was not). This, not the DB password, is what the deployed app uses (see [07-tech-architecture.md](07-tech-architecture.md)).
- [x] **Migration applied** — `supabase/migrations/0001_mvp_schema.sql` is live on the database (Session Pooler connection issue from the original dev machine was resolved).
- [x] GitHub repo created and pushed: `github.com/dmotta98/zenara-website`, stable branch `bendito-mockup`.
- [ ] Attach `zenara-centro.com` (bought 2026-12-09, Cloudflare DNS, NS `bjorn`/`liz`) to the Workers: apex → prod `zenara-website`, `desa.zenara-centro.com` → `zenara-website-desa`. Then update Supabase Auth Site URL + redirect URLs on both projects and the logo URL in `supabase/templates/*.html` (re-paste).
- [ ] Promote desa → prod: prod still runs an older `main` (photos, mobile fixes, contact info not live) — waiting on owner OK.
- [ ] Font choice confirmation (serif for wordmark + sans for body, per [01-brand-guide.md](01-brand-guide.md)) — code currently uses Fraunces/Nunito as a placeholder pairing
- [x] Terracotta `#B5643C` / cream `#F4EDE4` confirmed as final by the owner.
- [x] **`_migrations` locked down** (2026-12-04, PR #25): the table had RLS off and full `anon`/`authenticated` grants, so it was readable over the REST API with the public anon key (confirmed HTTP 200 on prod). `0005_lock_migrations_table.sql` enables RLS and revokes all from `anon`/`authenticated`; applied to desa and prod 2026-12-04, anon GET/DELETE now return 401 on both. Follow-up done (Unit 2a): `migrate.mjs` now creates `_migrations` with RLS enabled from the start.
- [ ] **Supabase legacy API keys deprecation**: prod still uses the legacy `anon`/`service_role` JWT keys, which Supabase is deprecating (sources say late 2026 / early 2027 — confirm the exact removal date). Desa already runs on the new publishable/secret keys with no code change, so the prod switch is a dashboard + secret swap. Tracked as P1 in [08-roadmap.md](08-roadmap.md).
- [x] Keepalive secrets (H3.1/H3.2, 2026-12-07): repo secrets `SITE_URL_PROD`, `SITE_URL_DESA`, `KEEPALIVE_SECRET_PROD`, `KEEPALIVE_SECRET_DESA` exist and both Workers have `KEEPALIVE_SECRET`. Keepalive had **never worked** before 2026-12-07 (every scheduled run failed: repo secrets missing); first successful run 2026-12-07 (prod returned `{"ok":true}`). The old repo secrets `SITE_URL` and `KEEPALIVE_SECRET` are no longer used by the workflow and can be deleted after PR 3 merges.
- [ ] **Missing runtime secrets per Worker (audit 2026-12-07)** — both Workers had *no* runtime secrets until 2026-12-07. Runtime values must be type **Secret**: plain-text vars added in the Cloudflare dashboard are wiped by the next `wrangler deploy` from Workers Builds (only `wrangler.jsonc` vars survive).
  - prod `zenara-website`: has `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (legacy), `KEEPALIVE_SECRET`. **Missing:** `CALCOM_WEBHOOK_SECRET`, `RESEND_API_KEY`, `CONTACT_INBOX_EMAIL` (integrations never configured), `TURNSTILE_SECRET_KEY` (intentionally unset until 4b ships; **do not set it before then**, the form sends no token yet and every submission would be rejected). `APP_ENV=prod` is now a `wrangler.jsonc` var (Unit 4a); it takes effect on the next prod deploy.
  - desa `zenara-website-desa`: has `KEEPALIVE_SECRET`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (`sb_secret_…`, all set 2026-12-07). **Missing:** `CALCOM_WEBHOOK_SECRET`, `RESEND_API_KEY`, `CONTACT_INBOX_EMAIL`. **Open:** desa `CONTACT_INBOX_EMAIL` must be Diego's own inbox, never the owner's; it is not set yet, so this is unconfirmed (spec scenario "Config check" stays manual until it is set).

## Desa/prod environments (change `desa-prod-environments`, updated 2026-12-04)

- [x] Desa Supabase project created: `ndymelzwvucjbwdmfwhq` (us-east-1, session pooler). Migrated manually 2026-12-04 with `node --env-file=.env.desa.local scripts/migrate.mjs` (`.env.desa.local` is local and gitignored, holds the desa session-pooler `SUPABASE_DB_URL`): `0001`–`0005` applied; schema, RLS, policies and `0004` column grants verified identical to prod.
- [x] Desa Worker `zenara-website-desa` live on Workers Builds (branch `desa`). Spike (task 1.6) passed: `env.desa` in one `wrangler.jsonc` is enough — the `wrangler.desa.jsonc` fallback is not needed.
- [x] Migration runner refactor (Unit 2a): `scripts/migrate.mjs` now **requires `MIGRATE_ENV`** (`desa` or `prod`) and aborts unless the `SUPABASE_DB_URL` project ref (pooler user `postgres.<ref>` or host `db.<ref>.supabase.co`) matches that env in `scripts/lib/environments.mjs`, so a desa run can never hit prod. Commands: `npm run db:migrate:desa` (uses `.env.desa.local`) and `MIGRATE_ENV=prod npm run db:migrate` (uses `.env.local`, prod DB URL). Logic is in `scripts/lib/migrations.mjs`, tested in `scripts/migrations.test.ts`. Verified 2026-12-07: desa run is a no-op (`0001`–`0005` applied).
- [x] Supabase GitHub integration disconnected on both projects (2026-12-07, H2.1), so `_migrations` (via `scripts/migrate.mjs`) is the only ledger. GitHub Environments `desa` (branch policy `desa`, no reviewer) and `prod` (branch policy `prod`, required reviewer) created, each with secret `SUPABASE_DB_URL` = session pooler URL (H2.3).
- [x] Migration workflow (Unit 2b): `.github/workflows/migrate.yml` migrates on push to `desa`/`prod`; prod requires the commit to be on `desa` and takes an age-encrypted `pg_dump` first (artifact, 7 days). Local commands: `npm run db:migrate:desa` or `MIGRATE_ENV=prod npm run db:migrate`.
- [x] `scripts/migrate.mjs` TLS verification (2026-12-08): verifies chain + hostname against the committed Supabase root CA (`supabase/certs/supabase-root-ca.crt`). Verified on desa: `nothing to apply`; wrong CA, IP-instead-of-hostname and system-trust-store-only all refused. Follow-up: the prod `pg_dump` backup step in `migrate.yml` still uses libpq's `sslmode=prefer` (set `PGSSLMODE=verify-full` + `PGSSLROOTCERT`).
- [x] `NEXT_PUBLIC_*` removed from `wrangler.jsonc` top-level `vars` (task 1.9, 2026-12-08); they live only in Workers Builds Build variables. A manual `npm run cf:deploy` needs them in the shell/`.env.local` (see docs/07).
- [x] H2.4 (2026-12-07): post-quantum age key generated (private key in Diego's password manager), `BACKUP_AGE_RECIPIENT` set on the `prod` Environment; first prod backup decrypted successfully.
- [x] Prod `pg_dump` backup step runs with `PGSSLMODE=verify-full` + `PGSSLROOTCERT` (2026-12-08). Verified on prod Migrate run 48133491693: backup (~275 KB) and migrations (`nothing to apply`) both connected with full certificate verification.
- [x] Task 2.8 (2026-12-07): desa run (auto) and prod run (approved) both reported `nothing to apply`; the encrypted backup decrypted with `age -d -i` (see docs/11).
- [x] Incident 2026-12-08: prod's Workers Builds build variable `NEXT_PUBLIC_SUPABASE_ANON_KEY` held desa's `sb_publishable_` key while the URL was prod's, so prod login failed with "Invalid API key". The guard missed it (publishable keys carry no ref). Found and fixed the same day (prod set to its legacy JWT anon key, rebuilt, login works). The guard now also verifies the key against the project over the network (see docs/07).
- [ ] `WORKERS_CI_BRANCH` availability in Workers Builds still unverified (the 3.7 evidence build failed on `NEXT_PUBLIC_APP_ENV` first, so it did not show it). The env guard skips the branch check when absent. Carried to `openspec/changes/env-followups/`.
- [ ] Cal.com desa webhook (`<desa-url>/api/calcom-webhook` with a desa secret, task H1.5) — not confirmed. Carried to `openspec/changes/env-followups/`.
- [x] `prod` branch protection (H1.8/1.11, 2026-12-07): required status check `checks`, `enforce_admins` true, force-push and deletion blocked, no PR requirement; a force-push was rejected with GH006.
- [x] Prod `zenara-website` connected to branch `prod` via Workers Builds (2026-12-07, see docs/07); `npm run cf:deploy` is only a manual escape hatch.

## Email delivery (blocking real launch — discovered 2026-08-13, testing the client portal)

- [x] Domain registered: `zenara-centro.com` (2026-12-09).
- [x] Domain verified in Resend (2026-12-09, region `sa-east-1`; DKIM, `send`/`rsend` CNAMEs, DMARC — see docs/07).
- [ ] `RESEND_API_KEY` has never actually been set (checked `.env.local` and the code path — confirmed empty). **The Contacto form has never sent a real email**; it only saves to Supabase's `contact_messages` table and silently no-ops the email step, per its intentional graceful-degradation design. `app/api/contact/route.ts`'s `from: "Zenara <web@zenara.uy>"` is placeholder code written assuming a domain that doesn't exist yet — don't take it as evidence anything is configured.
- [ ] Once the domain is verified in Resend: set `RESEND_API_KEY` as a Cloudflare secret (`wrangler secret put RESEND_API_KEY`) and `CONTACT_INBOX_EMAIL`, so Contacto actually emails the owner. (Neither is set on any Worker as of 2026-12-07.)
- [x] Supabase Auth custom SMTP via Resend on desa and prod (2026-12-09): sender `Zenara <acceso@zenara-centro.com>`, API keys `supabase-desa` / `supabase-prod`. Magic-link login now works for any email (Supabase's default "team emails only" limit is gone). Limits: ~30/h (Supabase custom SMTP), 100/day and 3000/month (Resend free).
- [x] Branded magic-link and confirm-signup templates (#50) pasted into both projects; re-paste manually on every change (`supabase/templates/README.md`). #51 (logo alt-text fallback, merged 2026-12-09) included; all four templates re-pasted.
- [ ] Cloudflare Email Routing for `hola@zenara-centro.com`.

## Data/privacy (blocking the MVP's `clients` table, see [10-data-model.md](10-data-model.md))

- [x] Minimal one-line privacy notice added next to the Contacto form and Turnos page (generic "used only to respond/manage your booking, not shared with third parties").
- [ ] Owner approval of the consent text for health notes (`medical_notes`).
- [ ] A real privacy policy page/section is still pending — needed before launch, not just the one-liner (data retention period, deletion request process, legal business name)
- [ ] Confirm the owner is fine with Cal.com booking data flowing into Supabase (standard for this kind of business, but it's her call as data controller)

## Later phases (not blocking now)

- [ ] Does the owner want to self-edit catalog content later (would push toward a lightweight CMS instead of hardcoded data files)?
- [ ] Confirm the MVP "simple" gift card flow (download image, arrange payment separately) is enough for now, vs. wanting real redemption-code tracking sooner (Phase 6, see [04-coupons-giftcards.md](04-coupons-giftcards.md))
- [ ] **Bulk day-off / block a specific date** (raised 2026-08-13, explicitly "think about it, don't build yet"): a way to mark a whole day (e.g. "next Thursday") as unavailable and handle whatever's already booked that day, instead of cancelling bookings one by one. Cal.com already supports blocking a date from taking *new* bookings (date override → mark unavailable); the open part is what should happen to *existing* confirmed bookings on that day — auto-cancel-and-notify vs. surface them for the owner to reschedule manually. Needs a decision before building anything, and probably belongs with Phase 7 (admin dashboard) rather than as a one-off.

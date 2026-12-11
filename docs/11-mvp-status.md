# MVP Status — Accomplished vs. Left Outside

Snapshot originally 2026-08-10; latest sync 2026-12-09 against `main` @ `ee9cbf4` (PR #50). Cross-check against [08-roadmap.md](08-roadmap.md) for the phase each deferred item belongs to.

## Accomplished in this MVP

**Catálogo**
- Services data model (`lib/data/services.ts`) transcribed from `assets/ZENARA_NUEVOS PRECIOS.pdf` — all three durations (30/50/80 min) with every cuponera tier, price/session, and validity.
- Servicios page: full price tables + collapsible policy accordion (vigencia, reprogramación, puntualidad, uso de cuponera, compromiso).
- Home page: hero, "más elegidos" (manual `featured` flag — see Deferred), about strip.
- F&Q page: accordion seeded from `assets/important.png` policies, plus booking/payment basics.

**Booking**
- Turnos page with a Cal.com iframe embed, one link per duration (`NEXT_PUBLIC_CALCOM_LINK_30/50/80`, set as Workers Builds Build variables) — **connected and live**, currently pointing at a test calendar; switching to the owner's real Cal.com calendar is pending on her, not a code change.
- `POST /api/calcom-webhook`: verifies Cal.com's HMAC signature, upserts a `clients` row and a `bookings` row in Supabase on `BOOKING_CREATED`/`CANCELLED`/`RESCHEDULED` — **configured and working end to end** against the test calendar. This is what makes "booking" also deliver the client database, per the architecture decision in [07-tech-architecture.md](07-tech-architecture.md).

**Contact & payments (partial)**
- Contacto page: form UI + `POST /api/contact` — validates input, optionally checks Cloudflare Turnstile, saves to Supabase's `contact_messages`, sends an email via Resend (all three degrade gracefully if their env vars aren't set yet, so the form works in dev with zero config).
- Contacto "Pagos" note (the placeholder bank block was removed 2026-12-11; bank details are shown only after booking, from `NEXT_PUBLIC_PAYMENT_*`, see "Bank-transfer payment step" below).
- Minimal one-line privacy notices next to the Contacto form and on Turnos.

**Infrastructure**
- Next.js 15 (App Router) + TypeScript + Tailwind v4, themed to the confirmed brand palette (`#B5643C` terracotta / `#F4EDE4` cream / etc., see [01-brand-guide.md](01-brand-guide.md)).
- Redesigned (branch `bendito-mockup`, HOM-inspired structural layout) — the selected version, now merged into `main` (PR #1).
- **Deployed and live on Cloudflare Workers** (`@opennextjs/cloudflare`, `wrangler.jsonc`) — custom domain still pending, see [09-open-questions.md](09-open-questions.md).
- Supabase schema written **and applied** (`supabase/migrations/0001_mvp_schema.sql`): `clients`, `bookings`, `contact_messages`, `keepalive_pings`, RLS enabled deny-by-default (service-role only, no browser access).
- Supabase database password rotated after being pasted in chat during initial setup.
- Keep-alive job: `GET /api/keepalive` + `.github/workflows/keepalive.yml` (cron every 3 days, matrix over desa and prod) to stop Supabase's free-tier projects from pausing after 7 days idle. It had never actually worked until 2026-12-07 (repo secrets were missing); first success that day.
- `npm run build` passes clean (types + lint + static generation) as of this snapshot.
- Git repo pushed to GitHub: `github.com/dmotta98/zenara-website`.
- Infra cleanup (2026-12-08): `NEXT_PUBLIC_*` removed from `wrangler.jsonc` (Build variables only), Vitest ignores `.claude/**` (agent worktrees), and `scripts/migrate.mjs` now verifies the DB certificate against the committed Supabase root CA instead of `rejectUnauthorized: false`.
- Desa environment live (2026-12-04): Worker `zenara-website-desa` + Supabase project `ndymelzwvucjbwdmfwhq`, see "In progress — desa/prod environments" below.

**Catálogo (redesign follow-ups)**
- Servicios page now separates single sessions from cuponeras (multi-session packs) instead of one combined table.
- Logo badge color seam and missing favicon fixed.

## Explicitly left outside the MVP

These were scoped out on purpose, not forgotten — see [08-roadmap.md](08-roadmap.md) for when each comes back into play:

| Feature | Phase | Why it's not in the MVP |
|---|---|---|
| Gift card / coupon generator UI (`assets/template-coupon.png`) | 2 | User's own framing: MVP = catálogo + booking only |
| Real "más elegidos" ranking (booking counts / analytics) | 3 | No booking volume yet to rank against; manual flag is enough until there's data |
| Mercado Pago checkout (Checkout Pro) | 4 | Needs the owner's MP account + credentials; adds a second payment code path beyond the already-shipped bank-transfer block |
| Client login / portal ("mis sesiones restantes") | 5 | Needs Supabase Auth + real Row Level Security — deliberately not started before it's needed, per [10-data-model.md](10-data-model.md) |
| Coupon redemption-code tracking (`coupons` table) | 6 | Only worth building if the simple download-and-send flow proves insufficient in practice |
| Admin dashboard (`/admin`) | 7 | Explicitly deferred by the user in this same session ("el tema de rol admin... lo vemos más adelante") |
| Automated WhatsApp reminders, reviews/testimonials | 8 | Real added cost/complexity; only worth it once no-shows or reputation-building are actual problems |

## Still blocking a real production launch (not scope, just unfinished setup)

- **Test calendar in use on Cal.com** — the owner's real Cal.com account/calendar still needs to be created and swapped in; depends on her, not a code change.
- Bank transfer details must be set as `NEXT_PUBLIC_PAYMENT_*` Build variables (desa + prod) before going live.
- Contact info filled (#49, 2026-12-09) except `hola@zenara-centro.com`, a placeholder until Cloudflare Email Routing exists.
- Domain `zenara-centro.com` bought (2026-12-09) but not attached to the Workers yet; after that, Supabase Auth Site URL/redirects and the email-template logo URL must be updated.
- Inner-page imagery (ux-ui brief 2026-12-11: side photos on /servicios and /contacto, dark band on /turnos and /portal, initials avatar; awaiting owner approval), privacy policy, `medical_notes` consent text approval, and the desa → prod promotion (prod runs an older `main`, waiting on owner OK).
- No `eslint.config.js` in the repo — `npm run lint` currently fails outright (ESLint v9 needs the flat config format; `eslint-config-next` is installed but never wired up). Pre-existing gap, not introduced by the test work below.

**Tests — started 2026-08-13.** `vitest` + `vite-tsconfig-paths` added as dev dependencies, `npm test` runs the suite. 25 tests across 4 files, all passing, covering the code paths that matter most before Phase 4 (Mercado Pago) touches real money:
- `lib/calcom-signature.test.ts` — valid/invalid/tampered HMAC signatures, missing header, fails closed with no secret.
- `lib/turnstile.test.ts` — skip-when-unconfigured, missing token, Cloudflare success/failure responses, fails closed on a non-OK response.
- `app/api/calcom-webhook/route.test.ts` — signature gate, skips payloads with no bookable attendee, client+booking upsert payloads, `BOOKING_CREATED`/`CANCELLED`/`RESCHEDULED` → status mapping, 500s on Supabase errors. Supabase is mocked (`vi.mock("@/lib/supabase/server")`); the HMAC signing in these tests is real, not mocked.
- `app/api/contact/route.test.ts` — missing-field validation, Turnstile rejection, happy path (saves + emails), graceful degradation with no `RESEND_API_KEY`, 202 when Resend fails but the message was saved, and resilience when the Supabase write itself throws.

Not yet covered (next when this suite grows): the `keepalive` endpoint, `lib/data/services.ts` price math, and true end-to-end tests against a real (test-mode) Cal.com webhook — planned once Mercado Pago work starts.

Full detail on each of these lives in [09-open-questions.md](09-open-questions.md).

## In progress — client portal (branch `feature/client-portal`, started 2026-08-13)

Not part of the original MVP scope — this is Phase 5 (see [08-roadmap.md](08-roadmap.md)) starting early. Magic-link login/registro (`/ingresar`), logout, `/portal` (profile + bookings), and the RLS-enabling migration (`0002_client_auth.sql`) are built, tested (`npm test`), applied to the live Supabase project, and **deployed and live** at `https://zenara-website.mottadie-go.workers.dev`. v1 (through `e3e717e`) is merged to `main` (PR #2). The 5 newer commits on `feature/client-portal` (SDD setup, profile v2, `0004` fix, post-booking panel) still need, before a PR to `main`: (1) the manual RLS two-account checklist incl. new step 6 ([10-data-model.md](10-data-model.md)); (2) an explicit consent line for `medical_notes` (Ley 18.331) — owner-visible copy, needs owner approval; (3) the PR itself. Cuponera balance ("sesiones restantes") is explicitly out of this branch — needs `session_packages`, a separate follow-up.

**Profile v2 (2026-08-17):** `/portal`'s `ProfileForm` redesigned with a view/edit toggle (was a form that looked identical before and after saving) and three new fields — birth date, sex, and a free-text "ficha para tu sesión" (health/injury notes for the masseuse). Migration `0003_client_profile_fields.sql` — applied to the live DB (confirmed 2026-12-02). No new RLS policy needed, but `0004_restrict_client_update_columns.sql` (applied 2026-12-02) limits client writes to `full_name, phone, birth_date, sex, medical_notes` — before it, a client could change their own `email` via the REST API and claim another person's future bookings; that hole was open in production from `0002` until 2026-12-02. Profile photo upload was deliberately deferred — needs Supabase Storage, scoped as its own follow-up. `medical_notes` is sensitive health data — see the escalated privacy note in [10-data-model.md](10-data-model.md), the real privacy policy still needs to be written before this goes in front of real clients.

**Location selector on `/turnos` (2026-12-11, uncommitted on this branch):** step 1 "¿Dónde te atendés?" (Pocitos Tue/Wed/Thu, Carrasco Mon/Fri/Sun), step 2 duration, then that location's Cal.com embed; `?sede=` preselects. Driven by 6 optional `NEXT_PUBLIC_CALCOM_LINK_{POCITOS,CARRASCO}_{30,50,80}` vars; with none set it falls back to the current single-calendar behavior. Waiting on the owner's 6 Cal.com event types + 2 schedules ([09-open-questions.md](09-open-questions.md)). Details: [05-booking-integration.md](05-booking-integration.md).

**Bank-transfer payment step (2026-12-11, uncommitted on this branch):** the post-booking panel now says "Tu turno está reservado, falta el pago para confirmarlo" and shows the 50% seña (plus total/balance), reference, transfer details from `NEXT_PUBLIC_PAYMENT_*` Build variables (with "Copiar" buttons; WhatsApp fallback if unset), a "seña no reembolsable" notice for sessions < 24 h away, "Enviá el comprobante ahora…" with "Enviar comprobante por WhatsApp" as the primary CTA, and the cancellation policy. `/turnos` has a "¿Necesitás un turno en menos de 2 horas?" WhatsApp line (2 h minimum notice lives in Cal.com); `/contacto`'s placeholder bank block was removed. Webhook: explicit trigger allowlist — `BOOKING_REQUESTED` ignored (no `pending` status in the schema), `BOOKING_CREATED` = confirmed (upsert by uid), `BOOKING_REJECTED` = cancelled, unknown triggers ignored. Tested (`lib/payment.test.ts`, `lib/post-booking.test.ts`, webhook route tests); verified visually at 390/1280 with and without bank data. Pending: bank vars on desa/prod (data provided), webhook triggers, 2 h "Aviso mínimo" on the 6 events, then "Requiere confirmación" in Cal.com — steps in [05-booking-integration.md](05-booking-integration.md).

**Post-booking panel (2026-12-02):** after a successful Cal.com booking, `/turnos` replaces the embed with `components/turnos/PostBookingPanel.tsx`: booking summary plus a pre-filled WhatsApp link to coordinate payment (interim step until Mercado Pago, Phase 4). A "cuponera" checkbox only changes the message text — there is no `session_packages` table to validate against yet. The message/date helpers live in `lib/post-booking.ts` and are covered by unit tests (`lib/post-booking.test.ts`). `CalcomEmbed` now removes its Cal.com listeners on unmount (`cal("off", ...)`) and dedupes the V2/legacy success events by booking uid, so one booking fires the callback once.

## In progress — desa/prod environments (change `desa-prod-environments`, started 2026-12-04)

Unit 1a landed in code: environment registry (`scripts/lib/environments.mjs`: prod ref `dtknnvtljxurtdsqpykj`, desa ref `ndymelzwvucjbwdmfwhq`), `env.desa` in `wrangler.jsonc` (Worker `zenara-website-desa`, `APP_ENV=desa`; top-level `vars` untouched, prod unchanged), and `npm run cf:build`. Plan: `openspec/changes/archive/2026-12-08-desa-prod-environments/`.

**Desa is live (2026-12-04)** at https://zenara-website-desa.mottadie-go.workers.dev — Worker `zenara-website-desa` on Workers Builds, branch `desa` (created from `main` @ `cd440f4`). Details in [07-tech-architecture.md](07-tech-architecture.md) "Desa environment".

**Spike (task 1.6) PASSED (2026-12-04):** (a) the build deploys `zenara-website-desa`; (b) prod `zenara-website` untouched (latest version still `ae16c266`, the manual 2026-12-04 deploy); (c) the desa client bundle contains the desa ref `ndymelzwvucjbwdmfwhq` and not the prod ref; (d) routes OK (`/portal` → 307 to `/ingresar`). So `env.desa` in one `wrangler.jsonc` is sufficient — the `wrangler.desa.jsonc` fallback (task 1.7) is not needed. `WORKERS_CI_BRANCH` availability in Workers Builds is **still unverified**. Gotcha: the first build ran before the Build Variables were set and shipped with no Supabase URL (`/portal` 500); a dashboard "Retry build" fixed it.

**Desa database (2026-12-04):** Supabase project `ndymelzwvucjbwdmfwhq` (us-east-1, session pooler) migrated manually with `node --env-file=.env.desa.local scripts/migrate.mjs` (local, gitignored env file): `0001`–`0005` applied; schema, RLS, policies and `0004` column grants verified identical to prod. Desa uses Supabase's new API keys (`sb_publishable_…` / `sb_secret_…`) as drop-ins for the anon/service-role keys — no code change. Prod still on legacy keys (P1 in [08-roadmap.md](08-roadmap.md)).

**`_migrations` lockdown (2026-12-04, PR #25):** `_migrations` had RLS off and full `anon`/`authenticated` grants, so it was readable with the public anon key over REST (HTTP 200 on prod). `0005_lock_migrations_table.sql` enables RLS and revokes all from `anon`/`authenticated`; applied to desa and prod, anon GET/DELETE now 401 on both.

**Migration workflow (Unit 2b, 2026-12-07):** `.github/workflows/migrate.yml` applies migrations on push to `desa`/`prod` using the matching GitHub Environment's `SUPABASE_DB_URL`. Prod additionally requires the commit to be an ancestor of `origin/desa`, a `BACKUP_AGE_RECIPIENT` variable, and uploads an age-encrypted `pg_dump` (7-day retention) before migrating. Supabase GitHub integration disconnected on both projects; `_migrations` is the only ledger. **Verified live 2026-12-07:** desa run (auto) and prod run (after Diego's approval) both connected over the session pooler and reported `nothing to apply`; the prod backup artifact (~274 KB) decrypted with Diego's key. The backup key is a post-quantum age key (`age1pq1…`, age ≥ 1.4 default), so the workflow installs a pinned, checksum-verified age 1.4.0 instead of Ubuntu's apt package. The private key lives only in Diego's password manager — losing it makes every backup unreadable. Decrypt: `gh run download <run-id>` then `age -d -i ~/.age/zenara-backup.txt prod-backup.sql.age`.

**Build guard + keepalive matrix (Unit 3, 2026-12-07):** `npm run cf:build` now runs `node scripts/check-env.mjs` first (`scripts/lib/env-guard.mjs`, tested in `scripts/env-guard.test.ts`). It fails the build before anything ships unless `NEXT_PUBLIC_APP_ENV` is a registry key, the `NEXT_PUBLIC_SUPABASE_URL` ref matches it, the anon key matches (a legacy JWT must carry the same `ref`; a new `sb_publishable_` key has no ref, so only the URL check applies; other shapes fail) and, when present, `WORKERS_CI_BRANCH` equals the env. `WORKERS_CI_BRANCH` availability is still unverified; the check is skipped when absent. Keepalive now runs a `DESA`/`PROD` matrix (`fail-fast: false`) with the `_DESA`/`_PROD` repo secrets. **Verified live 2026-12-07:** desa and prod builds passed the guard and deployed (prod version `4d269046`); keepalive matrix green for both envs (first ever successful keepalive — every scheduled run before 2026-12-07 had failed for missing repo secrets). Old `SITE_URL`/`KEEPALIVE_SECRET` repo secrets deleted. **3.7 accepted (2026-12-08):** a Workers Builds preview build on `zenara-website-desa` (2026-12-07) logged `env-guard: FAIL NEXT_PUBLIC_APP_ENV must be one of prod, desa (got nothing)` and uploaded nothing — the guard blocks a misconfigured build live.

**Runtime secrets correction (2026-12-07):** earlier docs claimed the Workers had their runtime secrets set. They did not: both Workers had none. On 2026-12-07 prod received `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` and `KEEPALIVE_SECRET`; desa got `KEEPALIVE_SECRET`, then `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` (new `sb_secret_` key) the same day. Until the rest are set (list in [09-open-questions.md](09-open-questions.md)), **magic-link login, the contact form and the Cal.com webhook were non-functional in prod** (Supabase-backed parts now work on both; Cal.com webhook, Resend email and contact inbox are still unconfigured on both).

**Dev tooling (2026-12-07):** project skills `promote` (main -> desa -> prod with bounded Workers Build poll, 100% deployment check, smoke, CI and Migrate checks, explicit confirmation before prod), `docs-pr` and `env-audit`, scripts `scripts/smoke-env.mjs` and `scripts/env-audit.mjs` (Vitest-covered helpers), and a non-blocking `Stop` hook reminding to update `docs/` when code/infra changed. Registry entries now carry `siteUrl`.

**Unit 1b done (2026-12-07/08):** prod Worker connected to branch `prod`; task 1.9 (`NEXT_PUBLIC_*` out of `wrangler.jsonc`) landed 2026-12-08; `prod` branch protection requires `checks`, enforces admins and blocks force-push/deletion (a force-push was rejected with GH006); promotions `git push origin desa:prod` are fast-forwards.

**Incident + guard hardening (2026-12-08):** prod's Workers Builds variable `NEXT_PUBLIC_SUPABASE_ANON_KEY` was desa's `sb_publishable_` key (URL was prod's), so prod login failed with "Invalid API key"; the guard could not catch it because publishable keys have no ref. Fixed manually (prod legacy JWT anon key, rebuilt). `scripts/check-env.mjs` now also calls `verifyAnonKeyAgainstProject` (`GET <url>/auth/v1/settings` with `apikey`; non-200 or network error fails the build). Also: `/ingresar` shows a friendly Spanish message for expired/used/invalid magic links (`lib/auth/login-error.ts`).

**Photo pipeline (2026-12-08, change `photo-pipeline`, PRs 1-3):** planner, sharp runner and `<Photo>`/`Logo` rendering shipped. With no owner photos assigned every slot renders the exact same gradient markup as before; only the header logo changed (now served from generated 80/160 px WebP/PNG variants, a few hundred bytes each). PRs #42 (plan core), #43 (sharp runner, `npm run photos`, logo 80/160), #45 (rendering, `public/_headers`). **H3.2 passed 2026-12-09:** desa returns `cache-control: public, max-age=31536000, immutable` on `/photos/*`. **Temporary photos (#46):** low-res previews from the owner's public Instagram (750–1536px; hero only 960w, soft on large screens; service cards pixelated); `photos.config.mjs` points at gitignored `photos-src/*.jpeg` that exist only on Diego's main machine. **Originals (2026-12-11):** hero = treatment room (2400w), arch = terrace (HEIC), about = beach hands (1600w), service 30 = wooden tools (1536px source), service 50 = face massage (999px source, slightly soft), service 80 = stones (HEIC); HEIC orientation verified correct (no double rotation); outputs carry no EXIF/XMP. This set is the "stable home" baseline (tag `home-stable-2026-12-11`). **Still pending:** videos (phase 2, ffmpeg + R2), and visual checks on desa at mobile/desktop widths (H3.3: hero crop, throttled-load no-shift, unchanged design, header badge look).

**Services/booking visual refresh (2026-12-11, ux-ui brief):** `PageIntro` gained `tone="dark"` (full-bleed `bg-ink` band, rounded bottom, light-brown eyebrow, cream text), used on `/servicios` and `/turnos`. Service cards now use a full-width `secondary` "Reservar turno" button (bottom-aligned, per-service `aria-label`). `Button`/`LinkButton` gained `size="sm"`; cuponera tables show a small secondary "Comprar" button only from `lg` (the 640–1007px range had the 4-column table scrolling sideways; below `lg` the whole row is the tap target with a chevron). Cuponera totals moved terracotta → ink and muted table/turnos text `ink/50`/`ink/60` → `ink/70` for AA contrast. Verified at 390/800/1280px; home untouched. Pending owner approval before prod. `/portal` got the dark band plus an initials avatar (`components/portal/InitialsAvatar.tsx`, `getInitials(full_name, email)`, decorative; no upload, deferred for PII/Storage cost) on branch `feature/client-portal`. Still open: side photos on `/servicios`/`/contacto`, site-wide primary button contrast (cream on terracotta 3.7:1 at text-sm).

**Mobile overflow fix (2026-12-09, PR #47):** `/servicios` scrolled horizontally at 360-390px because `CuponerasGrid` had no base column template, so its implicit `auto` track grew to the `min-w-[420px]` price table (page `scrollWidth` 492). Added `grid-cols-1` (single `minmax(0,1fr)` track); the table now scrolls inside its card as intended, desktop unchanged. Service-card pixelation on phones is source resolution, not `sizes`: `service:masaje-50`, `service:masaje-80` and `about` only have a 480w variant (a ~292px-wide `h-32` card on a DPR3 phone needs ~900px), so it is fixed by higher-res originals (>=1920px wide), not code. ~~**Follow-up:** at <=390px the "Comprar" column is only reachable by swiping the table sideways.~~ Resolved below.

**Mobile cuponera rows (2026-12-09, PR #48):** below `sm` the `PriceTable` "Comprar" column is hidden (`hidden sm:table-cell`) and each row is the tap target: a `sm:hidden` stretched link (`after:absolute after:inset-0` over a `relative` `<tr>`) in the Total cell, showing a subtle `›` chevron, opening the same pre-filled WhatsApp message, with an accessible name like "Comprar cuponera de 4 sesiones de Masaje (50 min) por WhatsApp". The `min-w-[420px]` floor now applies only from `sm` up (`sm:min-w-[420px]`), so at 320-390px the table fits the card with no inner scroll (verified scrollWidth == clientWidth at 320/360/390). Desktop unchanged.

**Domain + auth email (2026-12-09):** `zenara-centro.com` bought on Cloudflare Registrar; Resend domain verified; Supabase Auth custom SMTP (Resend, sender `acceso@zenara-centro.com`) on desa and prod, so magic-link login works for any email. Branded magic-link/confirm-signup templates in `supabase/templates/` (#50), pasted into both projects (manual re-paste on change; #51 logo alt fallback merged). Details in [07-tech-architecture.md](07-tech-architecture.md).

**Change archived (2026-12-08)** as PASS WITH WARNINGS (`openspec/changes/archive/2026-12-08-desa-prod-environments/`, specs now in `openspec/specs/`). Deferred to `openspec/changes/env-followups/`: Unit 4b (Turnstile widget + prod fail-closed, blocked on owner approval), Unit 5 (desa seed), task 4.4, Cal.com desa webhook (H1.5), desa/prod `CONTACT_INBOX_EMAIL` + `RESEND_API_KEY` + `CALCOM_WEBHOOK_SECRET`, `WORKERS_CI_BRANCH` availability, prod switch to new Supabase API keys.

## Documentation policy

**Every advance, change, or decision on this project must be reflected in `docs/` in the same session it happens** — Diego works from multiple computers, so `docs/` (not chat history) is the shared source of truth. See [docs/README.md](README.md#documentation-policy) for the full rule.

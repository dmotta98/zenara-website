# Implementation Roadmap

Updated 2026-08-10: MVP is deployed and live. This orders the work; checkboxes below reflect actual repo state, not intentions. Rewritten around the confirmed MVP: **catálogo + booking**, deployed on Cloudflare with Supabase as the data layer, growing feature-by-feature afterward.

## Phase 0 — Setup (accounts, not code)

- [x] Cloudflare account confirmed, Worker deployed and live.
- [x] Create Supabase project (`dtknnvtljxurtdsqpykj`) — schema migrated.
- [x] Create Cal.com account, set up event types per duration (30/50/80 min) — connected, currently against a **test calendar**; swapping in the owner's real calendar is still pending on her.
- [x] Real contact info (#49, 2026-12-09) and domain `zenara-centro.com` bought (2026-12-09).
- [x] Resend domain verified + Supabase Auth custom SMTP on desa and prod, branded auth email templates (#50) (2026-12-09).
- [ ] Attach `zenara-centro.com` to prod and `desa.zenara-centro.com` to desa, then update Supabase Auth Site URL/redirects and the logo URL in the email templates.
- [ ] Resolve the remaining blocking items in [09-open-questions.md](09-open-questions.md) (bank details, MP account, privacy policy, `medical_notes` consent text) — content gaps can ship as placeholders, but account/credential gaps block Phases 4–5 specifically.

## MVP — Catálogo + Booking

The user's own framing: this pair is "sumamente útil" on its own and is the actual MVP. Everything else is explicitly a next step, not part of this milestone.

1. [x] Scaffold Next.js + TypeScript + Tailwind v4, deployable via `@opennextjs/cloudflare`.
2. [x] Brand theme (colors from [01-brand-guide.md](01-brand-guide.md), fonts) + base layout (header/nav, footer, logo).
3. [x] **Catálogo**: services data model + Servicios page (full price tables + policies) and Home page (hero + featured services, manually flagged for now — see Phase 2) + FAQ, per [02-services-pricing.md](02-services-pricing.md) and [03-sitemap-content.md](03-sitemap-content.md).
4. [x] **Booking**: Cal.com embed on Turnos ([05-booking-integration.md](05-booking-integration.md)) — code done, shows a fallback until `NEXT_PUBLIC_CALCOM_LINK` is set. Cal.com → Worker → Supabase webhook route implemented (`app/api/calcom-webhook/route.ts`), so every confirmed booking creates/updates a `clients` row and a `bookings` row ([10-data-model.md](10-data-model.md)) once the real Cal.com account/webhook exist.
5. [x] Contacto page (form → Resend email + `contact_messages` row in Supabase) and static bank-transfer info block ([06-payments.md](06-payments.md)) — code done; bank fields are placeholders pending real data.
6. [x] Cloudflare Turnstile support on the contact form (degrades gracefully — works without it until `TURNSTILE_SECRET_KEY` is set).
7b. [ ] **Photo pipeline** (change `photo-pipeline`): local `npm run photos` generates AVIF/WebP + manifest, `<Photo>` renders them, gradients stay until the owner's originals arrive — code shipped (PRs #42, #43, #45), cache headers verified on desa (H3.2), owner's originals live (2026-12-11; hero 2400w, about 1600w, arch and services 960w; two lower-res sources for service cards 30/50). Videos are phase 2 (ffmpeg + R2) ([11-mvp-status.md](11-mvp-status.md)).
7. [x] Privacy notice covering what's collected via booking/contact (see [10-data-model.md](10-data-model.md) "Privacy note") — minimal one-liner shipped; full policy page still pending, see [09-open-questions.md](09-open-questions.md).
8. [x] Deploy to Cloudflare — **live**. Custom domain still pending (site currently on the default Cloudflare subdomain).

**MVP explicitly excludes**: gift card generator UI, Mercado Pago checkout, client login/portal, admin dashboard, real "most booked" analytics. All below.

## Phase 2 — Coupons/gift cards (simple flow)

9. Build the coupon generator UI + canvas export matching `assets/template-coupon.png`, per [04-coupons-giftcards.md](04-coupons-giftcards.md) "simple" flow (download image, no redemption tracking yet).

## Phase 3 — Real "servicios más populares"

10. Replace the manual `featured` flag with a real signal: aggregate `bookings.service_name` counts from Supabase (now that Phase MVP is feeding that table), or use Cloudflare Web Analytics pageviews per service page as a proxy if booking volume is still too low to be meaningful. Pick whichever has enough data once the site has real traffic — don't build this on day one with zero data to rank.

## Phase 4 — Payments (Mercado Pago checkout)

**Prerequisite (done 2026-08-13)**: automated tests for the webhook-handling code — `verifyCalcomSignature`, `verifyTurnstile`, and the Cal.com webhook upsert flow are covered (`npm test`, 25 tests, see [11-mvp-status.md](11-mvp-status.md)). Extend this same pattern (mock Supabase/external APIs, keep the crypto/signature logic real) to the Mercado Pago webhook when it's built below — don't ship a second money-moving webhook path without the same coverage.

11. Mercado Pago preference + webhook Route Handlers (REST calls, not the Node SDK — see [07-tech-architecture.md](07-tech-architecture.md)), checkout entry points from Servicios/Coupons, `payments` table mirror in Supabase, per [06-payments.md](06-payments.md) and [10-data-model.md](10-data-model.md). Blocked until the owner has a Mercado Pago account and shares credentials via Cloudflare's secret store (never in chat/git).

## Phase 5 — Client registration / portal

**In progress since 2026-08-13, branch `feature/client-portal`.** Decision made: magic link (not password) — see [10-data-model.md](10-data-model.md) "Auth — client portal" for the reasoning and the RLS manual test checklist.

12. [x] Supabase Auth (magic link) for clients to log in — `/ingresar` (request link) + `app/auth/callback/route.ts` (exchange code, link/create the `clients` row). Login and "registro" are the same action by design.
13. [x] Logout (Header, redirects to home) and `middleware.ts` protecting `/portal` (redirects to `/ingresar` when there's no session).
14. [x] `/portal`: client-facing view of their own data — profile (name/phone editable, email read-only) + próximos/pasados turnos from `bookings`, under RLS (not the service-role key). This is the feature that made real Row Level Security policies mandatory, per [10-data-model.md](10-data-model.md) — `clients_select_own`, `clients_update_own`, `bookings_select_own` (migration `0002_client_auth.sql`).
14b. [x] Profile v2 (2026-08-17): view/edit toggle in `ProfileForm`, plus birth date, sex, and "ficha para tu sesión" (health/injury notes) fields — migration `0003_client_profile_fields.sql`. Form always pre-populates from the client's existing saved row (fetched by `auth_user_id`, same pattern as v1), so a returning client sees real saved data, not an empty form. Profile photo deferred (needs Supabase Storage — separate follow-up). `0003` is applied to the live DB (confirmed 2026-12-02 by `npm run db:migrate`, which also applied `0004_restrict_client_update_columns.sql` — see [10-data-model.md](10-data-model.md)).
14c. [x] Post-booking panel (2026-12-02): after a Cal.com booking (`bookingSuccessfulV2` / legacy `bookingSuccessful`), `/turnos` swaps the embed for `PostBookingPanel` with a pre-filled WhatsApp link to arrange payment; a "cuponera" checkbox only changes the message text (no package validation yet). Message helpers live in `lib/post-booking.ts` with unit tests.
15. [ ] `session_packages` table + simple owner-side form to record a purchased cuponera against a client (manual entry is fine initially; auto-creation from a Mercado Pago webhook is a nice-to-have once Phase 4 exists) — deferred out of this branch on purpose (see chat 2026-08-13: v1 scope is "datos + turnos", cuponera balance is a follow-up once this ships and gets used).
16. [ ] "Sesiones restantes de tu cuponera" surfaced in `/portal` — blocked on #15.
17. [ ] Manual RLS test pass against the real Supabase project (checklist in [10-data-model.md](10-data-model.md), including step 6 for `0004`) before merging `feature/client-portal` to `main`.
18. [x] Migration `0002_client_auth.sql` applied to the live database, `NEXT_PUBLIC_SUPABASE_URL`/`NEXT_PUBLIC_SUPABASE_ANON_KEY` filled into `wrangler.jsonc` `vars`, and deployed (2026-08-13) — live at `https://zenara-website.mottadie-go.workers.dev`. Client-portal v1 (through `e3e717e`) merged to `main` via PR #2; later commits on `feature/client-portal` (profile v2, `0004`, post-booking panel) are pending a PR to `main`.

## Phase 6 — Coupon redemption tracking (advanced)

15. `coupons` table with unique codes, expiry, redeemed status, tied into the checkout flow from Phase 4. Only build if the simple Phase 2 flow turns out to be insufficient in practice (e.g. the owner starts losing track of which gift cards were honored) — this was explicitly called out as a scope trap to avoid building speculatively.

## Phase 7 — Admin dashboard

16. A protected `/admin` area (Supabase Auth + an explicit admin role, not "whoever has the service role key") for the owner to see clients, bookings, redeem coupons, and toggle "featured" services without a code change. Reasonable point to build this: once Phases 2–6 exist and there's enough for the owner to actually manage.

## Phase 8 — Polish & ongoing

17. Responsive/mobile pass (started: `/servicios` overflow fix #47 and tappable cuponera rows #48, 2026-12-09), accessibility pass (verify WCAG AA contrast on the confirmed terracotta `#B5643C` against cream/white text and backgrounds — flag if it fails, since the palette is intentionally narrow), SEO/OpenGraph.
18. Automated reminders beyond what Cal.com already sends (e.g. WhatsApp via a provider like Twilio) — real added cost, only pursue if no-shows are an actual problem.
19. Reviews/testimonials section, if desired.
20. Align the stack on long-term-supported versions (Node.js LTS, Next.js, React, TypeScript, Tailwind, `@opennextjs/cloudflare`, Supabase libs, Vitest) for a clean baseline. Research current LTS/support windows first, then upgrade as its own SDD change with the test suite green before and after. Also fix the docs mismatch: `package.json` pins Next `^16.3.0` while `CLAUDE.md` and [07-tech-architecture.md](07-tech-architecture.md) say Next 15. Timing not decided yet.

## Platform & tooling backlog (added 2026-12-02)

Not product phases — infra and tooling, prioritized. Item 20 (LTS upgrade) stays in Phase 8.

**P0**
- [ ] Create `desa`/`prod` branches + second Worker (`zenara-website-desa`) + second Supabase project, per [07-tech-architecture.md](07-tech-architecture.md) "Environments & deploy".
- [x] PR CI workflow (2026-12-03, `.github/workflows/ci.yml`, merged via PR #4): `npm ci`, `next typegen`, typecheck, `npm test` on PRs/pushes to `main`/`desa`/`prod` (lint excluded until `eslint.config.js` exists). Note: a Supabase GitHub integration is connected to the repo and posts a "Supabase Preview" check that is skipped (branching is not on the free plan).

**P1**
- [x] GitHub hardening (2026-12-03; repo is **public**, so these are free): `main` protected (PR required, `checks` status required, admins included, no force-push/deletion); secret scanning + push protection on (0 alerts in history); Dependabot alerts + security updates on, `.github/dependabot.yml` (weekly grouped minor/patch npm, monthly Actions). Still to do: protect `desa`/`prod` once they exist.
- [ ] Scheduled DB backup (`pg_dump` via GitHub Actions) — Supabase free tier has no backups.
- [ ] Move deploy secrets off laptops.

**P2**
- [ ] Migrate to Supabase CLI migrations, or run `migrate.mjs` from a manual-approval GitHub Action.
- [ ] Rename `middleware.ts` → `proxy.ts` (Next 16).
- [ ] Bump `wrangler` `compatibility_date` (currently `2025-01-01`).
- [ ] Fix lint (`eslint.config.js`, see `CLAUDE.md`).
- [ ] Verify OpenNext bundle size vs. the Workers free-plan limit (sources disagree: 3 MiB compressed vs. 64 MiB).

**Photos/video pipeline**
- [ ] `npm run photos` script with `sharp`: auto-rotate, strip ALL metadata, crop to each section's aspect ratio, output AVIF + WebP at several widths into `public/`. The owner shoots on iPhone (HEIC, 3–8 MB, EXIF including GPS location — privacy risk if published raw). Owner tip: iPhone Settings → Camera → Formats → "Most Compatible" to shoot JPEG.
- [ ] Videos (HEVC `.mov`) → MP4/H.264, hosted outside Workers static assets (25 MiB per-file limit), e.g. R2 — decide when videos arrive.

**Last**
- [ ] Custom domain + Resend SMTP for Supabase Auth — deliberately last (paid, owner's choice); see [09-open-questions.md](09-open-questions.md) "Email delivery".

## Explicitly out of scope indefinitely (unless the business genuinely grows into needing it)

- Custom booking engine replacing Cal.com's calendar/availability logic.
- Multi-therapist/multi-location support.
- CMS for non-technical content editing (data files + occasional developer commit is enough at this scale).
- Multi-language support.

## Platform & tooling — desa/prod environments (added 2026-12-04)

Infra items from change `desa-prod-environments` (plan: `openspec/changes/archive/2026-12-08-desa-prod-environments/`). Fold these into the "Platform & tooling backlog" once `feature/client-portal` (PR #3) lands on `main`.

- [x] Desa environment live (Unit 1a, 2026-12-04): Worker `zenara-website-desa` on Workers Builds (branch `desa`) + Supabase project `ndymelzwvucjbwdmfwhq`, migrations `0001`–`0005` applied — see [07-tech-architecture.md](07-tech-architecture.md) "Desa environment".
- [x] Security fix: `_migrations` locked down (`0005_lock_migrations_table.sql`, PR #25) — RLS on, no `anon`/`authenticated` grants; applied to desa and prod 2026-12-04.
- [x] Unit 1b: prod Worker `zenara-website` connected to Workers Builds on branch `prod` (2026-12-07); `prod` protected (required `checks`, no force-push/deletion). Promotion: `git push origin desa:prod`.
- [x] Change `desa-prod-environments` completed and archived (2026-12-08): Units 1-4a shipped. Deferred to change `env-followups` (`openspec/changes/env-followups/`): Unit 4b Turnstile widget + prod fail-closed (blocked on owner approval), Unit 5 desa seed, desa Cal.com webhook, desa/prod contact + email secrets.
- [x] Unit 2a: `migrate.mjs` now creates `_migrations` with RLS enabled from the start (follow-up to `0005`).

**P1**
- [ ] Migrate prod to the new Supabase API keys (publishable `sb_publishable_…` / secret `sb_secret_…`) before the legacy `anon`/`service_role` keys are removed; desa already validates them (drop-in, no code change). See [09-open-questions.md](09-open-questions.md).

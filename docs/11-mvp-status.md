# MVP Status — Accomplished vs. Left Outside

Snapshot as of 2026-08-10 (repo: `github.com/dmotta98/zenara-website`, branch `bendito-mockup`, commit `b9c5301`), with later dated updates. **As of 2026-12-02 the integration baseline is `main`** — `bendito-mockup` (PR #1) and client-portal v1 through `e3e717e` (PR #2) are merged into it; newer work lives on `feature/client-portal`. Cross-check against [08-roadmap.md](08-roadmap.md) for the phase each deferred item belongs to.

## Accomplished in this MVP

**Catálogo**
- Services data model (`lib/data/services.ts`) transcribed from `assets/ZENARA_NUEVOS PRECIOS.pdf` — all three durations (30/50/80 min) with every cuponera tier, price/session, and validity.
- Servicios page: full price tables + collapsible policy accordion (vigencia, reprogramación, puntualidad, uso de cuponera, compromiso).
- Home page: hero, "más elegidos" (manual `featured` flag — see Deferred), about strip.
- F&Q page: accordion seeded from `assets/important.png` policies, plus booking/payment basics.

**Booking**
- Turnos page with a Cal.com iframe embed, one link per duration (`NEXT_PUBLIC_CALCOM_LINK_30/50/80`, set in `wrangler.jsonc`) — **connected and live**, currently pointing at a test calendar; switching to the owner's real Cal.com calendar is pending on her, not a code change.
- `POST /api/calcom-webhook`: verifies Cal.com's HMAC signature, upserts a `clients` row and a `bookings` row in Supabase on `BOOKING_CREATED`/`CANCELLED`/`RESCHEDULED` — **configured and working end to end** against the test calendar. This is what makes "booking" also deliver the client database, per the architecture decision in [07-tech-architecture.md](07-tech-architecture.md).

**Contact & payments (partial)**
- Contacto page: form UI + `POST /api/contact` — validates input, optionally checks Cloudflare Turnstile, saves to Supabase's `contact_messages`, sends an email via Resend (all three degrade gracefully if their env vars aren't set yet, so the form works in dev with zero config).
- Static bank-transfer info block on Contacto (placeholder values — real bank details still pending).
- Minimal one-line privacy notices next to the Contacto form and on Turnos.

**Infrastructure**
- Next.js 15 (App Router) + TypeScript + Tailwind v4, themed to the confirmed brand palette (`#B5643C` terracotta / `#F4EDE4` cream / etc., see [01-brand-guide.md](01-brand-guide.md)).
- Redesigned (branch `bendito-mockup`, HOM-inspired structural layout) — the selected version, now merged into `main` (PR #1).
- **Deployed and live on Cloudflare Workers** (`@opennextjs/cloudflare`, `wrangler.jsonc`) — custom domain still pending, see [09-open-questions.md](09-open-questions.md).
- Supabase schema written **and applied** (`supabase/migrations/0001_mvp_schema.sql`): `clients`, `bookings`, `contact_messages`, `keepalive_pings`, RLS enabled deny-by-default (service-role only, no browser access).
- Supabase database password rotated after being pasted in chat during initial setup.
- Keep-alive job: `GET /api/keepalive` + `.github/workflows/keepalive.yml` (cron every 3 days) to stop Supabase's free-tier project from pausing after 7 days idle.
- `npm run build` passes clean (types + lint + static generation) as of this snapshot.
- Git repo pushed to GitHub: `github.com/dmotta98/zenara-website`.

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
- Bank transfer fields are placeholders (`lib/data/bank-info.ts`) — must be filled before going live.
- Contact info (phone, WhatsApp, Instagram, address) are placeholders (`lib/data/contact-info.ts`) — must be filled before going live.
- Custom domain not yet registered/pointed at Cloudflare — site is live on the default Cloudflare subdomain. Deliberately last (2026-12-02); until then magic-link emails only reach Supabase team-member addresses, see [09-open-questions.md](09-open-questions.md).
- `desa`/`prod` environments (second Worker + second Supabase project) decided but not set up — see [07-tech-architecture.md](07-tech-architecture.md) and the P0 backlog in [08-roadmap.md](08-roadmap.md).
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

**Post-booking panel (2026-12-02):** after a successful Cal.com booking, `/turnos` replaces the embed with `components/turnos/PostBookingPanel.tsx`: booking summary plus a pre-filled WhatsApp link to coordinate payment (interim step until Mercado Pago, Phase 4). A "cuponera" checkbox only changes the message text — there is no `session_packages` table to validate against yet. The message/date helpers live in `lib/post-booking.ts` and are covered by unit tests (`lib/post-booking.test.ts`). `CalcomEmbed` now removes its Cal.com listeners on unmount (`cal("off", ...)`) and dedupes the V2/legacy success events by booking uid, so one booking fires the callback once.

## Documentation policy

**Every advance, change, or decision on this project must be reflected in `docs/` in the same session it happens** — Diego works from multiple computers, so `docs/` (not chat history) is the shared source of truth. See [docs/README.md](README.md#documentation-policy) for the full rule.

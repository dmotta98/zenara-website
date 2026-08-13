# Implementation Roadmap

Updated 2026-08-10: MVP is deployed and live. This orders the work; checkboxes below reflect actual repo state, not intentions. Rewritten around the confirmed MVP: **catálogo + booking**, deployed on Cloudflare with Supabase as the data layer, growing feature-by-feature afterward.

## Phase 0 — Setup (accounts, not code)

- [x] Cloudflare account confirmed, Worker deployed and live.
- [x] Create Supabase project (`dtknnvtljxurtdsqpykj`) — schema migrated.
- [x] Create Cal.com account, set up event types per duration (30/50/80 min) — connected, currently against a **test calendar**; swapping in the owner's real calendar is still pending on her.
- [ ] Resolve the remaining blocking items in [09-open-questions.md](09-open-questions.md) (bank details, real contact info, custom domain, MP account) — content gaps can ship as placeholders, but account/credential gaps block Phases 4–5 specifically.

## MVP — Catálogo + Booking

The user's own framing: this pair is "sumamente útil" on its own and is the actual MVP. Everything else is explicitly a next step, not part of this milestone.

1. [x] Scaffold Next.js + TypeScript + Tailwind v4, deployable via `@opennextjs/cloudflare`.
2. [x] Brand theme (colors from [01-brand-guide.md](01-brand-guide.md), fonts) + base layout (header/nav, footer, logo).
3. [x] **Catálogo**: services data model + Servicios page (full price tables + policies) and Home page (hero + featured services, manually flagged for now — see Phase 2) + FAQ, per [02-services-pricing.md](02-services-pricing.md) and [03-sitemap-content.md](03-sitemap-content.md).
4. [x] **Booking**: Cal.com embed on Turnos ([05-booking-integration.md](05-booking-integration.md)) — code done, shows a fallback until `NEXT_PUBLIC_CALCOM_LINK` is set. Cal.com → Worker → Supabase webhook route implemented (`app/api/calcom-webhook/route.ts`), so every confirmed booking creates/updates a `clients` row and a `bookings` row ([10-data-model.md](10-data-model.md)) once the real Cal.com account/webhook exist.
5. [x] Contacto page (form → Resend email + `contact_messages` row in Supabase) and static bank-transfer info block ([06-payments.md](06-payments.md)) — code done; bank fields are placeholders pending real data.
6. [x] Cloudflare Turnstile support on the contact form (degrades gracefully — works without it until `TURNSTILE_SECRET_KEY` is set).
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

12. Supabase Auth (magic link) for clients to log in.
13. `session_packages` table + simple owner-side form to record a purchased cuponera against a client (manual entry is fine initially; auto-creation from a Mercado Pago webhook is a nice-to-have once Phase 4 exists).
14. Client-facing view: "tus próximas sesiones" + "sesiones restantes de tu cuponera" — the first feature that requires real Row Level Security policies (flagged in [10-data-model.md](10-data-model.md), must not be skipped once this phase starts).

## Phase 6 — Coupon redemption tracking (advanced)

15. `coupons` table with unique codes, expiry, redeemed status, tied into the checkout flow from Phase 4. Only build if the simple Phase 2 flow turns out to be insufficient in practice (e.g. the owner starts losing track of which gift cards were honored) — this was explicitly called out as a scope trap to avoid building speculatively.

## Phase 7 — Admin dashboard

16. A protected `/admin` area (Supabase Auth + an explicit admin role, not "whoever has the service role key") for the owner to see clients, bookings, redeem coupons, and toggle "featured" services without a code change. Reasonable point to build this: once Phases 2–6 exist and there's enough for the owner to actually manage.

## Phase 8 — Polish & ongoing

17. Responsive/mobile pass, accessibility pass (verify WCAG AA contrast on the confirmed terracotta `#B5643C` against cream/white text and backgrounds — flag if it fails, since the palette is intentionally narrow), SEO/OpenGraph.
18. Automated reminders beyond what Cal.com already sends (e.g. WhatsApp via a provider like Twilio) — real added cost, only pursue if no-shows are an actual problem.
19. Reviews/testimonials section, if desired.

## Explicitly out of scope indefinitely (unless the business genuinely grows into needing it)

- Custom booking engine replacing Cal.com's calendar/availability logic.
- Multi-therapist/multi-location support.
- CMS for non-technical content editing (data files + occasional developer commit is enough at this scale).
- Multi-language support.

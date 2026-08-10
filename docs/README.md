# Zenara — Website Documentation & Plan

Planning-only documentation for the Zenara massage-services website. **No code has been written yet**, per the project brief — this set of docs is the deliverable for this phase.

## Reading order

1. [01-brand-guide.md](01-brand-guide.md) — colors (brand-confirmed `#B5643C` terracotta / `#F4EDE4` cream), typography, tone
2. [02-services-pricing.md](02-services-pricing.md) — full service/price data, transcribed from `assets/ZENARA_NUEVOS PRECIOS.pdf`
3. [03-sitemap-content.md](03-sitemap-content.md) — pages, navigation, per-page content plan
4. [04-coupons-giftcards.md](04-coupons-giftcards.md) — gift card generator spec, matching `assets/template-coupon.png`
5. [05-booking-integration.md](05-booking-integration.md) — Cal.com embed + Supabase client-capture webhook for Turnos
6. [06-payments.md](06-payments.md) — bank transfer info + Mercado Pago Checkout Pro (Phase 4)
7. [07-tech-architecture.md](07-tech-architecture.md) — Cloudflare + Supabase stack, folder structure, env vars
8. [08-roadmap.md](08-roadmap.md) — **MVP definition (catálogo + booking) and phased plan** from there
9. [09-open-questions.md](09-open-questions.md) — decisions/content still needed from the owner
10. [10-data-model.md](10-data-model.md) — Supabase schema, MVP tables vs. later phases
11. [11-mvp-status.md](11-mvp-status.md) — what's actually built vs. explicitly deferred, as of the current scaffold

## Decisions confirmed

- Palette: terracotta `#B5643C`, cream `#F4EDE4`, beige `#F0E4D8`, light brown `#C99B72`, ink `#2B211C`, white — no other accent colors anywhere in the UI.
- Payments: **both** static bank-transfer info and Mercado Pago Checkout Pro (Phase 4, not MVP).
- Booking: third-party embedded calendar (**Cal.com** recommended over Calendly), not a custom booking engine.
- Hosting: **Cloudflare Workers** (via `@opennextjs/cloudflare`), not Vercel.
- Database: **Supabase** (Postgres + Auth + Storage), used for what the app genuinely owns — clients and bookings synced from Cal.com — not to duplicate calendar or transaction data that Cal.com/Mercado Pago already own.
- **MVP scope = catálogo + booking** (which, via a Cal.com→Supabase webhook, also delivers the client database at near-zero extra cost). Coupons, popularity ranking, Mercado Pago checkout, client portal, coupon redemption tracking, and the admin dashboard are explicit later phases — see [08-roadmap.md](08-roadmap.md).

## Cost profile

Every service in the MVP stack has a free tier sized well above this project's expected traffic: Cloudflare Workers (100k req/day), Supabase (500 MB DB / 50k MAU), Cal.com (open-source, generous free tier), Resend (3k emails/month free). The only paid item is a domain name. Flagged risk: Supabase free-tier projects pause after 7 days of inactivity — see [07-tech-architecture.md](07-tech-architecture.md).

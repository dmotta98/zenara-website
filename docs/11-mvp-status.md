# MVP Status — Accomplished vs. Left Outside

Snapshot as of the initial scaffold (repo: `github.com/dmotta98/zenara-website`, commits `c6ba841`, `33ce872`). Cross-check against [08-roadmap.md](08-roadmap.md) for the phase each deferred item belongs to.

## Accomplished in this MVP

**Catálogo**
- Services data model (`lib/data/services.ts`) transcribed from `assets/ZENARA_NUEVOS PRECIOS.pdf` — all three durations (30/50/80 min) with every cuponera tier, price/session, and validity.
- Servicios page: full price tables + collapsible policy accordion (vigencia, reprogramación, puntualidad, uso de cuponera, compromiso).
- Home page: hero, "más elegidos" (manual `featured` flag — see Deferred), about strip.
- F&Q page: accordion seeded from `assets/important.png` policies, plus booking/payment basics.

**Booking**
- Turnos page with a Cal.com iframe embed, env-driven (`NEXT_PUBLIC_CALCOM_LINK`) — shows a WhatsApp fallback until the owner's real Cal.com account/link exists.
- `POST /api/calcom-webhook`: verifies Cal.com's HMAC signature, upserts a `clients` row and a `bookings` row in Supabase on `BOOKING_CREATED`/`CANCELLED`/`RESCHEDULED`. This is what makes "booking" also deliver the client database, per the architecture decision in [07-tech-architecture.md](07-tech-architecture.md).

**Contact & payments (partial)**
- Contacto page: form UI + `POST /api/contact` — validates input, optionally checks Cloudflare Turnstile, saves to Supabase's `contact_messages`, sends an email via Resend (all three degrade gracefully if their env vars aren't set yet, so the form works in dev with zero config).
- Static bank-transfer info block on Contacto (placeholder values — real bank details still pending).
- Minimal one-line privacy notices next to the Contacto form and on Turnos.

**Infrastructure**
- Next.js 15 (App Router) + TypeScript + Tailwind v4, themed to the confirmed brand palette (`#B5643C` terracotta / `#F4EDE4` cream / etc., see [01-brand-guide.md](01-brand-guide.md)).
- Cloudflare deploy target wired (`@opennextjs/cloudflare`, `wrangler.jsonc`).
- Supabase schema written (`supabase/migrations/0001_mvp_schema.sql`): `clients`, `bookings`, `contact_messages`, `keepalive_pings`, RLS enabled deny-by-default (service-role only, no browser access).
- Keep-alive job: `GET /api/keepalive` + `.github/workflows/keepalive.yml` (cron every 3 days) to stop Supabase's free-tier project from pausing after 7 days idle.
- `npm run build` passes clean (types + lint + static generation) as of this snapshot.
- Git repo pushed to GitHub (private).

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

- Supabase migration not yet applied to the live database — deferred by the user to their personal PC (IPv6/pooler issue on the work machine).
- Cal.com account not yet created by the owner (`NEXT_PUBLIC_CALCOM_LINK` unset).
- Bank transfer fields are placeholders (`lib/data/bank-info.ts`).
- Contact info (phone, WhatsApp, Instagram, address) are placeholders (`lib/data/contact-info.ts`).
- Cloudflare deploy hasn't happened yet — code has only been verified with `npm run build` locally.
- Supabase DB password shared in chat during setup still needs rotating.

Full detail on each of these lives in [09-open-questions.md](09-open-questions.md).

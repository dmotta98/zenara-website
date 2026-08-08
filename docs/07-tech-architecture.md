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

## Environment variables / secrets (set in Cloudflare, never committed)

| Variable | Purpose |
|---|---|
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-side (Worker) writes — never exposed to the client |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client-side reads under Row Level Security, only if/when a client-facing feature needs it (e.g. future client portal) |
| `MP_ACCESS_TOKEN` | Mercado Pago server-side API access |
| `RESEND_API_KEY` | Contact form delivery |
| `NEXT_PUBLIC_CALCOM_LINK` | Cal.com booking page/embed URL |
| `CALCOM_WEBHOOK_SECRET` | Verify incoming Cal.com webhook signatures before writing to Supabase |
| `TURNSTILE_SECRET_KEY` / `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Spam protection on public forms |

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

## Not decided yet

Domain name, exact fonts, Cloudflare/Supabase account ownership — see [09-open-questions.md](09-open-questions.md).

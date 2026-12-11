# Booking / Turnos — Third-Party Calendar Embed

Decision (confirmed with the user): embed a third-party scheduler rather than building custom availability logic.

## Provider choice

| | Cal.com | Calendly |
|---|---|---|
| Free tier | Yes, generous, open-source | Yes, limited (1 event type on free) |
| Embed | `@calcom/embed-react` or plain `<iframe>`/inline script | Official inline embed `<script>`/`react-widget` |
| Branding control | More flexible theming (closer to matching terracotta/cream palette) | Limited on free tier (Calendly branding stays) |
| Custom event types (30/50/80 min) | Yes, per-tier event types | Yes, per-tier event types (each = separate "Event Type", may need paid tier for more than 1) |

**Recommendation: Cal.com**, mainly because its free tier allows more event types and better theme/color control, which matters for matching the brand palette. Confirm with the user before final commitment — see [09-open-questions.md](09-open-questions.md).

## Setup requirements (owner-side, outside this codebase)

- Owner creates a Cal.com account and connects her real calendar (Google Calendar likely) so availability reflects reality.
- One event type per service duration (30 / 50 / 80 min), optionally separate ones for "Masaje" vs "Botas" if they need different buffer/location logic.
- Theme colors set to terracotta/cream to match the site as closely as the embed allows.

## Integration in the app

- `/turnos` renders the embed (inline iframe or the framework-specific embed component).
- Cal.com stays the source of truth for **availability** — the app never computes or stores free/busy slots itself.
- Confirmation emails/reminders are handled by Cal.com itself.
- **Client capture (MVP)**: Cal.com fires a webhook (`BOOKING_CREATED`/`BOOKING_CANCELLED`/`BOOKING_RESCHEDULED`/`BOOKING_REJECTED`; see "Payment" below for how pending bookings are handled) to a Cloudflare Worker Route Handler (`app/api/calcom-webhook/route.ts`), which verifies the signature against `CALCOM_WEBHOOK_SECRET` and upserts a row into Supabase's `clients` and `bookings` tables (see [10-data-model.md](10-data-model.md)). This is how the MVP gets a real client database out of "booking" without building any calendar logic — Cal.com does the scheduling, Supabase just keeps the business's own record of who booked what.

## Locations (Pocitos / Carrasco) — added 2026-12-11

Zenara has two locations with disjoint days (source of truth: `lib/data/locations.ts`): **Pocitos** attends Tuesday, Wednesday, Thursday; **Carrasco** attends Monday, Friday, Sunday. Saturday is closed for now. Hours are **not** hardcoded anywhere in the site — each location's availability lives in its own Cal.com schedule.

- **Cal.com setup (owner-side, pending):** 2 availability schedules (one per location, only its days) and 6 event types — Pocitos 30/50/80 and Carrasco 30/50/80 — each using its location's schedule. Event type length must stay 30/50/80 (see "Webhook mapping" below).
- **Env vars (Workers Builds Build variables, per Worker; all optional):** `NEXT_PUBLIC_CALCOM_LINK_POCITOS_30/50/80` and `NEXT_PUBLIC_CALCOM_LINK_CARRASCO_30/50/80`. Full `https://cal.com/...` URL or bare `user/event` path. They're read with literal `process.env.NEXT_PUBLIC_...` in `app/turnos/page.tsx` so Next inlines them at build time — a rebuild is needed after setting them.
- **Flow on `/turnos`:** step 1 "¿Dónde te atendés?" (radio cards: name + days), step 2 the duration pills, then that event's embed. Switching location keeps the chosen duration if the new location offers it, else picks its first one, and remounts the embed. `?sede=pocitos|carrasco` preselects a location (for WhatsApp/Instagram links); invalid/unconfigured values fall back to the first location. The post-booking WhatsApp message includes the location name.
- **Fallback:** if **none** of the 6 vars is set, `/turnos` behaves exactly as before (legacy `NEXT_PUBLIC_CALCOM_LINK_30/50/80`, no location step). As soon as any location var is set, only locations with ≥1 configured duration are shown (a single one still renders, selected, so the client sees where they're booking) and the legacy vars are ignored. Logic: `lib/booking/options.ts` (unit-tested).
- **Webhook mapping:** `app/api/calcom-webhook` stores `duration_minutes` from `payload.eventType.length` and `service_name` from the booking `title` — no slug matching — so per-location event types map correctly as long as their length is 30/50/80. The location itself is **not** stored: `bookings` has no location column, so persisting it would need a migration (e.g. `bookings.location`, derived from the event slug/title). Until then, naming each event type with its location (e.g. "Masaje 50 min — Pocitos") keeps it visible in `service_name`.

## Payment: bank-transfer deposit + Cal.com "Requires confirmation" (2026-12-11)

Zenara only takes bank transfers — no payment gateway. Flow:

1. Client books on `/turnos`. Every event type has Cal.com **"Requires confirmation"** on, so the slot is held but the booking is **PENDING**.
2. The embed's `bookingSuccessfulV2` event swaps the embed for `components/turnos/PostBookingPanel.tsx`: "Tu turno está reservado, falta el pago para confirmarlo", service + location, date/time, reference, the **deposit (seña) = 50% of the single-session price** (total and remaining balance shown, "el resto se abona en la sesión"), transfer details with "Copiar" buttons, a **short-notice notice** when the session starts in < 24 h ("la seña no es reembolsable", `isShortNotice` in `lib/post-booking.ts`), the receipt rule (**send the receipt right away; without it the booking isn't confirmed**), the cancellation policy, and a primary CTA "Enviar comprobante por WhatsApp" (`wa.me` pre-filled with service, location, date/time, deposit, total and reference).
3. The owner checks the transfer and confirms (or rejects) the booking in Cal.com; Cal.com emails the client.

**Code:** `lib/data/payment.ts` (all owner-confirmed 2026-12-11: `DEPOSIT_RATE = 0.5`, `RECEIPT_REQUIRED_TEXT`, `SHORT_NOTICE_HOURS`/`SHORT_NOTICE_TEXT`, `CANCELLATION_POLICY_TEXT`), `lib/payment.ts` (`parsePaymentConfig`/`readPaymentConfig`, `paymentBreakdown`), `lib/post-booking.ts` (`buildBookingReference`, `buildWhatsappUrl`). All unit-tested. Reference = first 8 chars of the Cal.com booking uid, or `YYYYMMDD-HHmm-<duration>` (Montevideo time) if the embed sent no uid.

**Env vars (Workers Builds → Build variables, per Worker, desa and prod; rebuild after setting):** `NEXT_PUBLIC_PAYMENT_BANK_NAME`, `NEXT_PUBLIC_PAYMENT_ACCOUNT_HOLDER`, `NEXT_PUBLIC_PAYMENT_ACCOUNT_NUMBER`, plus optional `NEXT_PUBLIC_PAYMENT_ALIAS`, `NEXT_PUBLIC_PAYMENT_ACCOUNT_TYPE`, `NEXT_PUBLIC_PAYMENT_CURRENCY`. Read with literal `process.env.NEXT_PUBLIC_...` so Next inlines them. The real bank data lives **only** in those variables — never in the repo, tests, fixtures or docs. Bank details are all-or-nothing: bank name + holder + (account number or alias); otherwise the panel shows no bank fields and the CTA becomes "Pedinos los datos para transferir por WhatsApp". Note: they're public by nature (shown to every client after booking).

**Webhook triggers** (`app/api/calcom-webhook/route.ts`, explicit allowlist, HMAC check unchanged):

| Trigger | When (requires-confirmation events) | Handling |
|---|---|---|
| `BOOKING_REQUESTED` | client books, booking PENDING | **ignored** (200, `skipped`) — `bookings.status` can't express pending |
| `BOOKING_CREATED` | owner confirms (also normal bookings) | upsert by `calcom_booking_uid` as `confirmed` — no duplicate. Skipped if the payload status is `PENDING` (defensive) |
| `BOOKING_REJECTED` | owner rejects | upsert as `cancelled` |
| `BOOKING_CANCELLED` | cancelled by either side | upsert as `cancelled` |
| `BOOKING_RESCHEDULED` | rescheduled | upsert as `rescheduled` (unchanged) |
| anything else | `MEETING_*`, payment triggers, … | ignored (before: stored as `confirmed`) |

That `BOOKING_CREATED` fires on confirmation (not at request time) comes from Cal.com's source (`handleConfirmation.ts` sends `BOOKING_CREATED`) and its webhook docs (`BOOKING_REQUESTED` = "a booking requiring confirmation from the host is submitted"). Confidence: high. Consequence: pending bookings aren't in Supabase (and so not in `/portal`) until confirmed. Proposed migration to track them: see [10-data-model.md](10-data-model.md).

**Minimum notice: 2 hours**, configured in Cal.com on each of the 6 event types (Event type → Limits → "Aviso mínimo" / Minimum notice = 2 hours) — not in code. Below the embed, `/turnos` shows "¿Necesitás un turno en menos de 2 horas?" + "Escribinos por WhatsApp →" (replaces the old "Coordinar por WhatsApp" button, so there's a single WhatsApp link).

**`/contacto`** no longer shows bank details (the old `lib/data/bank-info.ts` placeholders are deleted): a transfer only makes sense tied to a booking's amount and reference, so it just says payments are by transfer and the details appear after booking.

**Owner / Diego steps, in this order:**
1. Ship this to **prod** first (the panel already says "falta el pago" even without confirmation on).
2. Set the bank Build variables on `zenara-website-desa` and `zenara-website`, rebuild, check the panel.
3. Cal.com → Settings → Developer → Webhooks: make sure the Zenara webhook subscribes to `BOOKING_CREATED`, `BOOKING_REQUESTED` (harmless, ignored), `BOOKING_REJECTED`, `BOOKING_CANCELLED`, `BOOKING_RESCHEDULED`.
4. Set "Aviso mínimo" = 2 hours on all 6 event types.
5. **Only then** enable "Requiere confirmación" on all 6 event types (`zenara/pocitos-30|50|80`, `zenara/carrasco-30|50|80`).

## Fallback

Always show a WhatsApp/phone link next to the embed for people who prefer messaging directly or if the embed fails to load.

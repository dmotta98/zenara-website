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
- **Client capture (MVP)**: Cal.com fires a webhook (`BOOKING_CREATED`, later `BOOKING_CANCELLED`/`BOOKING_RESCHEDULED`) to a Cloudflare Worker Route Handler (`app/api/calcom-webhook/route.ts`), which verifies the signature against `CALCOM_WEBHOOK_SECRET` and upserts a row into Supabase's `clients` and `bookings` tables (see [10-data-model.md](10-data-model.md)). This is how the MVP gets a real client database out of "booking" without building any calendar logic — Cal.com does the scheduling, Supabase just keeps the business's own record of who booked what.

## Locations (Pocitos / Carrasco) — added 2026-12-11

Zenara has two locations with disjoint days (source of truth: `lib/data/locations.ts`): **Pocitos** attends Tuesday, Wednesday, Thursday; **Carrasco** attends Monday, Friday, Sunday. Saturday is closed for now. Hours are **not** hardcoded anywhere in the site — each location's availability lives in its own Cal.com schedule.

- **Cal.com setup (owner-side, pending):** 2 availability schedules (one per location, only its days) and 6 event types — Pocitos 30/50/80 and Carrasco 30/50/80 — each using its location's schedule. Event type length must stay 30/50/80 (see "Webhook mapping" below).
- **Env vars (Workers Builds Build variables, per Worker; all optional):** `NEXT_PUBLIC_CALCOM_LINK_POCITOS_30/50/80` and `NEXT_PUBLIC_CALCOM_LINK_CARRASCO_30/50/80`. Full `https://cal.com/...` URL or bare `user/event` path. They're read with literal `process.env.NEXT_PUBLIC_...` in `app/turnos/page.tsx` so Next inlines them at build time — a rebuild is needed after setting them.
- **Flow on `/turnos`:** step 1 "¿Dónde te atendés?" (radio cards: name + days), step 2 the duration pills, then that event's embed. Switching location keeps the chosen duration if the new location offers it, else picks its first one, and remounts the embed. `?sede=pocitos|carrasco` preselects a location (for WhatsApp/Instagram links); invalid/unconfigured values fall back to the first location. The post-booking WhatsApp message includes the location name.
- **Fallback:** if **none** of the 6 vars is set, `/turnos` behaves exactly as before (legacy `NEXT_PUBLIC_CALCOM_LINK_30/50/80`, no location step). As soon as any location var is set, only locations with ≥1 configured duration are shown (a single one still renders, selected, so the client sees where they're booking) and the legacy vars are ignored. Logic: `lib/booking/options.ts` (unit-tested).
- **Webhook mapping:** `app/api/calcom-webhook` stores `duration_minutes` from `payload.eventType.length` and `service_name` from the booking `title` — no slug matching — so per-location event types map correctly as long as their length is 30/50/80. The location itself is **not** stored: `bookings` has no location column, so persisting it would need a migration (e.g. `bookings.location`, derived from the event slug/title). Until then, naming each event type with its location (e.g. "Masaje 50 min — Pocitos") keeps it visible in `service_name`.

## Fallback

Always show a WhatsApp/phone link next to the embed for people who prefer messaging directly or if the embed fails to load.

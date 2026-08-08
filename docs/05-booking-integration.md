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

## Fallback

Always show a WhatsApp/phone link next to the embed for people who prefer messaging directly or if the embed fails to load.

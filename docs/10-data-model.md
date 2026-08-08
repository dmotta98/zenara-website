# Supabase Data Model

Scope discipline: only model what's genuinely owned by this app. Calendar availability stays in Cal.com; transaction records stay in Mercado Pago. Supabase holds the *business's own* record of clients and what they've done, so the owner has a durable client database independent of any third-party tool.

## MVP tables

### `clients`
| Column | Type | Notes |
|---|---|---|
| `id` | uuid, PK | |
| `full_name` | text | |
| `email` | text | nullable — Cal.com always gives a name, not always an email depending on config |
| `phone` | text | nullable |
| `created_at` | timestamptz | default `now()` |
| `source` | text | `'booking'` \| `'contact_form'` \| `'coupon'` (later) — where we first captured them |

### `bookings`
| Column | Type | Notes |
|---|---|---|
| `id` | uuid, PK | |
| `client_id` | uuid, FK → `clients.id` | |
| `service_name` | text | free text from the Cal.com event type name at MVP; consider a `service_id` FK once services live in the DB too (not needed for MVP — catalog stays static) |
| `starts_at` | timestamptz | from the Cal.com webhook payload |
| `duration_minutes` | int | |
| `calcom_booking_uid` | text, unique | Cal.com's own booking ID, for idempotency (webhooks can retry/duplicate — upsert on this key) |
| `status` | text | `'confirmed'` \| `'cancelled'` \| `'rescheduled'` — updated by later webhook events |
| `created_at` | timestamptz | default `now()` |

### `contact_messages`
| Column | Type | Notes |
|---|---|---|
| `id` | uuid, PK | |
| `client_id` | uuid, FK → `clients.id`, nullable | link if the email matches an existing client |
| `name` | text | |
| `email` | text | |
| `message` | text | |
| `created_at` | timestamptz | default `now()` |

Storing the contact message here (in addition to emailing it) is a small addition over the original plan and worth it now that the DB exists anyway — it gives the owner a searchable history instead of relying only on her inbox.

## Access pattern (MVP)

- All writes happen server-side (Cloudflare Worker Route Handlers) using the Supabase **service role key** — never exposed to the browser.
- No client-side Supabase queries at MVP. No Row Level Security policies are needed yet *because nothing reads from the browser*. The moment a client-facing feature is added (e.g. a "mi cuponera" portal, phase 3+), RLS policies must be written before any client-side `anon` key access is allowed — flagged so it isn't skipped later.

## Phase 2+ tables (not built in MVP — see [08-roadmap.md](08-roadmap.md))

### `coupons` (gift card redemption tracking)
`id`, `code` (unique, short human-friendly string), `from_name`, `to_name`, `service_description`, `issued_at`, `expires_at`, `redeemed_at` (nullable), `redeemed_booking_id` (FK, nullable). Enables the "advanced" coupon flow from [04-coupons-giftcards.md](04-coupons-giftcards.md) — only build once the MVP simple flow proves insufficient.

### `session_packages` (cuponera balance tracking)
`id`, `client_id`, `service_tier` (e.g. "masaje-50-6sesiones"), `sessions_total`, `sessions_used`, `purchased_at`, `expires_at`. This is what powers a future client portal showing "te quedan 3 sesiones de 6, vencen el 12/10". Requires either manual entry by the owner (simple admin form) or a Mercado Pago webhook that auto-creates the package on purchase.

### `payments` (Mercado Pago transaction log)
`id`, `client_id`, `mp_payment_id`, `amount`, `status`, `created_at`. Mercado Pago remains the source of truth for the money itself; this table is just a local mirror for reporting without hitting the MP API every time the owner wants to see recent payments.

### Auth (client portal, phase 3+)
Supabase Auth (magic link or WhatsApp OTP if available in the client's region) for clients to log in and see their own `bookings` and `session_packages`. This is the point where RLS policies become mandatory (`client_id = auth.uid()`-style row scoping). Also where an **owner/admin role** needs a real definition (a `role` column or a separate `admins` table checked in RLS policies) so the admin dashboard isn't just "whoever has the service role key."

## Privacy note (new responsibility introduced by having a DB)

Storing name/email/phone is personal data. Once `clients` exists, the site needs:
- A short privacy notice (what's collected, why, how long it's kept) linked from the Contacto/booking flow.
- A consent checkbox on the contact form is good practice; Cal.com bookings implicitly consent by booking, but say so somewhere visible.
- A data deletion path (even manual — "escribinos para eliminar tus datos" is enough at this scale; doesn't need to be automated for an MVP with a handful of clients).

This isn't optional scope creep — it's a direct consequence of the Supabase decision and should ship alongside the `clients` table, not be deferred indefinitely.

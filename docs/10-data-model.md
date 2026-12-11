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
| `auth_user_id` | uuid, unique, nullable | FK → `auth.users(id)`, added in `0002_client_auth.sql` |
| `birth_date` | date, nullable | added in `0003_client_profile_fields.sql` — stored as a date, not a raw age, so it doesn't go stale |
| `sex` | text, nullable | added in `0003` — check constraint: `'femenino'` \| `'masculino'` \| `'otro'` \| `null` ("prefiero no decir") |
| `medical_notes` | text, nullable | added in `0003` — free text, "ficha para tu sesión" so the masseuse knows about pain points/injuries before a new client's first session. **Sensitive health data** — see Privacy note below, this raises the bar on the pending privacy-policy doc |

### `bookings`
| Column | Type | Notes |
|---|---|---|
| `id` | uuid, PK | |
| `client_id` | uuid, FK → `clients.id` | |
| `service_name` | text | free text from the Cal.com event type name at MVP; consider a `service_id` FK once services live in the DB too (not needed for MVP — catalog stays static) |
| `starts_at` | timestamptz | from the Cal.com webhook payload |
| `duration_minutes` | int | |
| `calcom_booking_uid` | text, unique | Cal.com's own booking ID, for idempotency (webhooks can retry/duplicate — upsert on this key) |
| `status` | text | `'confirmed'` \| `'cancelled'` \| `'rescheduled'` — updated by later webhook events. Pending (unpaid, requires-confirmation) bookings are **not stored**: the webhook ignores `BOOKING_REQUESTED` and stores on `BOOKING_CREATED` (owner confirmed); `BOOKING_REJECTED` → `cancelled`. See [05-booking-integration.md](05-booking-integration.md). **Proposed migration (not written):** widen the check to `('pending','confirmed','cancelled','rescheduled','rejected')`, store `BOOKING_REQUESTED` as `pending`, `BOOKING_REJECTED` as `rejected`, and only let `BOOKING_CREATED` move `pending` → `confirmed` (optionally a `deposit_amount int`). |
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
- **Every table in `public` is reachable through Supabase's REST API**, including internal ones. `_migrations` (the bookkeeping table of `scripts/migrate.mjs`) had RLS off and full `anon`/`authenticated` grants until `0005_lock_migrations_table.sql` (2026-12-04): anyone with the public anon key could mark a future migration as applied (silently skipping it) or truncate the table (blocking future runs). Rule: any new table — including internal/bookkeeping ones — gets RLS enabled in the same migration that creates it.

**Migration ledger:** `_migrations` is the only ledger. Supabase's own `supabase_migrations` schema is inert (the Supabase GitHub integration was disconnected on both projects on 2026-12-07). Migrations are applied by `.github/workflows/migrate.yml` (push to `desa`/`prod`) or locally with `npm run db:migrate:desa` / `MIGRATE_ENV=prod npm run db:migrate`; see [07-tech-architecture.md](07-tech-architecture.md).

## Phase 2+ tables (not built in MVP — see [08-roadmap.md](08-roadmap.md))

### `coupons` (gift card redemption tracking)
`id`, `code` (unique, short human-friendly string), `from_name`, `to_name`, `service_description`, `issued_at`, `expires_at`, `redeemed_at` (nullable), `redeemed_booking_id` (FK, nullable). Enables the "advanced" coupon flow from [04-coupons-giftcards.md](04-coupons-giftcards.md) — only build once the MVP simple flow proves insufficient.

### `session_packages` (cuponera balance tracking)
`id`, `client_id`, `service_tier` (e.g. "masaje-50-6sesiones"), `sessions_total`, `sessions_used`, `purchased_at`, `expires_at`. This is what powers a future client portal showing "te quedan 3 sesiones de 6, vencen el 12/10". Requires either manual entry by the owner (simple admin form) or a Mercado Pago webhook that auto-creates the package on purchase.

### `payments` (Mercado Pago transaction log)
`id`, `client_id`, `mp_payment_id`, `amount`, `status`, `created_at`. Mercado Pago remains the source of truth for the money itself; this table is just a local mirror for reporting without hitting the MP API every time the owner wants to see recent payments.

### Auth — client portal (in progress, branch `feature/client-portal`, started 2026-08-13)

Decision: **magic link, not password**. Reasoning (see chat with Diego): the client history used for promos/cuponera tracking already exists independent of login — it's populated by the Cal.com webhook regardless of whether a client ever creates an account. The portal's auth method only affects how a client views *their own* data, so there's no tracking downside to skipping passwords. Magic link removes an entire class of problems (breach reuse, weak passwords, a forgot-password flow to build/maintain) for a low-traffic single-practitioner site. Can add classic email+password later if traffic/UX demand it — not a one-way door.

Schema change (`supabase/migrations/0002_client_auth.sql`):
- `clients.auth_user_id uuid unique references auth.users(id) on delete set null` — nullable, because clients created via the Cal.com webhook or the contact form never have to sign up.
- `clients.source` check constraint widened to allow `'portal'` (a client whose first-ever touchpoint is signing up directly, with no prior booking/contact message).
- RLS policies added (still deny-by-default otherwise): `clients_select_own` and `clients_update_own` (`auth.uid() = auth_user_id`), `bookings_select_own` (via a join back to the caller's `clients` row).
- **Column-level lockdown (`0004_restrict_client_update_columns.sql`, 2026-12-02):** RLS is row-level only, so `clients_update_own` alone let a client PATCH *any* column of their own row through the REST API, bypassing `ProfileForm`. Changing `email` was exploitable: the Cal.com webhook upserts on `email`, so a client could claim a not-yet-registered person's email and receive that person's future bookings. `0004` revokes table-wide `UPDATE` from `anon`/`authenticated` and grants it back only on `full_name, phone, birth_date, sex, medical_notes`. `email`, `auth_user_id`, `source` are service-role-only. **Applied to the live DB 2026-12-02** (verified via `information_schema`: `authenticated` has column-level `UPDATE` only on those five columns; no table-wide `UPDATE` for `anon`/`authenticated`). The email-claim hole was open in production from `0002` until that date.

Linking logic lives in `app/auth/callback/route.ts`: on first login, it looks for an existing `clients` row by `auth_user_id` (repeat login, no-op), then by `email` with `auth_user_id is null` (link an existing Cal.com/contact-form client instead of duplicating), then creates a new row (`source: 'portal'`) as a last resort. This one write uses the **admin/service-role client**, not the caller's session — at that moment the row may not satisfy `clients_update_own`'s RLS check yet, since the link doesn't exist until this write creates it.

#### RLS manual test checklist

Vitest can't exercise real Postgres RLS (it mocks the Supabase client everywhere — see `app/api/calcom-webhook/route.test.ts` etc. for the pattern). Run this by hand against the Supabase project before merging `feature/client-portal`, and again after any RLS policy change:

1. Create two test accounts via `/ingresar` (two different emails) — call them A and B.
2. As A, confirm `/portal` shows only A's own `clients` row and only A's own `bookings` (seed a booking for both A and B directly in Supabase first, matched by email, to have something to check against).
3. In the Supabase SQL editor, run a query **as the anon role** (`set role anon;` or via the API with only the anon key, no session) against `clients`/`bookings` and confirm it returns zero rows — deny-by-default must hold with no session at all.
4. Using A's browser session (devtools → Network → copy the Supabase request), try to fetch B's `clients.id` or `bookings.id` directly — confirm it comes back empty, not just filtered client-side.
5. Confirm the service-role key (used by `app/api/calcom-webhook/route.ts`, `app/api/contact/route.ts`, `app/auth/callback/route.ts`) still bypasses RLS as expected — those routes must keep working unauthenticated from the caller's perspective (Cal.com/Turnstile don't have a Supabase session).
6. Using A's session, send a direct `PATCH` to `/rest/v1/clients?auth_user_id=eq.<A's id>` with `{"email": "someone-else@example.com"}` — must fail with a permission error (`0004`). The same request with `{"phone": "..."}` must succeed.

**Run 2026-12-08 on desa (`ndymelzwvucjbwdmfwhq`), `feature/client-portal` @ `8d4b7d4` — all PASS.** Steps 2–6 were executed at the database level instead of via two browser sessions: inside one transaction (rolled back afterwards, no rows left) two `auth.users` + `clients` + `bookings` fixtures were created and each check ran as `authenticated` with `request.jwt.claims.sub` set (exactly what `auth.uid()` reads), as `anon`, and as `service_role`. 16/16 passed: A sees only its own client row and bookings; A cannot read or update B's row by id; A cannot change `email` or `auth_user_id` (`permission denied`, 0004) but can update `phone`, `birth_date`, `sex`, `medical_notes`; A cannot insert/delete `clients` or read `contact_messages`; `anon` reads nothing from `clients`, `bookings`, `contact_messages`, `_migrations`, `keepalive_pings`; `service_role` sees both fixtures. UI check by Diego on the desa Worker the same day: magic-link login (after setting the desa Supabase Auth Site URL + redirect `https://zenara-website-desa.mottadie-go.workers.dev/**`), profile view populated, edit + save of the v2 fields, values persist after reload.

### Profile v2 — birth date, sex, ficha médica (`0003_client_profile_fields.sql`)

Extends the fields a client can see/edit in `/portal` beyond `full_name`/`phone` (v1). No new RLS policy — `clients_update_own` from `0002` scopes updates to the client's own row, and the column grants in `0004` limit which columns can be written (these three included), so `components/portal/ProfileForm.tsx` is no longer the only guard.

`ProfileForm` now has a view mode (read-only summary, default) and an edit mode, toggled locally — replaces the old always-editable form that looked identical before and after saving. Both modes are always populated from the client's existing saved row (`app/portal/page.tsx` fetches by `auth_user_id`, same as v1) — never empty placeholders, so a returning client sees their real saved data immediately.

Deferred, not built in this pass: profile photo (`avatar_url`) — needs Supabase Storage (bucket, upload flow, RLS on the bucket), scoped as its own follow-up rather than bundled into this schema change.

### Owner/admin role (later — Phase 7, admin dashboard)
A `role` column or separate `admins` table checked in RLS policies, so the admin dashboard isn't just "whoever has the service role key." Not needed for the client-portal work above, which only ever scopes rows to the calling client's own `auth_user_id`.

## Privacy note (new responsibility introduced by having a DB)

Storing name/email/phone is personal data. Once `clients` exists, the site needs:
- A short privacy notice (what's collected, why, how long it's kept) linked from the Contacto/booking flow.
- A consent checkbox on the contact form is good practice; Cal.com bookings implicitly consent by booking, but say so somewhere visible.
- A data deletion path (even manual — "escribinos para eliminar tus datos" is enough at this scale; doesn't need to be automated for an MVP with a handful of clients).

This isn't optional scope creep — it's a direct consequence of the Supabase decision and should ship alongside the `clients` table, not be deferred indefinitely.

**Escalated by `medical_notes` (2026-08-17):** this column stores health information (pain, injuries, disabilities), a higher-sensitivity category than contact info under Uruguay's data protection law (Ley 18.331) — typically requires explicit, specific consent (not just the general privacy-notice acknowledgment) and tighter access/retention discipline. It's already covered by RLS (`clients_select_own`/`clients_update_own`, deny-by-default otherwise) and never leaves the DB client-side except to the row's own owner, but the still-missing privacy policy needs a line specifically calling this field out before this ships to real clients in production.

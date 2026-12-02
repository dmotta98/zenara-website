# Open Questions — needed before/during implementation

These don't block writing more documentation, but they block building the real thing accurately. Updated 2026-08-10: password rotated, migration applied, Cloudflare deploy live, Cal.com connected (test calendar).

## Content (needed for real copy, currently placeholder-able)

- [ ] Business phone / WhatsApp number
- [x] Instagram handle — resolved: `@zenara_ccentro` (`lib/data/contact-info.ts`)
- [ ] Physical address (or confirm it's "a domicilio" / mobile-only, in which case no address is shown)
- [ ] Owner's full name and short bio/intro copy for Home "about" strip
- [ ] Any real treatment/space photos to use (nothing in `/assets` currently besides logo + coupon template + policy screenshot + price PDF)

~~Which services are "más elegidos"~~ — resolved: manual `featured` flag for MVP (`lib/data/services.ts`), replaced by real Supabase/analytics data in Phase 3 (see [08-roadmap.md](08-roadmap.md)).

## Payments (blocking for Phase 4, not the MVP)

- [ ] Bank transfer details: bank name, account type, account number, alias, titular's full legal name — placeholders live in `lib/data/bank-info.ts`, all marked "Pendiente de confirmar"; **must be filled before this goes live**
- [ ] Mercado Pago business account already exists, or does the owner need to create one?
- [ ] Who holds/manages the `MP_ACCESS_TOKEN` once created — confirm the owner is comfortable generating it in her MP dashboard and sharing only via Cloudflare's secret store (never pasted into chat/committed to git)

## Booking (blocking the MVP going live, code already scaffolded)

- [x] Cal.com confirmed as the provider.
- [x] Cal.com account created and connected — event types for 30/50/80 min wired via `NEXT_PUBLIC_CALCOM_LINK_30/50/80` (see `wrangler.jsonc`). **Currently pointing at a test calendar, not the owner's real one** — creating/switching to the real Cal.com account+calendar is still pending and depends on the site owner, not a code change.
- [ ] Which calendar the owner wants connected for real availability (Google Calendar assumed) — open until the real Cal.com account exists.
- [ ] Does "Botas" (presoterapia) need its own event type/duration distinct from the 30-min massage, or is it always bundled?
- [x] Cal.com webhook configured (`BOOKING_CREATED`/`CANCELLED`/`RESCHEDULED` → `/api/calcom-webhook`) with `CALCOM_WEBHOOK_SECRET` set on both sides.

## Infra/accounts — status after this session

- [x] Cloudflare stack decided (Workers via `@opennextjs/cloudflare`) and **deployed — live**.
- [x] Supabase project created by the owner: `dtknnvtljxurtdsqpykj`.
- [x] Supabase database password rotated (was pasted in chat during initial setup).
- [x] `SUPABASE_SERVICE_ROLE_KEY` set as a Cloudflare secret — this, not the DB password, is what the deployed app actually uses (see [07-tech-architecture.md](07-tech-architecture.md)).
- [x] **Migration applied** — `supabase/migrations/0001_mvp_schema.sql` is live on the database (Session Pooler connection issue from the original dev machine was resolved).
- [x] GitHub repo created and pushed: `github.com/dmotta98/zenara-website`. Integration branch is `main` (`bendito-mockup` merged via PR #1, client-portal v1 via PR #2 — verified 2026-12-02); `desa`/`prod` deploy branches planned, see [07-tech-architecture.md](07-tech-architecture.md).
- [x] **Migrations `0002`–`0004` applied** — 2026-12-02: `npm run db:migrate` showed `0001`–`0003` already applied and applied `0004_restrict_client_update_columns.sql`. Verified via `information_schema`: `authenticated` has column-level `UPDATE` only on `birth_date, full_name, medical_notes, phone, sex`; no table-wide `UPDATE` for `anon`/`authenticated`.
- [ ] Domain name to register and point at Cloudflare — site is currently live on a Cloudflare-provided subdomain. **Deliberately last** (decided 2026-12-02: paid, owner's choice).
- [ ] Font choice confirmation (serif for wordmark + sans for body, per [01-brand-guide.md](01-brand-guide.md)) — code currently uses Fraunces/Nunito as a placeholder pairing
- [x] Terracotta `#B5643C` / cream `#F4EDE4` confirmed as final by the owner.
- [ ] Confirm repo secrets `SITE_URL` and `KEEPALIVE_SECRET` are set on GitHub (Settings → Secrets → Actions) so `.github/workflows/keepalive.yml` runs, and that the matching `KEEPALIVE_SECRET` is set in Cloudflare.

## Email delivery (blocking real launch — discovered 2026-08-13, testing the client portal)

- [ ] **Register the site's own domain** (see "Infra/accounts" above) — this blocks everything below, since Resend requires DNS control of the sending domain to verify it.
- [ ] Once registered, verify the domain in Resend (SPF/DKIM DNS records).
- [ ] `RESEND_API_KEY` has never actually been set (checked `.env.local` and the code path — confirmed empty). **The Contacto form has never sent a real email**; it only saves to Supabase's `contact_messages` table and silently no-ops the email step, per its intentional graceful-degradation design. `app/api/contact/route.ts`'s `from: "Zenara <web@zenara.uy>"` is placeholder code written assuming a domain that doesn't exist yet — don't take it as evidence anything is configured.
- [ ] Once the domain is verified in Resend: set `RESEND_API_KEY` as a Cloudflare secret (`wrangler secret put RESEND_API_KEY`) and `CONTACT_INBOX_EMAIL`, so Contacto actually emails the owner.
- [ ] Same Resend account then wires into **Supabase Authentication → SMTP Settings** (host `smtp.resend.com`, port `465`, username `resend`, password = the Resend API key) so magic-link emails aren't capped by Supabase's default low-volume email service. **Correction (2026-12-02):** the built-in service sends ~2 emails/hour and only to Supabase team-member addresses — enough for testing with team members only. Until a domain is verified in Resend and set as custom SMTP, magic-link login cannot be demoed to outsiders. Accepted consequence of doing the domain last.

## Data/privacy (blocking the MVP's `clients` table, see [10-data-model.md](10-data-model.md))

- [x] Minimal one-line privacy notice added next to the Contacto form and Turnos page (generic "used only to respond/manage your booking, not shared with third parties").
- [ ] A real privacy policy page/section is still pending — needed before launch, not just the one-liner (data retention period, deletion request process, legal business name)
- [ ] Confirm the owner is fine with Cal.com booking data flowing into Supabase (standard for this kind of business, but it's her call as data controller)

## Later phases (not blocking now)

- [ ] Does the owner want to self-edit catalog content later (would push toward a lightweight CMS instead of hardcoded data files)?
- [ ] Confirm the MVP "simple" gift card flow (download image, arrange payment separately) is enough for now, vs. wanting real redemption-code tracking sooner (Phase 6, see [04-coupons-giftcards.md](04-coupons-giftcards.md))
- [ ] **Bulk day-off / block a specific date** (raised 2026-08-13, explicitly "think about it, don't build yet"): a way to mark a whole day (e.g. "next Thursday") as unavailable and handle whatever's already booked that day, instead of cancelling bookings one by one. Cal.com already supports blocking a date from taking *new* bookings (date override → mark unavailable); the open part is what should happen to *existing* confirmed bookings on that day — auto-cancel-and-notify vs. surface them for the owner to reschedule manually. Needs a decision before building anything, and probably belongs with Phase 7 (admin dashboard) rather than as a one-off.

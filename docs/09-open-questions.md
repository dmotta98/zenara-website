# Open Questions — needed before/during implementation

These don't block writing more documentation, but they block building the real thing accurately. Updated 2026-08-08 with MVP scaffold progress.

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
- [ ] Owner needs to actually create the Cal.com account, connect her calendar, and set up event types (30/50/80 min) — `/turnos` shows a "calendar not connected yet" fallback until `NEXT_PUBLIC_CALCOM_LINK` is set.
- [ ] Which calendar the owner wants connected for real availability (Google Calendar assumed)
- [ ] Does "Botas" (presoterapia) need its own event type/duration distinct from the 30-min massage, or is it always bundled?
- [ ] Cal.com webhook needs to be configured (event: booking created/cancelled/rescheduled → `https://<domain>/api/calcom-webhook`) with a shared secret set as both `CALCOM_WEBHOOK_SECRET` and in Cal.com's webhook config.

## Infra/accounts — status after this session

- [x] Cloudflare stack decided (Workers via `@opennextjs/cloudflare`).
- [x] Supabase project created by the owner: `dtknnvtljxurtdsqpykj`.
- [ ] **Rotate the Supabase database password** — it was pasted in plain text in chat during setup. Rotate it in Supabase dashboard → Project Settings → Database once convenient; nothing in the repo depends on the old value (see `.env.local`, gitignored).
- [ ] Need the `SUPABASE_SERVICE_ROLE_KEY` (Project Settings → API) — this, not the DB password, is what the deployed app actually uses (see [07-tech-architecture.md](07-tech-architecture.md)).
- [ ] Need the **Session Pooler** connection string (Project Settings → Database → Connection string → "Session" mode) to run `npm run db:migrate` locally — the direct `db.<ref>.supabase.co` host is IPv6-only and didn't resolve from the dev machine used in this session. **Migration file exists (`supabase/migrations/0001_mvp_schema.sql`) but has not been applied to the database yet.**
- [ ] GitHub: repo not yet created/pushed — `gh` CLI isn't installed on the dev machine. Needs either (a) install + `gh auth login`, or (b) owner creates an empty repo at github.com/dmotta98 manually and shares the URL, so `git remote add origin` + push can happen.
- [ ] Domain name to register and point at Cloudflare
- [ ] Font choice confirmation (serif for wordmark + sans for body, per [01-brand-guide.md](01-brand-guide.md)) — code currently uses Fraunces/Nunito as a placeholder pairing
- [x] Terracotta `#B5643C` / cream `#F4EDE4` confirmed as final by the owner.
- [ ] Once deployed: set repo secrets `SITE_URL` and `KEEPALIVE_SECRET` on GitHub (Settings → Secrets → Actions) so `.github/workflows/keepalive.yml` can run, and set the matching `KEEPALIVE_SECRET` in Cloudflare.

## Data/privacy (blocking the MVP's `clients` table, see [10-data-model.md](10-data-model.md))

- [x] Minimal one-line privacy notice added next to the Contacto form and Turnos page (generic "used only to respond/manage your booking, not shared with third parties").
- [ ] A real privacy policy page/section is still pending — needed before launch, not just the one-liner (data retention period, deletion request process, legal business name)
- [ ] Confirm the owner is fine with Cal.com booking data flowing into Supabase (standard for this kind of business, but it's her call as data controller)

## Later phases (not blocking now)

- [ ] Does the owner want to self-edit catalog content later (would push toward a lightweight CMS instead of hardcoded data files)?
- [ ] Confirm the MVP "simple" gift card flow (download image, arrange payment separately) is enough for now, vs. wanting real redemption-code tracking sooner (Phase 6, see [04-coupons-giftcards.md](04-coupons-giftcards.md))

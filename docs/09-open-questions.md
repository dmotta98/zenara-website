# Open Questions — needed before/during implementation

These don't block writing more documentation, but they block building the real thing accurately.

## Content (needed for real copy, currently placeholder-able)

- [ ] Business phone / WhatsApp number
- [ ] Instagram / other social handles
- [ ] Physical address (or confirm it's "a domicilio" / mobile-only, in which case no address is shown)
- [ ] Owner's full name and short bio/intro copy for Home "about" strip
- [ ] Any real treatment/space photos to use (nothing in `/assets` currently besides logo + coupon template + policy screenshot + price PDF)

~~Which services are "más elegidos"~~ — resolved: manual `featured` flag for MVP, replaced by real Supabase/analytics data in Phase 3 (see [08-roadmap.md](08-roadmap.md)).

## Payments (blocking for Phase 4, not the MVP)

- [ ] Bank transfer details: bank name, account type, account number, alias, titular's full legal name (needed for the MVP's static section, this one *does* block MVP content even though MP integration itself is Phase 4)
- [ ] Mercado Pago business account already exists, or does the owner need to create one?
- [ ] Who holds/manages the `MP_ACCESS_TOKEN` once created — confirm the owner is comfortable generating it in her MP dashboard and sharing only via Cloudflare's secret store (never pasted into chat/committed to git)

## Booking (blocking for the MVP)

- [ ] Confirm Cal.com as the provider (recommended in [05-booking-integration.md](05-booking-integration.md)) vs. Calendly
- [ ] Which calendar the owner wants connected for real availability (Google Calendar assumed)
- [ ] Does "Botas" (presoterapia) need its own event type/duration distinct from the 30-min massage, or is it always bundled?
- [ ] Who creates the Cal.com account/webhook — needs `CALCOM_WEBHOOK_SECRET` configured before the Supabase sync works

## Infra/accounts (blocking Phase 0 kickoff)

- [ ] Who owns the Cloudflare account (personal vs. a dedicated business account)?
- [ ] Who owns the Supabase project/org?
- [ ] Domain name to register and point at Cloudflare
- [ ] Font choice confirmation (serif for wordmark + sans for body, per [01-brand-guide.md](01-brand-guide.md))
- [ ] Confirm the terracotta `#B5643C` reading is final, or check with the original designer if brand source files exist (see verification note in [01-brand-guide.md](01-brand-guide.md))

## Data/privacy (blocking the MVP's `clients` table, see [10-data-model.md](10-data-model.md))

- [ ] Sign-off on the short privacy notice text before it ships with the booking/contact forms
- [ ] Confirm the owner is fine with Cal.com booking data flowing into Supabase (standard for this kind of business, but it's her call as data controller)

## Later phases (not blocking now)

- [ ] Does the owner want to self-edit catalog content later (would push toward a lightweight CMS instead of hardcoded data files)?
- [ ] Confirm the MVP "simple" gift card flow (download image, arrange payment separately) is enough for now, vs. wanting real redemption-code tracking sooner (Phase 6, see [04-coupons-giftcards.md](04-coupons-giftcards.md))

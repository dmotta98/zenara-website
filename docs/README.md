# Zenara — Website Documentation & Plan

Planning-only documentation for the Zenara massage-services website. **No code has been written yet**, per the project brief — this set of docs is the deliverable for this phase.

## Reading order

1. [01-brand-guide.md](01-brand-guide.md) — colors (brand-confirmed `#B5643C` terracotta / `#F4EDE4` cream), typography, tone
2. [02-services-pricing.md](02-services-pricing.md) — full service/price data, transcribed from `assets/ZENARA_NUEVOS PRECIOS.pdf`
3. [03-sitemap-content.md](03-sitemap-content.md) — pages, navigation, per-page content plan
4. [04-coupons-giftcards.md](04-coupons-giftcards.md) — gift card generator spec, matching `assets/template-coupon.png`
5. [05-booking-integration.md](05-booking-integration.md) — Cal.com embed + Supabase client-capture webhook for Turnos
6. [06-payments.md](06-payments.md) — bank transfer info + Mercado Pago Checkout Pro (Phase 4)
7. [07-tech-architecture.md](07-tech-architecture.md) — Cloudflare + Supabase stack, folder structure, env vars
8. [08-roadmap.md](08-roadmap.md) — **MVP definition (catálogo + booking) and phased plan** from there
9. [09-open-questions.md](09-open-questions.md) — decisions/content still needed from the owner
10. [10-data-model.md](10-data-model.md) — Supabase schema, MVP tables vs. later phases
11. [11-mvp-status.md](11-mvp-status.md) — what's actually built vs. explicitly deferred, as of the current scaffold

## Decisions confirmed

- Palette: terracotta `#B5643C`, cream `#F4EDE4`, beige `#F0E4D8`, light brown `#C99B72`, ink `#2B211C`, white — no other accent colors anywhere in the UI.
- Payments: **both** static bank-transfer info and Mercado Pago Checkout Pro (Phase 4, not MVP).
- Booking: third-party embedded calendar (**Cal.com** recommended over Calendly), not a custom booking engine.
- Hosting: **Cloudflare Workers** (via `@opennextjs/cloudflare`), not Vercel.
- Database: **Supabase** (Postgres + Auth + Storage), used for what the app genuinely owns — clients and bookings synced from Cal.com — not to duplicate calendar or transaction data that Cal.com/Mercado Pago already own.
- **Environments** (2026-12-04 → 2026-12-08, change `desa-prod-environments`): two isolated environments, each its own Cloudflare Worker + Supabase project — `desa` (testing, Worker `zenara-website-desa`, synthetic data only, never a copy of prod) and `prod` (`zenara-website`). Flow: `main` → `desa` → `prod` by fast-forward push; migrations run per env in GitHub Actions, prod only after desa and Diego's approval (sole prod approver). Turnstile is split: server policy now (Unit 4a), visible widget + prod fail-closed only after owner approval. See [07-tech-architecture.md](07-tech-architecture.md).
- **Photo pipeline** (2026-12-08, change `photo-pipeline`): the owner's originals live only in the gitignored `photos-src/` (never committed); `npm run photos` runs locally on Diego's Mac (sharp, plus macOS `sips` for HEIC) and commits only the generated, metadata-stripped `public/photos/*` and `lib/photos/manifest.generated.json`. No runtime image work on the Worker. Server component `<Photo>` renders a `<picture>` instead of `next/image` (no optimizer on Workers); slots without a photo keep the gradient placeholder. See [07-tech-architecture.md](07-tech-architecture.md) "Photo pipeline".
- **Booking stays login-free** (2026-12-09, owner asked): clients book via Cal.com without an account; the webhook links bookings to `clients` by email, and the portal shows them after magic-link login.
- **Domain + auth email** (2026-12-09): `zenara-centro.com` (Cloudflare Registrar/DNS); Supabase Auth sends via Resend custom SMTP from `acceso@zenara-centro.com` on both projects, with branded templates kept in `supabase/templates/`. See [07-tech-architecture.md](07-tech-architecture.md).
- **MVP scope = catálogo + booking** (which, via a Cal.com→Supabase webhook, also delivers the client database at near-zero extra cost). Coupons, popularity ranking, Mercado Pago checkout, client portal, coupon redemption tracking, and the admin dashboard are explicit later phases — see [08-roadmap.md](08-roadmap.md).
- **AI workflow (2026-12-02)**: Spec-Driven Development with the OpenSpec file backend (`openspec/`, committed so it travels between machines; complements `docs/`, never replaces it). Interactive pace, 400-line review budget, Strict TDD on `npm test`. Project-specific subagents live in `.claude/agents/` (`ux-ui`, `researcher`, `security`, all read-only); code changes go through a single writer. The approved design and scope are not changed without the owner's sign-off.
- **Branches & environments (2026-12-02)**: `main` is the integration baseline (`bendito-mockup` and client-portal v1 already merged into it). Two long-lived deploy branches cut from `main`: `desa` (testing — rebrandings, photo/video integrations, new sections) and `prod` (real production). Deploy = push to the branch: `git push origin main:desa` to test, then promote with `git push origin desa:prod` (preferred over `main:prod` so prod gets exactly what was tested). Each environment gets its own Worker and Supabase project — planned, not implemented yet; see [07-tech-architecture.md](07-tech-architecture.md).
- **Custom domain is deliberately LAST (2026-12-02)**: paid and the owner's choice. Until then, magic-link login can't be demoed to outsiders (Supabase built-in email only reaches team-member addresses) — see [09-open-questions.md](09-open-questions.md).

## Cost profile

Every service in the MVP stack has a free tier sized well above this project's expected traffic: Cloudflare Workers (100k req/day), Supabase (500 MB DB / 50k MAU), Cal.com (open-source, generous free tier), Resend (3k emails/month free). The only paid item is a domain name. Flagged risk: Supabase free-tier projects pause after 7 days of inactivity — see [07-tech-architecture.md](07-tech-architecture.md).

## Documentation policy

**Rule, not a suggestion**: every advance, change, or decision on this project gets written into `docs/` in the same session it happens, before moving on to the next thing. This applies whether the change is code, an account/infra setup step, a scope decision, or a "we decided X instead of Y."

Why this is a hard rule here specifically: Diego works on this project from multiple computers, and there's no other durable, synced source of truth — chat history doesn't travel between machines, memory doesn't either. `docs/` (committed to git, so it's on every machine after a `git pull`) is the only thing that does.

Practical checklist for any session (human or AI) that touches this project:

- Finished a setup/infra step (deployed, connected an account, rotated a secret, applied a migration)? Update the relevant checkbox in [09-open-questions.md](09-open-questions.md) and the "Accomplished" / "Still blocking" lists in [11-mvp-status.md](11-mvp-status.md) before ending the session.
- Shipped a feature or a meaningful redesign? Update [08-roadmap.md](08-roadmap.md)'s checkboxes and add a line to [11-mvp-status.md](11-mvp-status.md)'s "Accomplished" section.
- Made an architecture or scope decision? Add it to the "Decisions confirmed" list above, and to [07-tech-architecture.md](07-tech-architecture.md) or [09-open-questions.md](09-open-questions.md) as appropriate.
- Don't let a doc's "Updated <date>" line go stale relative to the commits that landed since — if you're not sure a doc is current, check `git log` against the doc's last-updated date before trusting it.

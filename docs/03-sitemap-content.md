# Sitemap & Page Content

## Navigation

```
Home  ·  Servicios  ·  Turnos  ·  Coupons/Regalos  ·  F&Q  ·  Contacto
```
Footer repeats nav + transferencia/bank info + social links + logo.

## 1. Home (`/`)

- Hero: logo mark, tagline (TBD copy), CTA → "Reservar turno" (scrolls/links to Turnos) and secondary CTA "Ver servicios".
- **"Más elegidos"**: 3–4 featured service cards pulled from the services data model (see [02-services-pricing.md](02-services-pricing.md)), each with duration, starting price, and a link to Servicios.
- Trust/about strip: short first-person intro from the owner (tone per [01-brand-guide.md](01-brand-guide.md)).
- Coupon teaser banner → links to Coupons page.
- Footer.

## 2. Servicios (`/servicios`)

- Full price table per duration tier (30/50/80 min), rendered from the same data model as Home.
- "Información importante" block (policies from `important.png`) — collapsible per section (Vigencia, Organización, Puntualidad, Uso de cuponera, Compromiso).
- CTA to Turnos on every service card.

## 3. Turnos (`/turnos`)

- Embedded third-party scheduler (Cal.com or Calendly per decision in [05-booking-integration.md](05-booking-integration.md)).
- Short instructions above the embed (what to bring, address/location — TBD content).
- Fallback contact link (WhatsApp/phone) for anyone who can't use the embed.

## 4. Coupons / Regalá una sesión (`/coupons`)

- Explainer copy: what a Zenara gift card is, how it's used.
- Generator form (mirrors `assets/template-coupon.png` fields): **De**, **Para**, **Vale por** (dropdown sourced from services data), **Válido hasta** (auto-calculated: issue date + validity per [02-services-pricing.md](02-services-pricing.md), or manually editable).
- Live preview of the card in the brand layout (terracotta background, cream card, circular logo badge, dotted underlines) matching the template image.
- Output: downloadable image/PDF of the filled card (client-side canvas/PDF generation, no backend needed) — see [07-tech-architecture.md](07-tech-architecture.md).
- Note near the form: this generates a voucher the giver still needs to arrange payment for (transfer/Mercado Pago), it's not an automatic purchase-and-email-to-recipient flow unless the user wants that in a later phase (see [09-open-questions.md](09-open-questions.md)).

## 5. F&Q (`/preguntas-frecuentes`)

- Accordion of common questions. Seed content from the policies in `important.png` (reprogramación, puntualidad, vigencia, uso de cuponera) rewritten as Q&A, plus payment/booking FAQs once those flows are defined.
- Owner-manageable: content should live in one structured file (or later a lightweight CMS) so questions can be added without touching layout code.

## 6. Contacto (`/contacto`)

- Contact form (name, email/phone, message) → sends via email (Resend) and is also saved to Supabase's `contact_messages` table for a searchable history (see [07-tech-architecture.md](07-tech-architecture.md) and [10-data-model.md](10-data-model.md)).
- Direct channels: WhatsApp link, phone, Instagram (TBD handles — see [09-open-questions.md](09-open-questions.md)).
- Address/location if there's a physical space, or "a domicilio" note if it's mobile-only (TBD).

## 8. Ingresar (`/ingresar`) — added `feature/client-portal`, 2026-08-13

- Single email field, magic-link auth (no password). Same page/action serves as login and registro — first login creates the account.
- On submit: "Te enviamos un link, revisá tu email." No separate confirmation/verification step beyond that.
- Not in the main nav row — reachable via "Ingresar" (logged out) / "Mi cuenta" (logged in) on the right side of the Header, see [10-data-model.md](10-data-model.md) "Auth — client portal".

## 9. Mi cuenta / Perfil (`/portal`, protected) — added `feature/client-portal`, 2026-08-13

- Requires a session (enforced by `middleware.ts`, redirects to `/ingresar` otherwise).
- Datos: nombre completo (editable), email (read-only, changes go through Contacto), teléfono (editable).
- Turnos: próximos y anteriores, read from `bookings` under RLS.
- v1 scope explicitly excludes cuponera balance ("sesiones restantes") — needs the `session_packages` table, Phase 5 follow-up per [08-roadmap.md](08-roadmap.md).

## 7. Pagos / Transferencia (section, not necessarily a standalone page)

- Likely lives as a block on Contacto or as its own `/pagos` page, plus a repeatable footer snippet.
- Static bank transfer info: bank name, account type, account number/CBU-equivalent, alias, titular's full name.
- Mercado Pago button/link for online payment (Checkout Pro).
- See [06-payments.md](06-payments.md) for full spec.

# Coupons / Gift Cards Spec

Reference: `assets/template-coupon.png`.

## Visual spec (from the template)

- Outer frame: solid terracotta (`#A95F3A`) background.
- Card: white, large rounded corners, centered on the terracotta frame.
- Top-right: "GIFT CARD" in bold light-brown (`#C99B72`), two lines, large serif/sans display type.
- Left: circular terracotta badge with the cream "z." logo mark inside.
- Fields (light-brown label, dotted underline, dark value text):
  - `DE:` → giver's name
  - `PARA:` → recipient's name
  - `VALE POR:` → free text description of the service(s) gifted
  - `VÁLIDO HASTA EL DD/MM/YYYY` → expiration date, small caps at the bottom
- Aspect ratio ≈ 3:2 landscape (matches template's ~1600×1140 canvas).

## Interactive generator (`/coupons`)

**Inputs:**
1. De (text, required)
2. Para (text, required)
3. Vale por — select from services data ([02-services-pricing.md](02-services-pricing.md)) or free text
4. Validity — auto-suggested from the selected tier's validity months (starting today), editable by the user

**Output:**
- Live-rendered preview matching the template exactly (same layout/colors/fonts).
- "Descargar" button that exports the rendered card as a PNG (client-side canvas, e.g. `html-to-image`/`html2canvas`, or a `<canvas>` drawn directly for pixel-perfect control) — no backend required for this MVP.
- Optional "Compartir" (Web Share API where supported) for mobile.

## Relationship to payment

The generator produces the *voucher artifact*, not a transaction. Two flows to decide with the user (flagged in [09-open-questions.md](09-open-questions.md)):
- **Simple (MVP)**: giver downloads the card image after arranging payment separately (transfer or Mercado Pago link), then sends the image to the recipient themselves (WhatsApp, etc). No backend, no code redemption tracking.
- **Advanced (later phase)**: generator ties into a real Mercado Pago charge, issues a unique redemption code, and the owner has a simple way to mark a code as redeemed. Requires a database and an admin view — real scope increase, only pursue if the owner actually needs redemption tracking (paper/manual tracking may be enough for her current volume).

MVP defaults to the simple flow.

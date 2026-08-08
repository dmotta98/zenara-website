# Payments — Mercado Pago + Bank Transfer

Decision (confirmed with the user): support **both** a static bank-transfer info section and a Mercado Pago payment option.

## 1. Bank transfer (static, MVP, no backend)

A content block (own page and/or footer/Contacto section) showing:
- Bank name
- Account type (caja de ahorro / cuenta corriente)
- Account number
- Alias
- Titular's full name

All of this is plain content pulled from a single data/config file so the owner (or future editor) can update it without touching layout code. Values themselves are **TBD from the user** — see [09-open-questions.md](09-open-questions.md). Nothing here handles money in-app; it's informational only, so there's no PCI/security surface to worry about.

## 2. Mercado Pago (Checkout Pro)

Chosen over Checkout API/Bricks because it needs the least custom backend: MP hosts the actual payment form, Zenara only needs to create a "preference" (what's being bought) and receive a redirect/webhook confirmation.

**Flow:**
1. Client picks a service/cuponera (or a gift card amount) → app calls a serverless function that creates a Mercado Pago *preference* via their SDK, using the owner's MP access token (server-side secret, never exposed to the browser).
2. Client is redirected to Mercado Pago's hosted checkout.
3. On completion, MP redirects back to a `/pago-exitoso` (or `/pago-pendiente` / `/pago-fallido`) route.
4. Optional but recommended: an MP webhook endpoint to confirm payment status server-side (redirect alone isn't authoritative — a user can close the tab before redirect completes).

**Requirements before this can be built:**
- Owner needs her own Mercado Pago business/seller account (Uruguay).
- `MP_ACCESS_TOKEN` (and public key for any client-side widget) stored as environment variables/secrets, never committed to the repo.
- A serverless function (fits naturally as a Next.js Route Handler on Cloudflare Workers — see [07-tech-architecture.md](07-tech-architecture.md)). Implemented as direct REST calls to the Mercado Pago API rather than their Node SDK, since the SDK targets a Node runtime and Workers run on `workerd` — REST via `fetch` avoids that mismatch entirely.
- This is Phase 4 in [08-roadmap.md](08-roadmap.md), not part of the catálogo+booking MVP.

**Scope note:** by Phase 4, the app already has backend functions and secrets (Supabase writes, Cal.com webhook) from the MVP — this just adds one more Cloudflare Worker route and one more secret (`MP_ACCESS_TOKEN`), not a new category of infrastructure.

## Where payment entry points live

- Coupon generator (04): "cómo pagar esta gift card" links to this section/flow.
- Servicios page: "cómo reservar y pagar" note pointing to Turnos (book) + this section (pay).
- Standalone accessible from footer on every page.

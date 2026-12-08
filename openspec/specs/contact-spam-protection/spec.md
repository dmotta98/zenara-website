# Contact Spam Protection Specification

## Purpose
Environment-aware Turnstile policy (`lib/turnstile.ts`, `app/api/contact`). The policy reads the runtime Worker var `APP_ENV` (`wrangler.jsonc`: top level `prod`, `env.desa` `desa`), plus `TURNSTILE_SECRET_KEY` and `NEXT_PUBLIC_TURNSTILE_SITE_KEY`.
Tags: (a) Vitest, (b) CI, (c) manual.

Pending (not part of this spec yet): the visible widget and prod fail-closed requirements (Unit 4b) are blocked on business-owner approval and carried to change `env-followups`.

## Requirements

### Requirement: Explicit policy and warning
With no `TURNSTILE_SECRET_KEY`, verification MUST stay permissive and MUST log a warning. With it set, a missing/invalid token MUST be rejected. Docs MUST say not to set the secret until the widget ships.

#### Scenario: Secret unset (a)
- GIVEN no secret
- WHEN `verifyTurnstile(null)` runs
- THEN it returns true and a warning is logged

#### Scenario: Secret set, no token (a)
- GIVEN a secret and a null token
- WHEN verification runs
- THEN it returns false

#### Scenario: Contact works today (a)
- GIVEN no secret
- WHEN the form posts name/email/message
- THEN the API accepts it

### Requirement: Desa mail routing
Desa `CONTACT_INBOX_EMAIL` MUST be Diego's inbox only, never the owner's.

#### Scenario: Config check (c)
- GIVEN the desa Worker secrets
- WHEN inspected
- THEN the inbox is Diego's address (unverified as of 2026-12-08: desa `CONTACT_INBOX_EMAIL` is not set yet; tracked in `env-followups`)

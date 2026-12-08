# Contact Spam Protection Specification

## Purpose
Environment-aware Turnstile policy (`lib/turnstile.ts`, `app/api/contact`).
Tags: (a) Vitest, (b) CI, (c) manual.

## Requirements

### Unit 4a (ships now, no UI)

#### Requirement: Explicit policy and warning
With no `TURNSTILE_SECRET_KEY`, verification MUST stay permissive and MUST log a warning. With it set, a missing/invalid token MUST be rejected. Docs MUST say not to set the secret until 4b.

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

#### Requirement: Desa mail routing
Desa `CONTACT_INBOX_EMAIL` MUST be Diego's inbox only, never the owner's.

#### Scenario: Config check (c)
- GIVEN the desa Worker secrets
- WHEN inspected
- THEN the inbox is Diego's address

### Unit 4b (SEPARATE, blocked on owner approval)

#### Requirement: Widget and prod fail-closed
The contact form MUST render the widget and send a token; in prod a missing secret MUST reject submissions. Per-env widget and hostnames.

#### Scenario: Prod missing secret (a)
- GIVEN prod and no secret
- WHEN verification runs
- THEN it returns false

#### Scenario: Form sends token (a/c)
- GIVEN the widget is solved
- WHEN submitted
- THEN the payload includes the token (rendering checked manually)

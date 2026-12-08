# Proposal (stub): env-followups

Status: stub, created 2026-12-08 when `desa-prod-environments` was archived (`openspec/changes/archive/2026-12-08-desa-prod-environments/`). Run explore/propose before any apply.

## Intent

Finish the environment work deferred from `desa-prod-environments`.

## Scope

1. **Unit 4b: Turnstile widget + prod fail-closed.** Blocked on business-owner approval of a visible widget on the contact form. Carries archived tasks 4.5-4.9 and the 4b spec scenarios ("Prod missing secret", "Form sends token"), which were not merged into `openspec/specs/contact-spam-protection/`.
   - Caveat: `lib/turnstile.ts` reads `NEXT_PUBLIC_TURNSTILE_SITE_KEY` at runtime through an env parameter (`readTurnstileConfig(env = process.env)`), so a Workers Builds build variable will not be inlined there. Either set it as a runtime Worker var too, or change the code to read a build-inlined value.
   - Also carries task 4.4: create one Turnstile widget per env (hostnames only) and confirm the contact form still submits with no secret on desa and prod.
2. **Unit 5: guarded desa seed.** Synthetic data only, aborts on the prod ref or a missing URL. Carries archived tasks 5.1-5.3 and the `desa-seed-data` spec (in the archived change's `specs/`, not merged into main specs).
3. **H1.5: Cal.com desa** test calendar/event types and webhook to `<desa-url>/api/calcom-webhook` with a desa-only secret.
4. **Runtime secrets on both Workers:** `CONTACT_INBOX_EMAIL` (desa = Diego's inbox only), `RESEND_API_KEY`, `CALCOM_WEBHOOK_SECRET`. Closes the "Config check" scenario in `openspec/specs/contact-spam-protection/`.
5. **Record `WORKERS_CI_BRANCH` availability** from a real Workers Builds log (the env guard skips the branch check when absent).
6. **Prod to new Supabase API keys** (`sb_publishable_` / `sb_secret_`) before the legacy `anon`/`service_role` keys are removed (P1 in docs/08).

## Docs to update

docs/07, docs/08, docs/09, docs/11 as each item lands.

## Rollback

Per item: unset the new Worker secret/variable or revert the PR. Turnstile: unset `TURNSTILE_SECRET_KEY` per Worker to return to `allow-unprotected`.

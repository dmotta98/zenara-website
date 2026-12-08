# Archive Report: desa-prod-environments

Date: 2026-12-08 · Source: origin/main e7c9b54 · Archive mode: intentional-with-warnings (user decision 2026-12-08)

Verify verdict: PASS WITH WARNINGS, 0 CRITICAL (`verify-report.md`, copied in at archive).

## Specs synced (openspec/specs/ was empty, so all are new)

| Domain | Action | Notes |
|--------|--------|-------|
| deployment-environments | Created | Guard requirement reworded: `DEPLOY_ENV` -> build-time `NEXT_PUBLIC_APP_ENV` (runtime `APP_ENV` is separate); anon-key and `WORKERS_CI_BRANCH` checks added to match `scripts/lib/env-guard.mjs`; "Live failure" scenario records the accepted 3.7 evidence. Delta spec corrected the same way. |
| database-migration-pipeline | Created | Verbatim (doc link path fixed). |
| keepalive-monitoring | Created | Verbatim. |
| contact-spam-protection | Created (Unit 4a only) | Unit 4b requirement and scenarios NOT merged (pending, carried to `env-followups`). "Config check" marked unverified. |
| desa-seed-data | NOT merged | Unit 5 deferred; spec carried to `env-followups`. |

## Task reconciliation (orchestrator-approved, evidence in tasks.md)

- Ticked: H1.7, H1.8, 1.10, 1.11, 3.7 (accepted via live preview-build failure `env-guard: FAIL NEXT_PUBLIC_APP_ENV must be one of prod, desa (got nothing)`, nothing uploaded), 6.1 (docs updated in the archive PR).
- DEFERRED to `openspec/changes/env-followups/`: H1.5, 4.4, Unit 4b (4.5-4.9), Unit 5 (5.1-5.3).

## Open warnings carried forward

- Desa `CONTACT_INBOX_EMAIL` unset ("Config check" unverifiable).
- `WORKERS_CI_BRANCH` availability unrecorded.
- Native review receipt gate (`reviewGate.result: allow`) not evaluated for this archive; the user explicitly chose to archive now on the verify report.

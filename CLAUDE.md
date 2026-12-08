# Zenara — instructions for AI coding sessions

Read [docs/README.md](docs/README.md) first — it's the entry point to all product/architecture decisions. Don't start building without reading the docs relevant to what you're touching.

## Hard rule: keep docs/ in sync, every session

Diego works on this project from multiple computers. `docs/` (committed to git) is the only source of truth that travels with him — chat history and agent memory don't. So:

- Before ending any session that changed code, infra state, or a product decision, update the relevant file(s) in `docs/` in the same session. Don't defer it to "next time."
- Setup/infra step done (deploy, account connected, secret rotated, migration applied)? Update [docs/09-open-questions.md](docs/09-open-questions.md) and [docs/11-mvp-status.md](docs/11-mvp-status.md).
- Feature shipped or redesign landed? Update [docs/08-roadmap.md](docs/08-roadmap.md) checkboxes and [docs/11-mvp-status.md](docs/11-mvp-status.md) "Accomplished" section.
- Architecture/scope decision made? Add it to [docs/README.md](docs/README.md) "Decisions confirmed" and the relevant numbered doc.
- If a doc's claims don't match `git log`, treat the doc as stale and fix it before relying on it — don't propagate stale status forward.

## Stack quick reference

Next.js 15 (App Router) + TypeScript + Tailwind v4, deployed on Cloudflare Workers (`@opennextjs/cloudflare`), Supabase (Postgres) as the data layer, Cal.com for booking. Full detail: [docs/07-tech-architecture.md](docs/07-tech-architecture.md).

Integration branch: `main` (protected: PR + `checks`). Deploy = push: `git push origin main:desa` deploys Worker `zenara-website-desa`, then `git push origin desa:prod` (fast-forward only; `prod` is protected) deploys `zenara-website` via Workers Builds. `npm run cf:deploy` is only a manual escape hatch. Details: [docs/07-tech-architecture.md](docs/07-tech-architecture.md).

## Project tooling

- Skills (`.claude/skills/`): `promote` (main -> desa -> prod with verification; always asks before prod), `docs-pr` (docs-only change via worktree + PR), `env-audit` (secret/variable names per Worker, GitHub and local env files; never values).
- Scripts: `node scripts/smoke-env.mjs <desa|prod>` (post-deploy smoke check), `node scripts/env-audit.mjs`.
- Hook: `Stop` -> `.claude/hooks/docs-sync-check.sh`, a non-blocking reminder when code/infra paths changed without `docs/` or `openspec/` changes.
- Agent: `.claude/agents/tooling.md` turns workflows repeated 3+ times into skills, hooks or scripts.

## Testing

`npm test` runs the Vitest suite (`vitest run`). As of 2026-12-08 (`main`) it's ~119 tests covering `scripts/` (environment registry, env guard, migrations core, smoke/env-audit helpers), `lib/calcom-signature.ts`, `lib/post-booking.ts` (branch `feature/client-portal`), `lib/turnstile.ts`, `lib/supabase/middleware.ts`, `app/api/calcom-webhook`, `app/api/contact`, and `app/auth/callback` — mock Supabase/Resend/fetch/`@supabase/ssr`, keep crypto/signature logic real (see test files for the pattern). RLS itself isn't covered by Vitest (needs real Postgres) — see the manual checklist in `docs/10-data-model.md`. Extend this suite instead of skipping tests when touching those files or building Phase 4 (Mercado Pago).

## Known gaps as of 2026-08-13

No `eslint.config.js` — `npm run lint` currently fails (ESLint v9 flat-config migration never done, despite `eslint-config-next` being installed). Fix before relying on lint in CI.

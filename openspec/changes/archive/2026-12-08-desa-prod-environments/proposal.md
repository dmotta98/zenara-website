# Proposal: Isolated desa/prod environments

Change: `desa-prod-environments` · Phase: propose · Date: 2026-12-04 · Source: [explore.md](explore.md)

## Intent

One Worker, one Supabase project, manual deploys, and two conflicting migration systems mean every test touches real data and every deploy is hand-run. Goal: `desa` (test) and `prod` (live) fully isolated, deploy = push, migrations desa-first with manual approval for prod, and no silent loss of spam protection.

## Scope

### In Scope
- Two Workers via Workers Builds (`zenara-website` on `prod`, `zenara-website-desa` on `desa`); `wrangler.jsonc` top-level = prod, `env.desa`.
- `migrate.mjs` run from GitHub Actions per environment (auto on `desa`, approval-gated on `prod`); Supabase GitHub integration deploys disabled.
- Branch rules: `desa` open; `prod` no force-push/deletion, requires `checks`, no PR requirement.
- Keepalive matrix over both environments; build-time env guard.
- Turnstile: environment-aware policy (see Unit 4).
- Optional: desa seed script that refuses the prod URL.
- Docs sync.

### Out of Scope
Custom domain, Resend SMTP, Mercado Pago, LTS upgrades, Supabase branching, preview (non-production-branch) builds.

## Capabilities

### New Capabilities
- `deployment-environments`: per-branch Worker topology, per-env config, build-time env guard.
- `database-migration-pipeline`: per-env migration runs, ordering, prod approval.
- `keepalive-monitoring`: scheduled liveness ping per environment.
- `contact-spam-protection`: Turnstile policy per environment.
- `desa-seed-data` (optional): seed guarded against prod.

### Modified Capabilities
None (`openspec/specs/` is empty).

## Approach

Approved options (a)+(b) / (b) / desa-open-prod-ff from the exploration. Five independently shippable units, each ≤ ~200 changed lines, in order:

| # | Unit | Agent work (TDD where testable) |
|---|---|---|
| 1 | Desa spike + wrangler env | `env.desa` in `wrangler.jsonc`; prove `opennextjs-cloudflare build/deploy --env=desa` yields worker `zenara-website-desa` with desa vars. Prod untouched until spike passes. |
| 2 | Migration workflow | `migrate.mjs` takes target URL per env (tests: URL resolution, refuses missing URL); `.github/workflows/migrate.yml` with Environments `desa`/`prod`. |
| 3 | Keepalive matrix + env guard | `keepalive.yml` matrix with per-env `SITE_URL`/`KEEPALIVE_SECRET`; pre-build script asserting `DEPLOY_ENV` matches the Supabase project ref (tests). |
| 4 | Turnstile | See finding below. |
| 5 | Seed (optional) | `scripts/seed-desa.mjs` aborting when URL = prod ref (tests). |

**Turnstile finding (verified):** `components/contact/ContactForm.tsx` sends only `name/email/message` — no token, no widget. Setting `TURNSTILE_SECRET_KEY` today makes `verifyTurnstile(null)` return false → every contact submission rejected. So "fail-closed in prod" without the widget breaks the form. Unit 4a (no UI): explicit per-env policy + startup/log warning + docs "do not set the secret until 4b". Unit 4b (owner-visible UI, needs owner approval): widget + fail-closed in prod.

## Human dashboard checklists

- **Unit 1** — Cloudflare: create Worker `zenara-website-desa`, connect Git (branch `desa`, deploy `npx opennextjs-cloudflare deploy --env=desa`), set build variables (NEXT_PUBLIC_*) and runtime secrets; disable non-production-branch builds. Supabase: create desa project; Auth Site URL + redirect `<desa-url>/auth/callback`. Cal.com: test calendar/event links, desa webhook + secret. After spike: connect prod Worker to branch `prod`, move NEXT_PUBLIC values to its build variables.
- **Unit 2** — Supabase: disable GitHub integration deploys; copy pooler (IPv4) connection strings for both projects. GitHub: Environments `desa`, `prod` (required reviewer, branch rule `prod`), secret `SUPABASE_DB_URL` per env; branch rules for `desa`/`prod`.
- **Unit 3** — GitHub: per-env `SITE_URL`, `KEEPALIVE_SECRET`; Cloudflare: matching `KEEPALIVE_SECRET` per Worker.
- **Unit 4** — Turnstile: one widget per env with hostnames; secrets per Worker only when 4b ships.
- **Unit 5** — none beyond desa credentials locally.

## Affected Areas

| Area | Impact |
|---|---|
| `wrangler.jsonc`, `package.json` scripts | Modified |
| `scripts/migrate.mjs` (+ test), `scripts/check-env.mjs`, `scripts/seed-desa.mjs` | Modified/New |
| `.github/workflows/migrate.yml`, `keepalive.yml` | New/Modified |
| `lib/turnstile.ts` (+ test), `components/contact/ContactForm.tsx` (4b only) | Modified |
| `docs/07`, `docs/08`, `docs/09`, `docs/11`, `docs/README.md`, `CLAUDE.md` | Modified |

## Risks

| Risk | Likelihood | Mitigation |
|---|---|---|
| `--env=desa` not honored by OpenNext build | Med | Spike first; fallback: second config file |
| Direct DB URL IPv6-only on runners | High | Pooler URL; verify in Unit 2 |
| Desa build ships prod Supabase values | Med | Build guard (Unit 3) |
| Scheduled keepalive only runs from default branch / disabled after 60 days idle | Med | Workflow on default branch; document |
| Turnstile secret set without widget breaks contact | High | Unit 4a docs/warning; 4b gated |
| Forward-only migrations | Med | Prod dump before approval; desa first |

## Rollback Plan

- **U1**: delete desa Worker; revert `wrangler.jsonc`; prod untouched until spike passes; prod Worker rollback via dashboard Deployments / `wrangler rollback`; manual `cf:deploy` stays available.
- **U2**: disable workflow; run `migrate.mjs` manually as today; restore DB from pre-migration dump.
- **U3**: revert workflow to single `SITE_URL`; remove guard from build script.
- **U4**: revert `lib/turnstile.ts`; 4b: unset secret per Worker (form keeps working).
- **U5**: delete script; reset desa project.

## Dependencies

Desa Supabase project; Cloudflare Workers Builds (free: 3,000 min/month, 1 concurrent); GitHub Environments on public repo; owner approval for 4b.

## Success Criteria

- [ ] Push to `desa` deploys only `zenara-website-desa`, serving desa Supabase/Cal.com values.
- [ ] Push to `prod` (fast-forward) deploys `zenara-website`; force-push rejected.
- [ ] Migration job runs automatically for `desa`, waits for approval for `prod`; `_migrations` matches per env.
- [ ] Build fails when `DEPLOY_ENV` and Supabase project ref mismatch (unit test + one manual run).
- [ ] Keepalive reports success for both envs.
- [ ] Contact form works in both envs; Turnstile policy documented and tested.
- [ ] `npm test` and `npm run typecheck` green per unit.

## Docs to update

[docs/07-tech-architecture.md](../../../docs/07-tech-architecture.md) (topology, env var table), [docs/08-roadmap.md](../../../docs/08-roadmap.md) (backlog), [docs/09-open-questions.md](../../../docs/09-open-questions.md), [docs/11-mvp-status.md](../../../docs/11-mvp-status.md), [docs/README.md](../../../docs/README.md) (decisions), [CLAUDE.md](../../../CLAUDE.md) (deploy instructions).

## Proposal question round

Assumptions needing user review:
1. Turnstile: accept 4a now and treat widget + prod fail-closed (4b) as a separate owner-approved slice, or skip Turnstile entirely until the owner decides?
2. Desa data: synthetic seed only, or is a sanitized copy of prod data ever acceptable (privacy of real clients)?
3. Who may approve prod migrations — only Diego, or the owner too?
4. Should desa emails (contact, auth) go to Diego's inbox only, never the owner's?

## Approval (2026-12-04)

Approved by Diego. Answers to the question round:

1. **Turnstile** — ship Unit 4a (server policy, no UI) now; Unit 4b (client widget + prod fail-closed) waits for the owner's approval as a separate slice.
2. **Desa data** — synthetic seed data only; never copy prod data to desa (prod holds `medical_notes` health data, Ley 18.331).
3. **Prod migration approver** — Diego only (GitHub Environment `prod` required reviewer).
4. **Desa emails** — contact and login emails from desa go only to Diego's inbox.

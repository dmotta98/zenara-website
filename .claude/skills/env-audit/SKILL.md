---
name: env-audit
description: Audit zenara-website secrets and variables across Cloudflare Workers (desa/prod), GitHub repo/Environment secrets and vars, and local .env files, reporting names, presence, lengths and Supabase refs only (never values). Use when a deploy behaves like config is missing, after rotating/adding secrets, or when the user asks what is set where.
---

# Environment audit (names only, never values)

1. Run from the repo (main checkout or a worktree; env files are looked up in both):
   ```bash
   node scripts/env-audit.mjs
   ```
   Optional `--env-dir <dir>` to audit env files in another directory. Needs `wrangler` and `gh` logged in; takes ~3-5 min (about 8 wrangler calls at ~20 s each; each call times out at 120 s).

2. What it reports:
   - Per Worker (`zenara-website`, `zenara-website-desa`): runtime secret names/types vs the expected set from `docs/07-tech-architecture.md` (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `CALCOM_WEBHOOK_SECRET`, `RESEND_API_KEY`, `CONTACT_INBOX_EMAIL`, `KEEPALIVE_SECRET`; `TURNSTILE_SECRET_KEY` intentionally unset until Unit 4b), deployed vs latest version id (flags an undeployed latest version), and plain_text binding names (flags runtime secrets stored as plain text, which the next Workers Builds deploy wipes).
   - GitHub repo secrets (`KEEPALIVE_SECRET_*`, `SITE_URL_*`) and Environment secrets/vars for `desa`/`prod` (`SUPABASE_DB_URL`; `BACKUP_AGE_RECIPIENT` on prod).
   - Local `.env.local` (prod) and `.env.desa.local` (desa): key names, length (or EMPTY), derived Supabase ref of `*SUPABASE_URL`, key kind/ref of `SUPABASE_SERVICE_ROLE_KEY` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` (JWT `ref` claim, or `sb_secret`/`sb_publishable` with no ref), and ref of `SUPABASE_DB_URL`. `MISMATCH` = a ref that belongs to the other environment.

3. Pass: exit 0 and `env-audit: OK`. Otherwise summarize each `MISSING`, `ERROR`, `WARN`, `MISMATCH` and `NOT deployed` line for the user with where to fix it (Worker -> Settings -> Variables and Secrets as type Secret, or `wrangler secret put`; GitHub -> Settings -> Secrets and variables / Environments). `EXTRA` lines are informational.

Never print, paste or echo a value to "double-check" it. If a value must be verified, compare a derived fact (length, ref) only.

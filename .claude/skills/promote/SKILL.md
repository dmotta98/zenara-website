---
name: promote
description: Promote zenara-website main -> desa -> prod and verify each Worker deploy (Workers Builds version, 100% deployment, smoke check, CI, Migrate). Use when the user asks to deploy, promote, release, or push main to desa or desa to prod. Always stops for explicit user confirmation before touching prod.
---

# Promote main -> desa -> prod

Run from the main checkout (or any worktree) with `gh` and `wrangler` authenticated. Each stage is `target` = `desa` (source `origin/main`, Worker `zenara-website-desa`) or `prod` (source `origin/desa`, Worker `zenara-website`). Never push to `prod` without step 8.

## Stage (run for desa, then for prod after confirmation)

1. **Preflight**
   ```bash
   git fetch origin --prune
   git rev-parse --short origin/main origin/desa origin/prod
   git merge-base --is-ancestor origin/<target> <source> && echo FF-OK || echo NOT-FF
   git log --oneline origin/<target>..<source>
   ```
   Pass: `FF-OK`. If `NOT-FF`, STOP and report: the target has commits not on the source (never force-push). If the log is empty, there is nothing to promote: say so and skip to step 5 only if the user wants a re-check.

2. **Push** (capture T first, in UTC):
   ```bash
   T=$(date -u +%Y-%m-%dT%H:%M:%SZ); echo "T=$T"
   git push origin <source>:<target>
   ```

3. **Wait for the Workers Build** (bounded: max 32 polls x 15 s = 8 min):
   ```bash
   for i in $(seq 1 32); do
     V=$(npx wrangler versions list --name <worker> --json \
       | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const t=Date.parse(process.argv[1]);const at=x=>Date.parse(x.metadata.created_on);const v=JSON.parse(s).filter(x=>at(x)>=t).sort((a,b)=>at(b)-at(a))[0];console.log(v?v.id:"")})' "$T")
     [ -n "$V" ] && echo "new version $V" && break
     sleep 15
   done
   ```
   Fail (no version after 8 min): STOP. Tell the user to check Cloudflare dashboard -> Workers -> `<worker>` -> Deployments/Builds. Common causes: the Cloudflare GitHub App lost access to the repo; build variables (`NEXT_PUBLIC_*`, `NEXT_PUBLIC_APP_ENV`, `NODE_VERSION`) missing under Settings -> Build; env-guard failure (`env-guard: FAIL ...` in the build log).

4. **Confirm it is live at 100%**
   ```bash
   npx wrangler deployments status --name <worker> --json
   ```
   Pass: `versions` contains `$V` with `percentage: 100`. If not, the new version exists but is not deployed (dashboard secret edits also create undeployed versions): STOP and report both ids.

5. **Smoke check**
   ```bash
   node scripts/smoke-env.mjs <target>
   ```
   Pass: exit 0 (`/ /servicios /turnos /contacto /ingresar` = 200, `/portal` = 307 to `/ingresar`, `/api/keepalive` without secret = 401, own Supabase ref present and the other env's ref absent in `/` and `/ingresar` HTML + chunks). Any `FAIL` line: STOP and report it.

6. **CI on the target head**
   ```bash
   gh run list --branch <target> --workflow CI --limit 1 --json headSha,status,conclusion,url
   ```
   Pass: `headSha` equals `git rev-parse origin/<target>` and `conclusion: success`. If still running: `gh run watch <id> --exit-status`.

7. **Migrate workflow** (only runs when the push touched `supabase/migrations/`):
   ```bash
   gh run list --branch <target> --workflow Migrate --limit 1 --json headSha,status,conclusion,url,createdAt
   ```
   If a run exists for this head, report its result. For **prod** it waits for the owner's approval in the `prod` Environment: give the user the run URL and tell them to approve it in GitHub (Actions -> run -> Review deployments). Never approve it yourself.

8. **Gate (after desa only)**: report the desa results (SHAs, version id, smoke, CI, Migrate) and STOP. Ask the user: "desa verified. Promote `origin/desa` to prod?" Wait for an explicit yes in a user message. Then run steps 1-7 with `target=prod`, `source=origin/desa`, `worker=zenara-website`.

## Report

Per stage: source/target SHAs, new version id, deployed at 100% (yes/no), smoke PASS/FAIL, CI conclusion, Migrate result/URL. Then remind: update `docs/11-mvp-status.md` (and `docs/09-open-questions.md` if infra changed) per CLAUDE.md.

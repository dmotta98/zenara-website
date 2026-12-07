// Environment audit: node scripts/env-audit.mjs
// Reports NAMES, presence, lengths and derived Supabase refs only. It never
// prints a secret or variable value. Read-only: it calls `wrangler ... list/
// view/status` and `gh ... list`, and loads local env files only inside a
// child `node --env-file` process that emits lengths and derived refs.
// Exit 0 = everything expected is present and refs match, 1 = findings.
// Optional: --env-dir <dir> looks for the local env files in <dir> only.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { registry } from "./lib/environments.mjs";
import { compareNames, envFileFindings, latestVersionId } from "./lib/env-audit.mjs";

// Expected sets: docs/07-tech-architecture.md (runtime secrets) and
// .github/workflows/{keepalive,migrate}.yml (GitHub secrets/vars).
const RUNTIME_SECRETS = [
  "SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
  "CALCOM_WEBHOOK_SECRET",
  "RESEND_API_KEY",
  "CONTACT_INBOX_EMAIL",
  "KEEPALIVE_SECRET",
];
const RUNTIME_UNSET = { TURNSTILE_SECRET_KEY: "until Unit 4b" };
const REPO_SECRETS = ["KEEPALIVE_SECRET_DESA", "KEEPALIVE_SECRET_PROD", "SITE_URL_DESA", "SITE_URL_PROD"];
const ENV_SECRETS = { desa: ["SUPABASE_DB_URL"], prod: ["SUPABASE_DB_URL"] };
const ENV_VARS = { desa: [], prod: ["BACKUP_AGE_RECIPIENT"] };
const LOCAL_FILES = { prod: ".env.local", desa: ".env.desa.local" };

// Run every tool from the repo root so `npx wrangler` resolves the local
// install instead of downloading one.
const repoRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const envDirFlag = process.argv.indexOf("--env-dir");
const envDir = envDirFlag > -1 ? process.argv[envDirFlag + 1] : null;

const TIMEOUT_MS = 120_000;
let problems = 0;

function run(cmd, args, opts = {}) {
  try {
    return {
      out: execFileSync(cmd, args, {
        cwd: repoRoot,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
        timeout: TIMEOUT_MS,
        ...opts,
      }),
    };
  } catch (error) {
    const timedOut = error.code === "ETIMEDOUT" || error.signal === "SIGTERM";
    const stderr = timedOut
      ? `timed out after ${TIMEOUT_MS / 1000}s`
      : (String(error.stderr ?? error.message ?? "").trim().split("\n").filter(Boolean)[0] ?? `exit ${error.status}`);
    return { error: `${cmd} ${args.slice(0, 3).join(" ")}: ${stderr.slice(0, 200)}` };
  }
}

function runJson(cmd, args) {
  const res = run(cmd, args);
  if (res.error) return res;
  try {
    return { json: JSON.parse(res.out) };
  } catch {
    return { error: `${cmd} ${args.slice(0, 3).join(" ")}: unparseable output` };
  }
}

function printRows(title, rows) {
  console.log(`\n${title}`);
  for (const { name, status } of rows) {
    if (status === "MISSING" || status.startsWith("SET (expected unset")) problems++;
    console.log(`  ${status.padEnd(8)}  ${name}`);
  }
}

function fail(title, message) {
  problems++;
  console.log(`\n${title}\n  ERROR     ${message}`);
}

// --- Cloudflare Workers -----------------------------------------------------
for (const [env, { workerName }] of Object.entries(registry)) {
  const title = `Worker ${workerName} (${env})`;
  const secrets = runJson("npx", ["wrangler", "secret", "list", "--name", workerName, "--format", "json"]);
  if (secrets.error) {
    fail(`${title}: runtime secrets`, secrets.error);
  } else {
    printRows(
      `${title}: runtime secrets (${secrets.json.map((s) => `${s.name}:${s.type}`).join(", ") || "none"})`,
      compareNames(RUNTIME_SECRETS, secrets.json.map((s) => s.name), RUNTIME_UNSET),
    );
  }

  const status = runJson("npx", ["wrangler", "deployments", "status", "--name", workerName, "--json"]);
  const versions = runJson("npx", ["wrangler", "versions", "list", "--name", workerName, "--json"]);
  if (status.error || versions.error) {
    fail(`${title}: versions`, status.error ?? versions.error);
    continue;
  }
  const deployed = status.json.versions ?? [];
  const deployedIds = deployed.map((v) => `${v.version_id}@${v.percentage}%`).join(", ");
  const latest = latestVersionId(versions.json);
  const latestLive = deployed.some((v) => v.version_id === latest && v.percentage === 100);
  console.log(`\n${title}: versions`);
  console.log(`  deployed  ${deployedIds || "(none)"}`);
  console.log(`  latest    ${latest ?? "(none)"} ${latestLive ? "(deployed at 100%)" : "(NOT deployed at 100%: undeployed version, e.g. a dashboard secret edit)"}`);
  if (!latestLive) problems++;

  const main = deployed.find((v) => v.percentage === 100) ?? deployed[0];
  if (main) {
    const view = runJson("npx", ["wrangler", "versions", "view", main.version_id, "--name", workerName, "--json"]);
    if (view.error) {
      fail(`${title}: bindings`, view.error);
    } else {
      const bindings = view.json.resources?.bindings ?? [];
      const plain = bindings.filter((b) => b.type === "plain_text").map((b) => b.name);
      console.log(`  plain_text bindings (names only): ${plain.join(", ") || "none"}`);
      const misplaced = plain.filter((n) => RUNTIME_SECRETS.includes(n));
      if (misplaced.length) {
        problems++;
        console.log(`  WARN      ${misplaced.join(", ")} set as plain text: will be wiped by the next Workers Builds deploy; make it type Secret`);
      }
    }
  }
}

// --- GitHub -----------------------------------------------------------------
const repoSecrets = runJson("gh", ["secret", "list", "--json", "name"]);
if (repoSecrets.error) fail("GitHub repo secrets", repoSecrets.error);
else printRows("GitHub repo secrets", compareNames(REPO_SECRETS, repoSecrets.json.map((s) => s.name)));

for (const env of Object.keys(registry)) {
  const s = runJson("gh", ["secret", "list", "--env", env, "--json", "name"]);
  if (s.error) fail(`GitHub Environment ${env}: secrets`, s.error);
  else printRows(`GitHub Environment ${env}: secrets`, compareNames(ENV_SECRETS[env], s.json.map((x) => x.name)));
  const v = runJson("gh", ["variable", "list", "--env", env, "--json", "name"]);
  if (v.error) fail(`GitHub Environment ${env}: variables`, v.error);
  else printRows(`GitHub Environment ${env}: variables`, compareNames(ENV_VARS[env], v.json.map((x) => x.name)));
}

// --- Local env files ----------------------------------------------------------
// Env files usually live in the main checkout, not in worktrees.
const common = run("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"]);
const roots = envDir ? [envDir] : [...new Set([repoRoot, common.out ? dirname(common.out.trim()) : null].filter(Boolean))];
const helpers = pathToFileURL(join(repoRoot, "scripts/lib/env-audit.mjs")).href;
const registryUrl = pathToFileURL(join(repoRoot, "scripts/lib/environments.mjs")).href;
// Runs inside `node --env-file`; prints only lengths and derived refs.
const probe = `
import { describeKey } from ${JSON.stringify(helpers)};
import { refFromSupabaseUrl } from ${JSON.stringify(registryUrl)};
const out = {};
for (const [k, v] of Object.entries(process.env)) {
  if (k === "PATH" || k.startsWith("__CF")) continue;
  const f = { length: v.length };
  if (/SUPABASE_URL$/.test(k)) f.ref = refFromSupabaseUrl(v);
  if (/^(SUPABASE_SERVICE_ROLE_KEY|NEXT_PUBLIC_SUPABASE_ANON_KEY)$/.test(k) && v) f.key = describeKey(v);
  if (k === "SUPABASE_DB_URL" && v) {
    const m = /postgres\\.([a-z0-9]{20})[:@]/.exec(v) ?? /db\\.([a-z0-9]{20})\\.supabase\\.co/.exec(v);
    f.key = { kind: "db_url", ref: m ? m[1] : null };
  }
  out[k] = f;
}
console.log(JSON.stringify(out));
`;

for (const [env, file] of Object.entries(LOCAL_FILES)) {
  const path = roots.map((r) => join(r, file)).find((p) => existsSync(p));
  console.log(`\nLocal ${file} (${env})`);
  if (!path) {
    console.log(`  absent    (looked in ${roots.join(", ")})`);
    continue;
  }
  const res = run(process.execPath, [`--env-file=${path}`, "--input-type=module", "-e", probe], {
    env: { PATH: process.env.PATH },
  });
  let facts;
  try {
    facts = JSON.parse(res.out ?? "");
  } catch {
    fail(`Local ${file}`, res.error ?? "could not load file");
    continue;
  }
  for (const [name, f] of Object.entries(facts).sort(([a], [b]) => a.localeCompare(b))) {
    const extra = [
      "ref" in f ? `ref=${f.ref ?? "?"}` : "",
      f.key ? `${f.key.kind}${f.key.ref ? ` ref=${f.key.ref}` : ""}` : "",
    ].filter(Boolean).join(" ");
    console.log(`  ${(f.length ? `len ${f.length}` : "EMPTY").padEnd(8)}  ${name}${extra ? `  (${extra})` : ""}`);
  }
  for (const finding of envFileFindings(env, facts, registry)) {
    problems++;
    console.log(`  MISMATCH  ${finding}`);
  }
}

console.log(`\nenv-audit: ${problems === 0 ? "OK" : `${problems} problem(s)`}`);
process.exit(problems === 0 ? 0 : 1);

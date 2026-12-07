// Post-deploy smoke check: node scripts/smoke-env.mjs <desa|prod>
// Read-only HTTP checks against the env's Worker URL from the registry.
// Exit 0 = all checks passed, 1 = at least one failed, 2 = bad usage.
import { registry } from "./lib/environments.mjs";
import { runSmoke } from "./lib/smoke.mjs";

const env = process.argv[2];
if (!env || !registry[env]) {
  console.error(`usage: node scripts/smoke-env.mjs <${Object.keys(registry).join("|")}>`);
  process.exit(2);
}

const timedFetch = (url, init) => fetch(url, { ...init, signal: AbortSignal.timeout(20_000) });
const { ok, passes, failures } = await runSmoke(env, { registry, fetch: timedFetch });
console.log(`smoke ${env} (${registry[env].siteUrl})`);
for (const line of passes) console.log(`  OK   ${line}`);
for (const line of failures) console.log(`  FAIL ${line}`);
console.log(ok ? `smoke ${env}: PASS` : `smoke ${env}: FAIL (${failures.length})`);
process.exit(ok ? 0 : 1);

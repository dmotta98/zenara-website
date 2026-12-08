// Build guard CLI: fails the build before anything ships if the build
// variables mix environments. Reads NEXT_PUBLIC_APP_ENV from process.env
// (not CLI args). See docs/07-tech-architecture.md.
import { registry } from "./lib/environments.mjs";
import { assertBuildEnv, verifyAnonKeyAgainstProject } from "./lib/env-guard.mjs";

try {
  const { env, ref } = assertBuildEnv(process.env, registry);
  await verifyAnonKeyAgainstProject(process.env);
  console.log(`env-guard: ${env} -> ${ref} OK`);
} catch (error) {
  console.error(`env-guard: FAIL ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}

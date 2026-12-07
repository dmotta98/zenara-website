import { refFromSupabaseUrl } from "./environments.mjs";

/**
 * Decode the payload of a JWT without verifying its signature.
 * @param {string} token three dot-separated base64url parts
 * @returns {Record<string, unknown> | null} the payload, or null if undecodable
 */
function decodeJwtPayload(token) {
  try {
    const part = token.split(".")[1];
    const payload = JSON.parse(Buffer.from(part, "base64url").toString("utf8"));
    return payload && typeof payload === "object" ? payload : null;
  } catch {
    return null;
  }
}

/**
 * Build-time guard against mixing up environments. Throws a single-line Error
 * describing the first failed check; returns `{ env, ref }` on success.
 *
 * Checks, in order:
 * 1. NEXT_PUBLIC_APP_ENV is a registry key.
 * 2. NEXT_PUBLIC_SUPABASE_URL ref equals the registry ref for that env.
 * 3. NEXT_PUBLIC_SUPABASE_ANON_KEY: a legacy JWT must carry the same `ref`
 *    claim (signature not verified); a new-format `sb_publishable_` key has no
 *    ref, so only the URL check applies; any other shape fails.
 * 4. WORKERS_CI_BRANCH, when present and non-empty, equals the env.
 *
 * @param {Record<string, string | undefined>} env process.env-like object
 * @param {Record<string, { supabaseRef: string }>} registry environment registry
 * @returns {{ env: string, ref: string }}
 */
export function assertBuildEnv(env, registry) {
  const appEnv = env.NEXT_PUBLIC_APP_ENV;
  if (!appEnv || !Object.hasOwn(registry, appEnv)) {
    throw new Error(
      `NEXT_PUBLIC_APP_ENV must be one of ${Object.keys(registry).join(", ")} (got ${appEnv ? `"${appEnv}"` : "nothing"})`,
    );
  }
  const expectedRef = registry[appEnv].supabaseRef;

  const urlRef = refFromSupabaseUrl(env.NEXT_PUBLIC_SUPABASE_URL);
  if (urlRef !== expectedRef) {
    throw new Error(
      `NEXT_PUBLIC_SUPABASE_URL ref ${urlRef ?? "(missing or invalid)"} does not match ${appEnv} (expected ${expectedRef})`,
    );
  }

  const key = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!key) throw new Error("NEXT_PUBLIC_SUPABASE_ANON_KEY (anon key) is missing");
  if (key.split(".").length === 3) {
    const keyRef = decodeJwtPayload(key)?.ref;
    if (keyRef !== expectedRef) {
      throw new Error(
        `anon key JWT ref ${typeof keyRef === "string" ? keyRef : "(missing or undecodable)"} does not match ${appEnv} (expected ${expectedRef})`,
      );
    }
  } else if (!key.startsWith("sb_publishable_")) {
    throw new Error("anon key is neither a JWT nor an sb_publishable_ key");
  }

  const branch = env.WORKERS_CI_BRANCH;
  if (branch && branch !== appEnv) {
    throw new Error(`build branch "${branch}" does not match NEXT_PUBLIC_APP_ENV "${appEnv}"`);
  }

  return { env: appEnv, ref: expectedRef };
}

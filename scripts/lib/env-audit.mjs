/**
 * Pure helpers for scripts/env-audit.mjs. Everything here works on names,
 * lengths and derived non-secret facts (Supabase project ref, key kind).
 * Nothing returned by these functions may contain a secret value.
 */

/**
 * Classify a Supabase API key and derive its project ref when the key format
 * carries one (legacy JWT `ref` claim). Never returns any part of the key.
 * @param {string} key
 * @returns {{ kind: "jwt", ref: string | null, role: string | null } | { kind: "sb_secret" | "sb_publishable" | "unknown", ref: null }}
 */
export function describeKey(key) {
  if (typeof key !== "string") return { kind: "unknown", ref: null };
  if (key.startsWith("sb_secret_")) return { kind: "sb_secret", ref: null };
  if (key.startsWith("sb_publishable_")) return { kind: "sb_publishable", ref: null };
  const parts = key.split(".");
  if (parts.length === 3) {
    try {
      const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
      if (payload && typeof payload === "object") {
        return {
          kind: "jwt",
          ref: typeof payload.ref === "string" ? payload.ref : null,
          role: typeof payload.role === "string" ? payload.role : null,
        };
      }
    } catch {
      // fall through
    }
  }
  return { kind: "unknown", ref: null };
}

/**
 * @param {string[]} expected names that must be present
 * @param {string[]} present names actually present
 * @param {Record<string, string>} [intentionallyUnset] name -> reason it should stay unset
 * @returns {{ name: string, status: string }[]} sorted by name
 */
export function compareNames(expected, present, intentionallyUnset = {}) {
  const have = new Set(present);
  const names = new Set([...expected, ...present, ...Object.keys(intentionallyUnset)]);
  return [...names].sort().map((name) => {
    if (name in intentionallyUnset) {
      const why = intentionallyUnset[name];
      return { name, status: have.has(name) ? `SET (expected unset: ${why})` : `OK (unset: ${why})` };
    }
    if (expected.includes(name)) return { name, status: have.has(name) ? "OK" : "MISSING" };
    return { name, status: "EXTRA" };
  });
}

/**
 * @param {{ id: string, metadata?: { created_on?: string } }[]} versions
 * @returns {string | null}
 */
export function latestVersionId(versions) {
  let best = null;
  for (const v of versions) {
    const t = Date.parse(v.metadata?.created_on ?? "");
    if (Number.isNaN(t)) continue;
    if (!best || t > best.t) best = { id: v.id, t };
  }
  return best ? best.id : null;
}

/**
 * Flag derived refs in an env file that don't belong to `env`.
 * @param {string} env
 * @param {Record<string, { length: number, ref?: string | null, key?: { kind: string, ref: string | null } }>} facts
 * @param {Record<string, { supabaseRef: string }>} registry
 * @returns {string[]}
 */
export function envFileFindings(env, facts, registry) {
  const expectedRef = registry[env].supabaseRef;
  const findings = [];
  for (const [name, fact] of Object.entries(facts)) {
    if ("ref" in fact && fact.length > 0) {
      if (!fact.ref) findings.push(`${name} is set but not a Supabase project URL`);
      else if (fact.ref !== expectedRef) findings.push(`${name} points at ${fact.ref}, expected ${expectedRef} (${env})`);
    }
    if (fact.key?.ref && fact.key.ref !== expectedRef) {
      findings.push(`${name} is a key for ${fact.key.ref}, expected ${expectedRef} (${env})`);
    }
  }
  return findings;
}

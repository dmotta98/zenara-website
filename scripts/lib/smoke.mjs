/**
 * Post-deploy smoke check for one environment's Worker. Pure logic: the
 * caller injects `fetch` and the registry so it can be tested offline.
 * Used by scripts/smoke-env.mjs and the `promote` project skill.
 */

export const PUBLIC_ROUTES = ["/", "/servicios", "/turnos", "/contacto", "/ingresar"];
/** Pages whose HTML (plus referenced chunks) must carry the env's own Supabase ref. */
export const BUNDLE_PAGES = ["/", "/ingresar"];

/**
 * @param {string} html
 * @returns {string[]} unique `/_next/static/chunks/*.js` paths, in order of appearance
 */
export function extractChunkPaths(html) {
  const matches = html.match(/\/_next\/static\/chunks\/[A-Za-z0-9_\-./~%[\]]+?\.js/g) ?? [];
  return [...new Set(matches)];
}

/**
 * @param {string} env
 * @param {{ registry: Record<string, { supabaseRef: string, siteUrl: string }>, fetch: (url: string, init?: RequestInit) => Promise<Response> }} deps
 * @returns {Promise<{ ok: boolean, passes: string[], failures: string[] }>}
 */
export async function runSmoke(env, { registry, fetch }) {
  const target = registry[env];
  if (!target) throw new Error(`unknown env "${env}" (expected one of: ${Object.keys(registry).join(", ")})`);
  const others = Object.entries(registry).filter(([name]) => name !== env);
  const base = target.siteUrl.replace(/\/$/, "");
  const passes = [];
  const failures = [];
  const check = (cond, msg) => (cond ? passes : failures).push(msg);

  async function get(path, init = {}) {
    try {
      return await fetch(`${base}${path}`, { redirect: "manual", ...init });
    } catch (error) {
      failures.push(`${path}: request failed (${error instanceof Error ? error.message : String(error)})`);
      return null;
    }
  }

  const pageHtml = {};
  for (const path of PUBLIC_ROUTES) {
    const res = await get(path);
    if (!res) continue;
    check(res.status === 200, `${path} -> ${res.status} (expected 200)`);
    if (BUNDLE_PAGES.includes(path)) pageHtml[path] = await res.text();
  }

  const portal = await get("/portal");
  if (portal) {
    const location = portal.headers.get("location") ?? "";
    let pathname = "";
    try {
      pathname = new URL(location, base).pathname;
    } catch {
      pathname = "";
    }
    check(
      portal.status === 307 && pathname === "/ingresar",
      `/portal -> ${portal.status} location=${location || "(none)"} (expected 307 to /ingresar)`,
    );
  }

  const keepalive = await get("/api/keepalive");
  if (keepalive) check(keepalive.status === 401, `/api/keepalive without secret -> ${keepalive.status} (expected 401)`);

  const chunkPaths = [...new Set(Object.values(pageHtml).flatMap(extractChunkPaths))];
  const bodies = [...Object.values(pageHtml)];
  for (const path of chunkPaths) {
    const res = await get(path);
    if (!res) continue;
    if (res.status !== 200) {
      failures.push(`${path} -> ${res.status} (expected 200)`);
      continue;
    }
    bodies.push(await res.text());
  }
  const bundle = bodies.join("\n");
  const scanned = `${Object.keys(pageHtml).length} pages + ${chunkPaths.length} chunks`;
  check(bundle.includes(target.supabaseRef), `own Supabase ref ${target.supabaseRef} ${bundle.includes(target.supabaseRef) ? "found" : "not found"} in ${scanned}`);
  for (const [name, other] of others) {
    const leaked = bundle.includes(other.supabaseRef);
    check(!leaked, `${name} Supabase ref ${other.supabaseRef} ${leaked ? "found" : "absent"} in ${scanned}`);
  }

  return { ok: failures.length === 0, passes, failures };
}

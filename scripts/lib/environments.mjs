/**
 * Environment registry: single source of truth for which Supabase project
 * ref, Cloudflare Worker and public site URL belong to which environment. Refs are public
 * (they appear in the anon key and project URL), so committing them is safe.
 * See docs/07-tech-architecture.md.
 */
export const registry = {
  prod: {
    supabaseRef: "dtknnvtljxurtdsqpykj",
    workerName: "zenara-website",
    siteUrl: "https://zenara-website.mottadie-go.workers.dev",
  },
  desa: {
    supabaseRef: "ndymelzwvucjbwdmfwhq",
    workerName: "zenara-website-desa",
    siteUrl: "https://zenara-website-desa.mottadie-go.workers.dev",
  },
};

/**
 * Extract the Supabase project ref from a project URL such as
 * `https://<ref>.supabase.co`.
 * @param {string | undefined} url
 * @returns {string | null} the ref, or null if the URL is not a valid project URL
 */
export function refFromSupabaseUrl(url) {
  if (typeof url !== "string") return null;
  const match = /^https:\/\/([a-z0-9]+)\.supabase\.co\/?$/.exec(url.trim());
  return match ? match[1] : null;
}

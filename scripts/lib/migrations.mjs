/**
 * Pure migration helpers (no side effects on import). The CLI in
 * scripts/migrate.mjs wires these to pg, fs and process.exit.
 * See openspec/changes/archive/2026-12-08-desa-prod-environments/design.md section 4.
 */

/**
 * Extract the Supabase project ref from a Postgres connection string.
 * Supports the pooler form (`postgres.<ref>` user) and the direct form
 * (`db.<ref>.supabase.co` host).
 * @param {string | undefined} url
 * @returns {string | null}
 */
export function refFromDbUrl(url) {
  if (typeof url !== "string") return null;
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  const user = /^postgres\.([a-z0-9]+)$/.exec(decodeURIComponent(parsed.username));
  if (user) return user[1];
  const host = /^db\.([a-z0-9]+)\.supabase\.co$/.exec(parsed.hostname);
  return host ? host[1] : null;
}

/**
 * Resolve and validate the migration target. The DB URL's project ref must
 * match the registry entry for MIGRATE_ENV, so a desa run can never hit prod.
 * @param {{ SUPABASE_DB_URL?: string, MIGRATE_ENV?: string }} input
 * @param {Record<string, { supabaseRef: string }>} registry
 * @returns {{ dbUrl: string, env: string }}
 */
export function resolveTarget(input, registry) {
  const { SUPABASE_DB_URL: dbUrl, MIGRATE_ENV: env } = input;
  if (!env || !Object.hasOwn(registry, env)) {
    throw new Error(`MIGRATE_ENV must be one of: ${Object.keys(registry).join(", ")}`);
  }
  if (!dbUrl) {
    throw new Error("SUPABASE_DB_URL is not set. Provide the DB URL for the target environment.");
  }
  const ref = refFromDbUrl(dbUrl);
  if (ref !== registry[env].supabaseRef) {
    throw new Error(
      `SUPABASE_DB_URL project ref (${ref ?? "unknown"}) does not match MIGRATE_ENV=${env}`,
    );
  }
  return { dbUrl, env };
}

/**
 * pg client config that verifies the server certificate (chain + hostname) against
 * the Supabase root CA. SSL params in the URL are rejected: pg merges them over the
 * `ssl` option, which could silently weaken or replace verification.
 * @param {string} dbUrl
 * @param {string} ca PEM of the trusted root CA
 */
export function pgClientConfig(dbUrl, ca) {
  if (!ca) throw new Error("Supabase root CA is empty; cannot verify the database certificate");
  const sslParams = [...new URL(dbUrl).searchParams.keys()].filter((k) => k.startsWith("ssl"));
  if (sslParams.length > 0) {
    throw new Error(`SUPABASE_DB_URL: remove ${sslParams.join(", ")}; TLS verification is configured in code`);
  }
  return { connectionString: dbUrl, ssl: { ca, rejectUnauthorized: true } };
}

/**
 * @param {string[]} names directory entries
 * @returns {string[]} `.sql` files in lexical order
 */
export function selectMigrationFiles(names) {
  return names.filter((f) => f.endsWith(".sql")).sort();
}

/**
 * @param {string[]} files ordered migration files
 * @param {Set<string>} applied names already in `_migrations`
 * @returns {string[]} pending files
 */
export function planMigrations(files, applied) {
  return files.filter((f) => !applied.has(f));
}

/**
 * Apply each pending file in its own transaction; roll back and rethrow on failure.
 * @param {{ query: (sql: string, params?: unknown[]) => Promise<unknown> }} client
 * @param {string[]} pending
 * @param {(file: string) => string} readSql
 * @param {(msg: string) => void} log
 */
export async function applyMigrations(client, pending, readSql, log) {
  for (const file of pending) {
    log(`applying: ${file}`);
    await client.query("begin");
    try {
      await client.query(readSql(file));
      await client.query("insert into _migrations (name) values ($1)", [file]);
      await client.query("commit");
      log(`applied: ${file}`);
    } catch (error) {
      await client.query("rollback");
      throw error;
    }
  }
}

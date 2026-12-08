// Migration CLI: applies supabase/migrations/*.sql in order, once each.
// Requires MIGRATE_ENV (desa | prod) and SUPABASE_DB_URL whose project ref matches
// that env (see scripts/lib/environments.mjs). Logic lives in scripts/lib/migrations.mjs.
// Not used by the deployed app: it talks to Supabase over REST, not raw Postgres.
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import pg from "pg";
import { registry } from "./lib/environments.mjs";
import {
  applyMigrations,
  pgClientConfig,
  planMigrations,
  resolveTarget,
  selectMigrationFiles,
} from "./lib/migrations.mjs";

const supabaseDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "supabase");
const migrationsDir = path.join(supabaseDir, "migrations");
// Supabase root CA (public cert, official download linked from Supabase docs:
// https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt).
const caPath = path.join(supabaseDir, "certs", "supabase-root-ca.crt");

async function main() {
  const { dbUrl, env } = resolveTarget(process.env, registry);
  console.log(`migrating: ${env}`);
  const files = selectMigrationFiles(readdirSync(migrationsDir));
  const client = new pg.Client(pgClientConfig(dbUrl, readFileSync(caPath, "utf8")));
  await client.connect();
  try {
    // RLS on from the start so the ledger is never exposed via the REST API (see 0005).
    await client.query(
      `create table if not exists _migrations (name text primary key, applied_at timestamptz not null default now());
       alter table _migrations enable row level security;
       revoke all on table _migrations from anon, authenticated;`,
    );
    const { rows } = await client.query("select name from _migrations");
    const pending = planMigrations(files, new Set(rows.map((r) => r.name)));
    if (pending.length === 0) console.log("nothing to apply");
    await applyMigrations(client, pending, (f) => readFileSync(path.join(migrationsDir, f), "utf8"), console.log);
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

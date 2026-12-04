-- Locks down the _migrations bookkeeping table used by scripts/migrate.mjs.
--
-- migrate.mjs creates _migrations in the public schema, and Supabase exposes
-- every public table through its REST API. With RLS off and Supabase's default
-- grants, anyone holding the public anon key (shipped to every browser) could
-- read, insert, delete or truncate rows. That would let them mark a future
-- migration (e.g. a security fix) as already applied so it's silently skipped,
-- or empty the table so the next run re-applies 0001+ and fails, blocking all
-- future migrations.
--
-- Fix: enable RLS with no policies (deny-by-default for API roles) and revoke
-- every privilege from anon/authenticated. migrate.mjs connects as the table
-- owner, which bypasses RLS, so it keeps working unchanged.

alter table _migrations enable row level security;

revoke all on table _migrations from anon, authenticated;

/**
 * Inserts a row into Supabase's `keepalive_pings` table via the REST API.
 * Plain `fetch`, no SDK — keeps this callable from any runtime context.
 * See docs/07-tech-architecture.md ("free-tier pause" risk) and
 * supabase/migrations/0001_mvp_schema.sql.
 */
export async function pingSupabaseKeepAlive(supabaseUrl: string, serviceRoleKey: string): Promise<void> {
  const res = await fetch(`${supabaseUrl}/rest/v1/keepalive_pings`, {
    method: "POST",
    headers: {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    },
    body: JSON.stringify({}),
  });

  if (!res.ok) {
    throw new Error(`Keep-alive ping failed: ${res.status} ${await res.text()}`);
  }
}

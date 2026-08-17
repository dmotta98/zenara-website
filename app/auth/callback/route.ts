import { NextResponse } from "next/server";
import { getSupabaseSessionClient } from "@/lib/supabase/server-session";
import { getSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Where the magic link from /ingresar lands. Exchanges the PKCE `code` for a
 * session (writing the session cookie via the session client), then makes
 * sure there's a `clients` row linked to this auth user before sending them on.
 */
// Always dynamic, same reasoning as app/portal/page.tsx — this reads a
// one-time `code` from the incoming request and writes a session cookie, it
// must run per-request and must never be evaluated during `next build`.
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next") ?? "/portal";

  if (!code) {
    return NextResponse.redirect(new URL("/ingresar?error=missing_code", url.origin));
  }

  const supabase = await getSupabaseSessionClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error || !data.user) {
    console.error("Failed to exchange Supabase auth code for a session", error);
    return NextResponse.redirect(new URL("/ingresar?error=invalid_link", url.origin));
  }

  try {
    await linkOrCreateClient(data.user.id, data.user.email ?? null);
  } catch (linkError) {
    // Don't block the login on this — worst case the /portal page shows an
    // empty profile once, and the next request retries the link. Losing the
    // session here would be a worse failure mode than a not-yet-linked row.
    console.error("Failed to link/create clients row for auth user", data.user.id, linkError);
  }

  return NextResponse.redirect(new URL(next, url.origin));
}

/**
 * Uses the ADMIN (service-role) client, not the caller's session client — at
 * this point the clients row may not have auth_user_id set yet (or may not
 * exist at all), so it can't satisfy the `clients_update_own` RLS policy
 * (auth.uid() = auth_user_id) which requires the link to already exist. This
 * is the one deliberate exception to "clients act under their own RLS
 * session" — see supabase/migrations/0002_client_auth.sql.
 */
async function linkOrCreateClient(authUserId: string, email: string | null) {
  const admin = getSupabaseServerClient();

  const { data: existingByAuthId } = await admin
    .from("clients")
    .select("id")
    .eq("auth_user_id", authUserId)
    .maybeSingle();
  if (existingByAuthId) return; // already linked, e.g. a repeat login

  if (email) {
    // A clients row may already exist from a Cal.com booking or the contact
    // form with this email, just not linked to an account yet — link it
    // instead of creating a duplicate.
    const { data: existingByEmail } = await admin
      .from("clients")
      .select("id")
      .eq("email", email)
      .is("auth_user_id", null)
      .maybeSingle();

    if (existingByEmail) {
      await admin.from("clients").update({ auth_user_id: authUserId }).eq("id", existingByEmail.id);
      return;
    }
  }

  // First time we've ever seen this person. full_name is NOT NULL in the
  // schema and the magic link flow only ever collects an email — the
  // /portal page should prompt them to fill in their real name.
  await admin.from("clients").insert({
    auth_user_id: authUserId,
    full_name: email ?? "Cliente Zenara",
    email,
    source: "portal",
  });
}

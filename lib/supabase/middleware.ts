import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Refreshes the Supabase session cookie on every request (standard @supabase/ssr
 * pattern for the App Router) and gates /portal behind an active session.
 * Wired up from middleware.ts at the repo root.
 */
export async function updateSession(request: NextRequest) {
  // Salvage a magic-link `code` that lands on a path other than
  // /auth/callback — e.g. Supabase falling back to its configured Site URL
  // (project dashboard → Authentication → URL Configuration) instead of the
  // emailRedirectTo we send, if that exact URL isn't in the Redirect URLs
  // allow-list yet. Without this, the code just sits unused in the address
  // bar and the user never gets signed in.
  if (request.nextUrl.pathname !== "/auth/callback" && request.nextUrl.searchParams.has("code")) {
    const redirectUrl = request.nextUrl.clone();
    const code = redirectUrl.searchParams.get("code");
    redirectUrl.pathname = "/auth/callback";
    redirectUrl.search = "";
    if (code) redirectUrl.searchParams.set("code", code);
    return NextResponse.redirect(redirectUrl);
  }

  let response = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Degrade gracefully instead of crashing every request if the env vars aren't
  // set yet (matches the pattern used by the rest of the app — see lib/turnstile.ts).
  if (!url || !anonKey) {
    return response;
  }

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && request.nextUrl.pathname.startsWith("/portal")) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/ingresar";
    redirectUrl.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(redirectUrl);
  }

  return response;
}

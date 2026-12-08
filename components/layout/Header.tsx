import { HeaderNav } from "@/components/layout/HeaderNav";
import { Logo } from "@/components/ui/Logo";
import { getSupabaseSessionClient } from "@/lib/supabase/server-session";

async function getCurrentUser() {
  try {
    const supabase = await getSupabaseSessionClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return user;
  } catch {
    // NEXT_PUBLIC_SUPABASE_URL/ANON_KEY not set yet (e.g. local dev before
    // they're configured) — degrade to a logged-out nav instead of crashing
    // every page, same pattern as lib/turnstile.ts.
    return null;
  }
}

// Server Component: only this layer can read the session (cookies() is
// server-only). Everything visual — including the active-link highlight,
// which needs usePathname() — lives in the client component below.
export default async function Header() {
  const user = await getCurrentUser();
  return <HeaderNav isLoggedIn={!!user} logo={<Logo />} />;
}

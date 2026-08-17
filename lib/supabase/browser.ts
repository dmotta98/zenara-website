"use client";

import { createBrowserClient } from "@supabase/ssr";

/**
 * Browser-side Supabase client, scoped to the signed-in user's session
 * (anon key + Row Level Security — never the service role key). Use from
 * Client Components only. See lib/supabase/server.ts for the admin client
 * (service role, server-only) used by the Cal.com/contact webhooks.
 */
export function getSupabaseBrowserClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      "Supabase public env vars missing: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (see .env.example)."
    );
  }

  return createBrowserClient(url, anonKey);
}

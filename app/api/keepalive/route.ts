import { NextResponse } from "next/server";
import { pingSupabaseKeepAlive } from "@/lib/keepalive";

export const runtime = "edge";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const secret = url.searchParams.get("secret") ?? request.headers.get("x-keepalive-secret");

  if (!process.env.KEEPALIVE_SECRET || secret !== process.env.KEEPALIVE_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) {
    return NextResponse.json({ error: "Supabase env vars missing" }, { status: 500 });
  }

  try {
    await pingSupabaseKeepAlive(supabaseUrl, serviceRoleKey);
    return NextResponse.json({ ok: true, pingedAt: new Date().toISOString() });
  } catch (error) {
    console.error("Keep-alive ping failed", error);
    return NextResponse.json({ error: "Ping failed" }, { status: 500 });
  }
}

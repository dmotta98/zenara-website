import { NextResponse } from "next/server";
import { Resend } from "resend";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { verifyTurnstile } from "@/lib/turnstile";

export const runtime = "edge";

type ContactPayload = {
  name?: string;
  email?: string;
  message?: string;
  turnstileToken?: string;
};

export async function POST(request: Request) {
  const payload = (await request.json().catch(() => null)) as ContactPayload | null;

  if (!payload?.name?.trim() || !payload?.email?.trim() || !payload?.message?.trim()) {
    return NextResponse.json({ error: "Faltan campos requeridos." }, { status: 400 });
  }

  const isHuman = await verifyTurnstile(payload.turnstileToken ?? null, request.headers.get("cf-connecting-ip") ?? undefined);
  if (!isHuman) {
    return NextResponse.json({ error: "No pudimos verificar que sos una persona." }, { status: 400 });
  }

  const name = payload.name.trim();
  const email = payload.email.trim();
  const message = payload.message.trim();

  // Save first — losing a message from the DB is worse than a delayed/failed email.
  try {
    const supabase = getSupabaseServerClient();
    await supabase.from("contact_messages").insert({ name, email, message });
  } catch (error) {
    console.error("Failed to save contact_messages row", error);
  }

  const resendApiKey = process.env.RESEND_API_KEY;
  if (resendApiKey) {
    try {
      const resend = new Resend(resendApiKey);
      await resend.emails.send({
        from: "Zenara <web@zenara.uy>",
        to: process.env.CONTACT_INBOX_EMAIL ?? "hola@zenara.uy",
        replyTo: email,
        subject: `Nuevo mensaje de contacto — ${name}`,
        text: `De: ${name} <${email}>\n\n${message}`,
      });
    } catch (error) {
      console.error("Failed to send contact email", error);
      return NextResponse.json(
        { error: "Guardamos tu mensaje, pero el email de aviso falló. Te contactaremos igual." },
        { status: 202 }
      );
    }
  }

  return NextResponse.json({ ok: true });
}

import type { Metadata } from "next";
import { LinkButton } from "@/components/ui/Button";
import { PageIntro } from "@/components/layout/PageIntro";
import { TurnosBooking, type DurationLink } from "@/components/turnos/TurnosBooking";
import { contactInfo } from "@/lib/data/contact-info";
import { services } from "@/lib/data/services";
import { getSupabaseSessionClient } from "@/lib/supabase/server-session";

export const metadata: Metadata = {
  title: "Turnos — Zenara",
};

// One Cal.com event type link per session duration, set once the owner's
// Cal.com account/event types exist. See docs/05-booking-integration.md and
// docs/09-open-questions.md.
const calcomLinksByDuration: Record<number, string | undefined> = {
  30: process.env.NEXT_PUBLIC_CALCOM_LINK_30,
  50: process.env.NEXT_PUBLIC_CALCOM_LINK_50,
  80: process.env.NEXT_PUBLIC_CALCOM_LINK_80,
};

// Depends on the caller's own session (to prefill the Cal.com form for a
// signed-in client) — must run per-request, never prerendered/cached.
export const dynamic = "force-dynamic";

async function getPrefillFromSession() {
  try {
    const supabase = await getSupabaseSessionClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return undefined;

    const { data: client } = await supabase
      .from("clients")
      .select("full_name, email")
      .eq("auth_user_id", user.id)
      .maybeSingle();

    if (!client) return undefined;
    return { name: client.full_name || undefined, email: client.email ?? user.email ?? undefined };
  } catch {
    // Not logged in / Supabase public env vars not configured yet — booking
    // still works, it just doesn't prefill. Same degrade pattern as Header.
    return undefined;
  }
}

export default async function TurnosPage() {
  const prefill = await getPrefillFromSession();

  const links: DurationLink[] = services.flatMap((service) => {
    const href = calcomLinksByDuration[service.durationMinutes];
    if (!href) return [];
    const calLink = href.replace(/^https?:\/\/cal\.com\//, "");
    return [{ duration: service.durationMinutes, label: `${service.name} — ${service.durationMinutes} min`, calLink }];
  });

  return (
    <div>
      {links.length > 0 ? <link rel="preconnect" href="https://cal.com" /> : null}
      <PageIntro
        eyebrow="Turnos"
        title="Coordiná tu turno"
        description="Elegí el servicio y el horario que mejor te quede. Si preferís coordinar por mensaje, escribinos por WhatsApp."
        tone="dark"
      />

      <div className="mx-auto max-w-3xl px-6 pt-10 pb-12">
        {links.length > 0 ? (
          <TurnosBooking links={links} prefill={prefill} />
        ) : (
          <div className="overflow-hidden rounded-3xl ring-1 ring-light-brown/20">
            <div className="flex h-64 flex-col items-center justify-center gap-3 bg-beige px-6 text-center">
              <p className="font-medium text-ink">El calendario todavía no está conectado.</p>
              <p className="text-sm text-ink/70">
                Escribinos por WhatsApp mientras tanto y coordinamos tu turno directamente.
              </p>
            </div>
          </div>
        )}

        <LinkButton
          href={contactInfo.whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          variant="secondary"
          className="mt-6"
        >
          Coordinar por WhatsApp →
        </LinkButton>

        <p className="mt-8 text-xs text-ink/70">
          Al reservar, tu nombre y contacto se guardan para gestionar el turno. No se comparten con terceros.
        </p>
      </div>
    </div>
  );
}

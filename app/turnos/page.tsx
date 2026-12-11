import type { Metadata } from "next";
import { LinkButton } from "@/components/ui/Button";
import { PageIntro } from "@/components/layout/PageIntro";
import { TurnosBooking } from "@/components/turnos/TurnosBooking";
import { buildBookingOptions, resolveInitialLocationId } from "@/lib/booking/options";
import { contactInfo } from "@/lib/data/contact-info";
import { services } from "@/lib/data/services";
import { getSupabaseSessionClient } from "@/lib/supabase/server-session";

export const metadata: Metadata = {
  title: "Turnos — Zenara",
};

// One Cal.com event type link per session duration. Each process.env access
// must stay literal so Next.js inlines these build-time NEXT_PUBLIC_* values.
// Per-location links win as soon as any is set; until then the legacy
// per-duration links keep the pre-location behavior. See
// docs/05-booking-integration.md and docs/09-open-questions.md.
const legacyCalcomLinks: Record<number, string | undefined> = {
  30: process.env.NEXT_PUBLIC_CALCOM_LINK_30,
  50: process.env.NEXT_PUBLIC_CALCOM_LINK_50,
  80: process.env.NEXT_PUBLIC_CALCOM_LINK_80,
};

const locationCalcomLinks = {
  carrasco: {
    30: process.env.NEXT_PUBLIC_CALCOM_LINK_CARRASCO_30,
    50: process.env.NEXT_PUBLIC_CALCOM_LINK_CARRASCO_50,
    80: process.env.NEXT_PUBLIC_CALCOM_LINK_CARRASCO_80,
  },
  pocitos: {
    30: process.env.NEXT_PUBLIC_CALCOM_LINK_POCITOS_30,
    50: process.env.NEXT_PUBLIC_CALCOM_LINK_POCITOS_50,
    80: process.env.NEXT_PUBLIC_CALCOM_LINK_POCITOS_80,
  },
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

export default async function TurnosPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [prefill, { sede }] = await Promise.all([getPrefillFromSession(), searchParams]);

  const options = buildBookingOptions({ services, legacyLinks: legacyCalcomLinks, locationLinks: locationCalcomLinks });
  const hasLinks = options.mode === "locations" || options.links.length > 0;
  // ?sede=carrasco|pocitos preselects a location (handy for WhatsApp/Instagram links).
  const initialLocationId = options.mode === "locations" ? resolveInitialLocationId(options.locations, sede) : undefined;

  return (
    <div>
      {hasLinks ? <link rel="preconnect" href="https://cal.com" /> : null}
      <PageIntro
        eyebrow="Turnos"
        title="Coordiná tu turno"
        description={
          options.mode === "locations"
            ? "Elegí la sede, el servicio y el horario que mejor te queden. Si preferís coordinar por mensaje, escribinos por WhatsApp."
            : "Elegí el servicio y el horario que mejor te quede. Si preferís coordinar por mensaje, escribinos por WhatsApp."
        }
        tone="dark"
      />

      <div className="mx-auto max-w-3xl px-6 pt-10 pb-12">
        {hasLinks ? (
          <TurnosBooking options={options} initialLocationId={initialLocationId} prefill={prefill} />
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

        {/* The 2-hour minimum notice itself is configured per event type in
            Cal.com ("Aviso mínimo"), not here; see docs/05-booking-integration.md. */}
        <div className="mt-6 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-4">
          <p className="text-sm text-ink/80">¿Necesitás un turno en menos de 2 horas?</p>
          <LinkButton
            href={contactInfo.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            variant="secondary"
            className="min-h-11"
          >
            Escribinos por WhatsApp →
          </LinkButton>
        </div>

        <p className="mt-8 text-xs text-ink/70">
          Al reservar, tu nombre y contacto se guardan para gestionar el turno. No se comparten con terceros.
        </p>
      </div>
    </div>
  );
}

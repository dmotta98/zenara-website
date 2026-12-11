import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageIntro } from "@/components/layout/PageIntro";
import { Card } from "@/components/ui/Card";
import { ProfileForm } from "@/components/portal/ProfileForm";
import { InitialsAvatar } from "@/components/portal/InitialsAvatar";
import { BookingsList, type PortalBooking } from "@/components/portal/BookingsList";
import { getSupabaseSessionClient } from "@/lib/supabase/server-session";

export const metadata: Metadata = {
  title: "Mi cuenta — Zenara",
};

// Always render per-request: this page depends on the caller's own session
// (cookies) and RLS-scoped data, so it can never be statically prerendered —
// without this, `next build` tries to prerender it anyway and fails if
// NEXT_PUBLIC_SUPABASE_URL/ANON_KEY aren't set in the build environment.
export const dynamic = "force-dynamic";

export default async function PortalPage() {
  const supabase = await getSupabaseSessionClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Defense in depth — middleware.ts already redirects unauthenticated
  // requests to /ingresar before they ever reach this page.
  if (!user) {
    redirect("/ingresar?next=/portal");
  }

  const { data: client, error: clientError } = await supabase
    .from("clients")
    .select("id, full_name, email, phone, birth_date, sex, medical_notes")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  // A query error (e.g. a column that doesn't exist yet because a migration
  // wasn't applied) used to be silently swallowed here — `client` would just
  // come back null, identical to "no row yet", and the profile would render
  // as an empty form with no indication anything was actually wrong. Surface
  // it instead: log server-side for real diagnosis, and show the client a
  // banner instead of a confusingly empty-but-editable profile.
  if (clientError) {
    console.error("Failed to load client profile for /portal", clientError);
  }

  const { data: bookingsData } = client
    ? await supabase
        .from("bookings")
        .select("id, service_name, starts_at, duration_minutes, status")
        .eq("client_id", client.id)
        .order("starts_at", { ascending: false })
    : { data: null };

  const bookings = (bookingsData ?? []) as PortalBooking[];
  const now = Date.now();
  const upcoming = bookings
    .filter((b) => new Date(b.starts_at).getTime() >= now && b.status !== "cancelled")
    .sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime());
  const past = bookings
    .filter((b) => new Date(b.starts_at).getTime() < now || b.status === "cancelled")
    .sort((a, b) => new Date(b.starts_at).getTime() - new Date(a.starts_at).getTime());

  return (
    <div>
      <PageIntro
        eyebrow="Mi cuenta"
        title="Tu perfil"
        description="Tus datos y tus turnos con Zenara."
        tone="dark"
        leading={<InitialsAvatar fullName={client?.full_name} email={client?.email ?? user.email} />}
      />

      <div className="mx-auto max-w-4xl px-6 pt-10 pb-14">
        {clientError ? (
          <p className="mb-6 rounded-xl border border-terracotta/30 bg-terracotta/10 px-4 py-3 text-sm text-terracotta-dark">
            No pudimos cargar tu perfil completo. Si el problema persiste, escribinos por Contacto.
          </p>
        ) : null}

        <div className="grid gap-8 sm:grid-cols-2">
          <Card>
            <h2 className="mb-4 text-lg font-semibold text-ink">Tus datos</h2>
            <ProfileForm
              client={{
                full_name: client?.full_name ?? "",
                email: client?.email ?? user.email ?? null,
                phone: client?.phone ?? null,
                birth_date: client?.birth_date ?? null,
                sex: client?.sex ?? null,
                medical_notes: client?.medical_notes ?? null,
              }}
            />
          </Card>

          <div className="space-y-6">
            <Card>
              <h2 className="mb-4 text-lg font-semibold text-ink">Próximos turnos</h2>
              <BookingsList bookings={upcoming} emptyLabel="No tenés turnos próximos." />
            </Card>
            <Card>
              <h2 className="mb-4 text-lg font-semibold text-ink">Turnos anteriores</h2>
              <BookingsList bookings={past} emptyLabel="Todavía no tenés turnos anteriores." />
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

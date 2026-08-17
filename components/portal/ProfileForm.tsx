"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

type Status = "idle" | "saving" | "saved" | "error";

export function ProfileForm({
  client,
}: {
  client: { full_name: string; email: string | null; phone: string | null };
}) {
  const router = useRouter();
  const [status, setStatus] = useState<Status>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("saving");
    setErrorMessage(null);

    const formData = new FormData(event.currentTarget);
    const fullName = String(formData.get("full_name") ?? "").trim();
    const phone = String(formData.get("phone") ?? "").trim();

    if (!fullName) {
      setStatus("error");
      setErrorMessage("El nombre no puede quedar vacío.");
      return;
    }

    const supabase = getSupabaseBrowserClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setStatus("error");
      setErrorMessage("Tu sesión expiró. Volvé a ingresar desde /ingresar.");
      return;
    }

    // Scoped to full_name/phone only, on purpose — matches what
    // clients_update_own (RLS) and the app layer both expect to change here.
    // Email changes go through Supabase Auth's own flow, not this table.
    const { error } = await supabase
      .from("clients")
      .update({ full_name: fullName, phone: phone || null })
      .eq("auth_user_id", user.id);

    if (error) {
      setStatus("error");
      setErrorMessage("No pudimos guardar los cambios. Probá de nuevo en un momento.");
      return;
    }

    setStatus("saved");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="full_name" className="block text-sm font-medium text-ink">
          Nombre completo
        </label>
        <input
          id="full_name"
          name="full_name"
          type="text"
          defaultValue={client.full_name}
          required
          className="mt-1 w-full rounded-xl border border-light-brown/40 bg-white px-4 py-2 text-ink focus:border-terracotta focus:outline-none focus:ring-2 focus:ring-terracotta/30"
        />
      </div>

      <div>
        <span className="block text-sm font-medium text-ink">Email</span>
        <p className="mt-1 rounded-xl border border-light-brown/20 bg-beige px-4 py-2 text-ink/70">
          {client.email ?? "—"}
        </p>
        <p className="mt-1 text-xs text-ink/50">Para cambiar el email de tu cuenta, escribinos por Contacto.</p>
      </div>

      <div>
        <label htmlFor="phone" className="block text-sm font-medium text-ink">
          Teléfono
        </label>
        <input
          id="phone"
          name="phone"
          type="tel"
          defaultValue={client.phone ?? ""}
          className="mt-1 w-full rounded-xl border border-light-brown/40 bg-white px-4 py-2 text-ink focus:border-terracotta focus:outline-none focus:ring-2 focus:ring-terracotta/30"
        />
      </div>

      {status === "error" && errorMessage ? <p className="text-sm text-terracotta-dark">{errorMessage}</p> : null}
      {status === "saved" ? <p className="text-sm text-ink/70">Guardado.</p> : null}

      <Button type="submit" disabled={status === "saving"}>
        {status === "saving" ? "Guardando…" : "Guardar cambios"}
      </Button>
    </form>
  );
}

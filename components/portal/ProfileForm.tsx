"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

type ClientProfile = {
  full_name: string;
  email: string | null;
  phone: string | null;
  birth_date: string | null;
  sex: string | null;
  medical_notes: string | null;
};

type Status = "idle" | "saving" | "error";

const SEX_OPTIONS = [
  { value: "", label: "Prefiero no decir" },
  { value: "femenino", label: "Femenino" },
  { value: "masculino", label: "Masculino" },
  { value: "otro", label: "Otro" },
];

function formatBirthDate(value: string | null) {
  if (!value) return null;
  // value comes back from Postgres as "YYYY-MM-DD" — parse as local, not UTC,
  // so the displayed day doesn't shift depending on the browser's timezone.
  return new Intl.DateTimeFormat("es-UY", { day: "numeric", month: "long", year: "numeric" }).format(
    new Date(`${value}T00:00:00`)
  );
}

function sexLabel(value: string | null) {
  return SEX_OPTIONS.find((option) => option.value === (value ?? ""))?.label ?? null;
}

// Renders in one of two modes: a read-only summary (default) or an edit form,
// toggled locally — this is what replaces the old "form that looks the same
// before and after saving" UX. `client` is always the row currently saved in
// the database (fetched server-side in app/portal/page.tsx by auth_user_id),
// so both modes start from real, already-saved data — nothing here is
// placeholder/dummy content.
export function ProfileForm({ client }: { client: ClientProfile }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("saving");
    setErrorMessage(null);

    const formData = new FormData(event.currentTarget);
    const fullName = String(formData.get("full_name") ?? "").trim();
    const phone = String(formData.get("phone") ?? "").trim();
    const birthDate = String(formData.get("birth_date") ?? "").trim();
    const sex = String(formData.get("sex") ?? "").trim();
    const medicalNotes = String(formData.get("medical_notes") ?? "").trim();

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

    // Scoped to these six columns on purpose — matches what clients_update_own
    // (RLS) and the app layer both expect to change here. Email changes go
    // through Supabase Auth's own flow, not this table.
    //
    // .select() on the update matters here, not just for confirmation: an
    // update whose WHERE clause matches zero rows (e.g. the clients row was
    // never linked to this auth user) returns error: null and an empty array
    // by default — a silent no-op that looks identical to success. Without
    // requesting the row back we'd show "Guardado" even though nothing
    // changed, which is exactly the bug this replaced.
    const { data, error } = await supabase
      .from("clients")
      .update({
        full_name: fullName,
        phone: phone || null,
        birth_date: birthDate || null,
        sex: sex || null,
        medical_notes: medicalNotes || null,
      })
      .eq("auth_user_id", user.id)
      .select("id");

    if (error) {
      setStatus("error");
      setErrorMessage("No pudimos guardar los cambios. Probá de nuevo en un momento.");
      return;
    }

    if (!data || data.length === 0) {
      setStatus("error");
      setErrorMessage("No encontramos tu perfil para actualizar. Cerrá sesión y volvé a entrar por /ingresar.");
      return;
    }

    setStatus("idle");
    setEditing(false);
    setJustSaved(true);
    router.refresh();
  }

  if (!editing) {
    return (
      <div>
        <div className="flex items-center justify-between">
          <p className="text-sm text-ink/50">Así te ve la masajista.</p>
          <button
            type="button"
            onClick={() => {
              setJustSaved(false);
              setEditing(true);
            }}
            className="shrink-0 rounded-full border border-light-brown/50 bg-white px-4 py-1.5 text-xs font-semibold text-ink hover:bg-beige"
          >
            Editar perfil
          </button>
        </div>

        <dl className="mt-4 divide-y divide-light-brown/20 text-sm">
          <div className="flex items-center justify-between gap-4 py-2">
            <dt className="text-ink/50">Nombre</dt>
            <dd className="text-right text-ink">{client.full_name}</dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-2">
            <dt className="text-ink/50">Email</dt>
            <dd className="text-right text-ink">{client.email ?? "—"}</dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-2">
            <dt className="text-ink/50">Teléfono</dt>
            <dd className="text-right text-ink">{client.phone ?? "Sin completar"}</dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-2">
            <dt className="text-ink/50">Fecha de nacimiento</dt>
            <dd className="text-right text-ink">{formatBirthDate(client.birth_date) ?? "Sin completar"}</dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-2">
            <dt className="text-ink/50">Sexo</dt>
            <dd className="text-right text-ink">{sexLabel(client.sex) ?? "Sin completar"}</dd>
          </div>
          <div className="py-2">
            <dt className="text-ink/50">Ficha para tu sesión</dt>
            <dd className="mt-1 text-ink">
              {client.medical_notes ||
                "Sin completar. Contale a la masajista si tenés dolores, lesiones u otra condición antes de tu sesión."}
            </dd>
          </div>
        </dl>

        {justSaved ? <p className="mt-3 text-sm text-terracotta">Guardado.</p> : null}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-ink/50">Editando tu perfil</p>
        <button
          type="button"
          onClick={() => {
            setStatus("idle");
            setErrorMessage(null);
            setEditing(false);
          }}
          className="shrink-0 rounded-full border border-light-brown/50 bg-white px-4 py-1.5 text-xs font-semibold text-ink hover:bg-beige"
        >
          Cancelar
        </button>
      </div>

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

      <div>
        <label htmlFor="birth_date" className="block text-sm font-medium text-ink">
          Fecha de nacimiento
        </label>
        <input
          id="birth_date"
          name="birth_date"
          type="date"
          defaultValue={client.birth_date ?? ""}
          className="mt-1 w-full rounded-xl border border-light-brown/40 bg-white px-4 py-2 text-ink focus:border-terracotta focus:outline-none focus:ring-2 focus:ring-terracotta/30"
        />
      </div>

      <div>
        <label htmlFor="sex" className="block text-sm font-medium text-ink">
          Sexo
        </label>
        <select
          id="sex"
          name="sex"
          defaultValue={client.sex ?? ""}
          className="mt-1 w-full rounded-xl border border-light-brown/40 bg-white px-4 py-2 text-ink focus:border-terracotta focus:outline-none focus:ring-2 focus:ring-terracotta/30"
        >
          {SEX_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="medical_notes" className="block text-sm font-medium text-ink">
          Ficha para tu sesión (opcional)
        </label>
        <textarea
          id="medical_notes"
          name="medical_notes"
          rows={3}
          defaultValue={client.medical_notes ?? ""}
          placeholder="Dolores, lesiones o alguna condición que la masajista deba conocer"
          className="mt-1 w-full rounded-xl border border-light-brown/40 bg-white px-4 py-2 text-ink focus:border-terracotta focus:outline-none focus:ring-2 focus:ring-terracotta/30"
        />
        <p className="mt-1 text-xs text-ink/50">Solo la ve la masajista, para preparar tu sesión.</p>
      </div>

      {status === "error" && errorMessage ? <p className="text-sm text-terracotta-dark">{errorMessage}</p> : null}

      <Button type="submit" disabled={status === "saving"}>
        {status === "saving" ? "Guardando…" : "Guardar cambios"}
      </Button>
    </form>
  );
}

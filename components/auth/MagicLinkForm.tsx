"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import { loginErrorMessage } from "@/lib/auth/login-error";

type Status = "idle" | "sending" | "sent" | "error";

function MagicLinkFormInner() {
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? "/portal";
  const [status, setStatus] = useState<Status>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // The hash (#error_code=otp_expired…) never reaches the server, so read it here.
  useEffect(() => {
    const message = loginErrorMessage({ searchParams, hash: window.location.hash });
    if (message) {
      setStatus("error");
      setErrorMessage(message);
    }
  }, [searchParams]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    setErrorMessage(null);

    const email = new FormData(event.currentTarget).get("email");
    if (typeof email !== "string" || !email.trim()) {
      setStatus("error");
      setErrorMessage("Ingresá un email válido.");
      return;
    }

    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
        },
      });

      if (error) throw error;
      setStatus("sent");
    } catch (error) {
      setStatus("error");
      setErrorMessage(
        error instanceof Error ? error.message : "No pudimos enviar el link. Probá de nuevo en un momento."
      );
    }
  }

  if (status === "sent") {
    return (
      <p className="rounded-2xl bg-beige px-6 py-8 text-center text-ink">
        Te enviamos un link de acceso. Revisá tu email (y la carpeta de spam) y abrilo desde este mismo dispositivo.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="email" className="block text-sm font-medium text-ink">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          className="mt-1 w-full rounded-xl border border-light-brown/40 bg-white px-4 py-2 text-ink focus:border-terracotta focus:outline-none focus:ring-2 focus:ring-terracotta/30"
        />
      </div>
      {status === "error" && errorMessage ? <p className="text-sm text-terracotta-dark">{errorMessage}</p> : null}
      <Button type="submit" disabled={status === "sending"}>
        {status === "sending" ? "Enviando…" : "Enviarme el link de acceso"}
      </Button>
      <p className="text-xs text-ink/50">
        Sin contraseña: te mandamos un link a tu email para entrar. Si es tu primera vez, esto también crea tu cuenta.
      </p>
    </form>
  );
}

// useSearchParams() requires a Suspense boundary — wrapped here so pages that
// render this form don't each have to remember to do it.
export function MagicLinkForm() {
  return (
    <Suspense fallback={null}>
      <MagicLinkFormInner />
    </Suspense>
  );
}

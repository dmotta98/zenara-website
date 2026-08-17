import type { Metadata } from "next";
import { PageIntro } from "@/components/layout/PageIntro";
import { Card } from "@/components/ui/Card";
import { MagicLinkForm } from "@/components/auth/MagicLinkForm";

export const metadata: Metadata = {
  title: "Ingresar — Zenara",
};

export default function IngresarPage() {
  return (
    <div>
      <PageIntro
        eyebrow="Mi cuenta"
        title="Ingresá a tu cuenta"
        description="Poné tu email y te mandamos un link para entrar — no hace falta contraseña. Si es tu primera vez, se crea tu cuenta automáticamente."
      />
      <div className="mx-auto max-w-md px-6 pb-14">
        <Card>
          <MagicLinkForm />
        </Card>
      </div>
    </div>
  );
}

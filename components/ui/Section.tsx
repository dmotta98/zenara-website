import type { ReactNode } from "react";

type Tone = "cream" | "beige" | "ink";
type Width = "3xl" | "4xl" | "5xl";

const toneClasses: Record<Tone, string> = {
  cream: "bg-cream",
  beige: "bg-beige",
  ink: "bg-ink",
};

const widthClasses: Record<Width, string> = {
  "3xl": "max-w-3xl",
  "4xl": "max-w-4xl",
  "5xl": "max-w-5xl",
};

export function Section({
  children,
  tone = "cream",
  width = "5xl",
  className = "",
}: {
  children: ReactNode;
  tone?: Tone;
  width?: Width;
  className?: string;
}) {
  return (
    <section className={`${toneClasses[tone]} ${className}`}>
      <div className={`mx-auto ${widthClasses[width]} px-6 py-16`}>{children}</div>
    </section>
  );
}

import type { ReactNode } from "react";
import { ImagePlaceholder } from "@/components/ui/ImagePlaceholder";

export function PageIntro({
  eyebrow,
  title,
  description,
  withImage = false,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: string;
  withImage?: boolean;
}) {
  return (
    <div className="mx-auto max-w-5xl px-6 pt-12 pb-8">
      <div className={withImage ? "grid gap-8 sm:grid-cols-[1.2fr_1fr] sm:items-center" : ""}>
        <div>
          {eyebrow ? (
            <span className="font-sans text-xs font-semibold uppercase tracking-wide text-terracotta">
              {eyebrow}
            </span>
          ) : null}
          <h1 className="mt-2 text-3xl font-semibold text-ink sm:text-4xl">{title}</h1>
          {description ? <p className="mt-3 max-w-2xl text-ink/70">{description}</p> : null}
        </div>
        {withImage ? <ImagePlaceholder shape="rect" className="h-48 sm:h-56" /> : null}
      </div>
    </div>
  );
}

import Image from "next/image";
import type { ReactNode } from "react";

type Shape = "rect" | "arch";

const shapeClasses: Record<Shape, string> = {
  rect: "rounded-3xl",
  arch: "rounded-t-full rounded-b-none",
};

export function ImagePlaceholder({
  src,
  alt = "",
  shape = "rect",
  badge,
  className = "",
}: {
  src?: string;
  alt?: string;
  shape?: Shape;
  badge?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`relative overflow-hidden border border-light-brown/70 bg-gradient-to-br from-beige to-light-brown/40 ${shapeClasses[shape]} ${className}`}
    >
      {src ? <Image src={src} alt={alt} fill className="object-cover" /> : null}
      {badge}
    </div>
  );
}

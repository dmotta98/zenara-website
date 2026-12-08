import type { ReactNode } from "react";

type Shape = "rect" | "arch";

const shapeClasses: Record<Shape, string> = {
  rect: "rounded-3xl",
  arch: "rounded-t-full rounded-b-none",
};

export function ImagePlaceholder({
  shape = "rect",
  badge,
  className = "",
  children,
}: {
  shape?: Shape;
  badge?: ReactNode;
  className?: string;
  /** A real photo (`<PhotoPicture>`); the gradient stays underneath as the fallback. */
  children?: ReactNode;
}) {
  return (
    <div
      className={`relative overflow-hidden border border-light-brown/70 bg-gradient-to-br from-beige to-light-brown/40 ${shapeClasses[shape]} ${className}`}
    >
      {children}
      {badge}
    </div>
  );
}

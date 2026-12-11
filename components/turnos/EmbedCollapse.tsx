import type { ReactNode, Ref } from "react";
import { Button } from "@/components/ui/Button";

/**
 * Presentational clip + fade + toggle around the Cal.com embed. State lives
 * in CalcomEmbed (see embed-collapse.ts); this only renders it.
 *
 * The clipped part of the cross-origin iframe stays focusable (we can't
 * reach inside it to set `inert` per slot), so a keyboard user tabbing
 * through slots can land on hidden ones; the toggle comes right after the
 * region in tab order to expand it.
 */
export function EmbedCollapse({
  regionId,
  regionRef,
  canCollapse,
  expanded,
  collapsedHeight,
  onToggle,
  children,
}: {
  regionId: string;
  regionRef?: Ref<HTMLDivElement>;
  /** Content is tall enough that clipping is worthwhile. */
  canCollapse: boolean;
  expanded: boolean;
  collapsedHeight: number;
  onToggle: () => void;
  children: ReactNode;
}) {
  const clipped = canCollapse && !expanded;
  return (
    <div>
      <div
        id={regionId}
        ref={regionRef}
        className="relative overflow-hidden"
        style={clipped ? { maxHeight: collapsedHeight } : undefined}
      >
        {children}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-cream to-transparent transition-opacity duration-300 motion-reduce:transition-none ${
            clipped ? "opacity-100" : "opacity-0"
          }`}
        />
      </div>
      {canCollapse ? (
        <div className="mt-3 flex justify-center">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            aria-expanded={expanded}
            aria-controls={regionId}
            onClick={onToggle}
            className="gap-1.5"
          >
            {expanded ? "Ver menos" : "Ver más horarios"}
            <svg
              aria-hidden="true"
              viewBox="0 0 12 12"
              className={`h-3 w-3 transition-transform motion-reduce:transition-none ${expanded ? "rotate-180" : ""}`}
            >
              <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </Button>
        </div>
      ) : null}
    </div>
  );
}

import { locations as allLocations, type Location, type LocationId } from "@/lib/data/locations";
import type { Service } from "@/lib/data/services";

// Pure helpers for /turnos (app/turnos/page.tsx + components/turnos/*), kept
// here so they can be unit-tested without rendering React.

export type DurationLink = { duration: number; label: string; calLink: string };

/** Cal.com link (full URL or bare `user/event` path) per session duration in minutes. */
export type LinksByDuration = Record<number, string | undefined>;

export type LocationBookingOption = { location: Location; links: DurationLink[] };

export type BookingOptions =
  | { mode: "legacy"; links: DurationLink[] }
  | { mode: "locations"; locations: LocationBookingOption[] };

/** The embed wants `user/event`, not a full URL. */
export function toCalLink(href: string): string {
  return href.trim().replace(/^https?:\/\/cal\.com\//, "");
}

function durationLinks(services: Service[], linksByDuration: LinksByDuration): DurationLink[] {
  return services.flatMap((service) => {
    const href = linksByDuration[service.durationMinutes]?.trim();
    if (!href) return [];
    return [
      {
        duration: service.durationMinutes,
        label: `${service.name} — ${service.durationMinutes} min`,
        calLink: toCalLink(href),
      },
    ];
  });
}

/**
 * Location mode as soon as any location has at least one link (locations with
 * none are omitted); otherwise the pre-location behavior with the legacy
 * per-duration links, so nothing changes until the new event types exist.
 */
export function buildBookingOptions({
  services,
  legacyLinks,
  locationLinks,
  locations = allLocations,
}: {
  services: Service[];
  legacyLinks: LinksByDuration;
  locationLinks: Record<LocationId, LinksByDuration>;
  locations?: Location[];
}): BookingOptions {
  const configured = locations
    .map((location) => ({ location, links: durationLinks(services, locationLinks[location.id] ?? {}) }))
    .filter((option) => option.links.length > 0);

  if (configured.length > 0) return { mode: "locations", locations: configured };
  return { mode: "legacy", links: durationLinks(services, legacyLinks) };
}

/** `?sede=carrasco|pocitos` preselects a configured location; anything else falls back to the first one. */
export function resolveInitialLocationId(
  options: { location: { id: LocationId } }[],
  sede: string | string[] | undefined,
): LocationId {
  const wanted = (Array.isArray(sede) ? sede[0] : sede)?.trim().toLowerCase();
  return options.find((option) => option.location.id === wanted)?.location.id ?? options[0].location.id;
}

/** Keep the chosen duration when switching location if it's offered there; else the first available. */
export function pickDuration(links: DurationLink[], current: number): number {
  return links.some((link) => link.duration === current) ? current : links[0].duration;
}

/** Label used in the post-booking panel / WhatsApp message. */
export function bookingServiceLabel(durationLabel: string, locationName?: string): string {
  return locationName ? `${durationLabel} (${locationName})` : durationLabel;
}

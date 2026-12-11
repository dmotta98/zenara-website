"use client";

import { useCallback, useState } from "react";
import { PillTabs } from "@/components/ui/PillTabs";
import { CalcomEmbed, type CalcomBookingSuccess } from "@/components/turnos/CalcomEmbed";
import { LocationSelector } from "@/components/turnos/LocationSelector";
import { PostBookingPanel } from "@/components/turnos/PostBookingPanel";
import {
  bookingServiceLabel,
  pickDuration,
  type BookingOptions,
  type DurationLink,
} from "@/lib/booking/options";
import type { LocationId } from "@/lib/data/locations";

export type { DurationLink };

/**
 * `options` comes from buildBookingOptions (lib/booking/options.ts) and must
 * hold at least one link: legacy mode = duration pills only (pre-location
 * behavior); locations mode = location step, then duration pills.
 */
export function TurnosBooking({
  options,
  initialLocationId,
  prefill,
}: {
  options: BookingOptions;
  initialLocationId?: LocationId;
  prefill?: { name?: string; email?: string };
}) {
  const locationOptions = options.mode === "locations" ? options.locations : null;
  const [locationId, setLocationId] = useState<LocationId | null>(
    locationOptions ? (initialLocationId ?? locationOptions[0].location.id) : null,
  );
  const activeLocation = locationOptions
    ? (locationOptions.find((option) => option.location.id === locationId) ?? locationOptions[0])
    : null;
  const links = activeLocation ? activeLocation.links : options.mode === "legacy" ? options.links : [];

  const [duration, setDuration] = useState(links[0].duration);
  const [booking, setBooking] = useState<CalcomBookingSuccess | null>(null);
  const active = links.find((link) => link.duration === duration) ?? links[0];

  // useCallback here isn't just tidiness — CalcomEmbed relies on a ref
  // internally to avoid re-registering Cal.com "on" listeners on every
  // render, but a stable function reference from here means fewer ref
  // updates to begin with.
  const handleBookingSuccessful = useCallback((data: CalcomBookingSuccess) => setBooking(data), []);

  function handleLocationChange(next: LocationId) {
    const nextLinks = locationOptions?.find((option) => option.location.id === next)?.links;
    if (!nextLinks) return;
    setLocationId(next);
    setDuration((current) => pickDuration(nextLinks, current));
  }

  if (booking) {
    return (
      <PostBookingPanel
        serviceLabel={bookingServiceLabel(active.label, activeLocation?.location.name)}
        durationMinutes={active.duration}
        bookingUid={booking.uid}
        startTime={booking.startTime}
        clientName={prefill?.name}
        onReset={() => setBooking(null)}
      />
    );
  }

  const durationPills = (
    <PillTabs
      options={links.map((link) => ({ value: String(link.duration), label: link.label }))}
      value={String(active.duration)}
      onChange={(value) => setDuration(Number(value))}
      className="mb-6"
    />
  );

  return (
    <div>
      {locationOptions && activeLocation ? (
        <>
          <LocationSelector
            locations={locationOptions.map((option) => option.location)}
            value={activeLocation.location.id}
            onChange={handleLocationChange}
            className="mb-8"
          />
          <h2 className="mb-3 text-lg text-ink">Elegí tu sesión</h2>
          {durationPills}
        </>
      ) : (
        durationPills
      )}
      {/* No rounded/overflow-hidden card here: the embed auto-resizes to
          content height, so clipping it would hide part of the calendar
          instead of letting the page scroll naturally (see CalcomEmbed). */}
      <CalcomEmbed
        key={active.calLink}
        calLink={active.calLink}
        prefill={prefill}
        onBookingSuccessful={handleBookingSuccessful}
      />
    </div>
  );
}

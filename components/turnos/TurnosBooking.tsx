"use client";

import { useCallback, useState } from "react";
import { PillTabs } from "@/components/ui/PillTabs";
import { CalcomEmbed, type CalcomBookingSuccess } from "@/components/turnos/CalcomEmbed";
import { PostBookingPanel } from "@/components/turnos/PostBookingPanel";

export type DurationLink = { duration: number; label: string; calLink: string };

export function TurnosBooking({
  links,
  prefill,
}: {
  links: DurationLink[];
  prefill?: { name?: string; email?: string };
}) {
  const [duration, setDuration] = useState(links[0].duration);
  const [booking, setBooking] = useState<CalcomBookingSuccess | null>(null);
  const active = links.find((link) => link.duration === duration) ?? links[0];

  // useCallback here isn't just tidiness — CalcomEmbed relies on a ref
  // internally to avoid re-registering Cal.com "on" listeners on every
  // render, but a stable function reference from here means fewer ref
  // updates to begin with.
  const handleBookingSuccessful = useCallback((data: CalcomBookingSuccess) => setBooking(data), []);

  if (booking) {
    return (
      <PostBookingPanel
        serviceLabel={active.label}
        startTime={booking.startTime}
        clientName={prefill?.name}
        onReset={() => setBooking(null)}
      />
    );
  }

  return (
    <div>
      <PillTabs
        options={links.map((link) => ({ value: String(link.duration), label: link.label }))}
        value={String(duration)}
        onChange={(value) => setDuration(Number(value))}
        className="mb-6"
      />
      {/* No rounded/overflow-hidden card here: the embed auto-resizes to
          content height, so clipping it would hide part of the calendar
          instead of letting the page scroll naturally (see CalcomEmbed). */}
      <CalcomEmbed
        key={active.duration}
        calLink={active.calLink}
        prefill={prefill}
        onBookingSuccessful={handleBookingSuccessful}
      />
    </div>
  );
}

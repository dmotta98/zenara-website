"use client";

import { useState } from "react";
import { PillTabs } from "@/components/ui/PillTabs";
import { CalcomEmbed } from "@/components/turnos/CalcomEmbed";

export type DurationLink = { duration: number; label: string; calLink: string };

export function TurnosBooking({
  links,
  prefill,
}: {
  links: DurationLink[];
  prefill?: { name?: string; email?: string };
}) {
  const [duration, setDuration] = useState(links[0].duration);
  const active = links.find((link) => link.duration === duration) ?? links[0];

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
      <CalcomEmbed key={active.duration} calLink={active.calLink} prefill={prefill} />
    </div>
  );
}

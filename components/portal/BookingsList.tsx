export type PortalBooking = {
  id: string;
  service_name: string;
  starts_at: string;
  duration_minutes: number | null;
  status: string;
};

const statusLabel: Record<string, string> = {
  confirmed: "Confirmado",
  cancelled: "Cancelado",
  rescheduled: "Reprogramado",
};

export function BookingsList({ bookings, emptyLabel }: { bookings: PortalBooking[]; emptyLabel: string }) {
  if (bookings.length === 0) {
    return <p className="text-sm text-ink/60">{emptyLabel}</p>;
  }

  return (
    <ul className="space-y-3">
      {bookings.map((booking) => (
        <li key={booking.id} className="rounded-xl bg-beige px-4 py-3">
          <p className="font-medium text-ink">{booking.service_name}</p>
          <p className="text-sm text-ink/70">
            {new Intl.DateTimeFormat("es-UY", { dateStyle: "long", timeStyle: "short" }).format(
              new Date(booking.starts_at)
            )}
            {booking.duration_minutes ? ` · ${booking.duration_minutes} min` : ""}
          </p>
          <p className="text-xs text-ink/50">{statusLabel[booking.status] ?? booking.status}</p>
        </li>
      ))}
    </ul>
  );
}

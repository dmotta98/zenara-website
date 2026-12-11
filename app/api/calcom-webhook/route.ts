import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { verifyCalcomSignature } from "@/lib/calcom-signature";

type CalcomAttendee = { name?: string; email?: string };
type CalcomWebhookPayload = {
  triggerEvent?: string;
  payload?: {
    uid?: string;
    title?: string;
    status?: string;
    startTime?: string;
    attendees?: CalcomAttendee[];
    eventType?: { length?: number };
  };
};

type BookingStatus = "confirmed" | "cancelled" | "rescheduled";

// Explicit allowlist: any other trigger (BOOKING_REQUESTED, MEETING_*,
// payment triggers...) is acknowledged but not stored. Event types use Cal.com
// "Requires confirmation", so the lifecycle is:
// - BOOKING_REQUESTED: client booked, slot held, PENDING until the owner
//   verifies the bank transfer. Not stored: `bookings.status` has no
//   'pending' value (see docs/10-data-model.md, proposed migration).
// - BOOKING_CREATED: fired when the owner confirms (and for any event type
//   without confirmation) -> stored as confirmed, upserted by uid so a
//   repeated delivery never duplicates.
// - BOOKING_REJECTED: owner declined (e.g. no transfer) -> stored like a
//   cancellation; the slot is free again in Cal.com.
const STATUS_BY_TRIGGER: Record<string, BookingStatus> = {
  BOOKING_CREATED: "confirmed",
  BOOKING_RESCHEDULED: "rescheduled",
  BOOKING_CANCELLED: "cancelled",
  BOOKING_REJECTED: "cancelled",
};

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-cal-signature-256");

  const isValid = await verifyCalcomSignature(rawBody, signature);
  if (!isValid) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  const body = JSON.parse(rawBody) as CalcomWebhookPayload;
  const event = body.triggerEvent;
  const booking = body.payload;
  const attendee = booking?.attendees?.[0];
  const status = event ? STATUS_BY_TRIGGER[event] : undefined;

  // Defensive: never record a still-unconfirmed booking as confirmed, even if
  // a BOOKING_CREATED ever arrives with a PENDING payload.
  if (!status || (status === "confirmed" && booking?.status?.toUpperCase() === "PENDING")) {
    return NextResponse.json({ ok: true, skipped: true });
  }

  // Only handle bookings we can attribute to a client; ignore anything else quietly.
  if (!booking?.uid || !attendee?.name) {
    return NextResponse.json({ ok: true, skipped: true });
  }

  const supabase = getSupabaseServerClient();

  // Dedupes by email. Cal.com's default booking form requires an email, so this
  // covers the normal case; a booking with no email creates a new client row each time.
  const { data: client, error: clientError } = await supabase
    .from("clients")
    .upsert(
      {
        full_name: attendee.name,
        email: attendee.email ?? null,
        source: "booking",
      },
      { onConflict: "email", ignoreDuplicates: false }
    )
    .select("id")
    .single();

  if (clientError || !client) {
    console.error("Failed to upsert client from Cal.com webhook", clientError);
    return NextResponse.json({ error: "Failed to save client" }, { status: 500 });
  }

  const { error: bookingError } = await supabase.from("bookings").upsert(
    {
      client_id: client.id,
      service_name: booking.title ?? "Servicio Zenara",
      starts_at: booking.startTime ?? new Date().toISOString(),
      duration_minutes: booking.eventType?.length ?? null,
      calcom_booking_uid: booking.uid,
      status,
    },
    { onConflict: "calcom_booking_uid" }
  );

  if (bookingError) {
    console.error("Failed to upsert booking from Cal.com webhook", bookingError);
    return NextResponse.json({ error: "Failed to save booking" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

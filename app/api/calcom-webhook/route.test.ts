import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getSupabaseServerClient } from "@/lib/supabase/server";

vi.mock("@/lib/supabase/server", () => ({
  getSupabaseServerClient: vi.fn(),
}));

const SECRET = "test-webhook-secret";

async function signHex(body: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function makeSupabaseMock({
  clientData = { id: "client-1" } as { id: string } | null,
  clientError = null as unknown,
  bookingError = null as unknown,
} = {}) {
  const single = vi.fn().mockResolvedValue({ data: clientData, error: clientError });
  const select = vi.fn().mockReturnValue({ single });
  const clientsUpsert = vi.fn().mockReturnValue({ select });
  const bookingsUpsert = vi.fn().mockResolvedValue({ error: bookingError });

  const from = vi.fn((table: string) => {
    if (table === "clients") return { upsert: clientsUpsert };
    if (table === "bookings") return { upsert: bookingsUpsert };
    throw new Error(`Unexpected table in test: ${table}`);
  });

  return { client: { from }, clientsUpsert, bookingsUpsert };
}

function asSupabaseClient(client: { from: ReturnType<typeof vi.fn> }) {
  return client as unknown as ReturnType<typeof getSupabaseServerClient>;
}

async function postWebhook(body: string, secret: string | null) {
  const { POST } = await import("./route");
  const headers = new Headers();
  if (secret) headers.set("x-cal-signature-256", secret);
  const request = new Request("https://zenara.uy/api/calcom-webhook", {
    method: "POST",
    headers,
    body,
  });
  return POST(request);
}

describe("POST /api/calcom-webhook", () => {
  const originalSecret = process.env.CALCOM_WEBHOOK_SECRET;

  beforeEach(() => {
    process.env.CALCOM_WEBHOOK_SECRET = SECRET;
    vi.mocked(getSupabaseServerClient).mockReset();
  });

  afterEach(() => {
    process.env.CALCOM_WEBHOOK_SECRET = originalSecret;
  });

  it("rejects a request with an invalid signature and never touches Supabase", async () => {
    const body = JSON.stringify({ triggerEvent: "BOOKING_CREATED" });
    const res = await postWebhook(body, "not-a-real-signature");

    expect(res.status).toBe(401);
    expect(getSupabaseServerClient).not.toHaveBeenCalled();
  });

  it("skips quietly when the payload has no bookable uid/attendee", async () => {
    const body = JSON.stringify({ triggerEvent: "BOOKING_CREATED", payload: {} });
    const signature = await signHex(body, SECRET);
    const { client } = makeSupabaseMock();
    vi.mocked(getSupabaseServerClient).mockReturnValue(asSupabaseClient(client));

    const res = await postWebhook(body, signature);
    const json = await res.json();

    expect(json).toEqual({ ok: true, skipped: true });
    expect(client.from).not.toHaveBeenCalled();
  });

  it("upserts client + booking as 'confirmed' for BOOKING_CREATED", async () => {
    const payload = {
      triggerEvent: "BOOKING_CREATED",
      payload: {
        uid: "booking-123",
        title: "Masaje 50 min",
        startTime: "2026-09-01T14:00:00.000Z",
        attendees: [{ name: "Ana Pérez", email: "ana@example.com" }],
        eventType: { length: 50 },
      },
    };
    const body = JSON.stringify(payload);
    const signature = await signHex(body, SECRET);
    const { client, clientsUpsert, bookingsUpsert } = makeSupabaseMock();
    vi.mocked(getSupabaseServerClient).mockReturnValue(asSupabaseClient(client));

    const res = await postWebhook(body, signature);
    const json = await res.json();

    expect(json).toEqual({ ok: true });
    expect(clientsUpsert).toHaveBeenCalledWith(
      { full_name: "Ana Pérez", email: "ana@example.com", source: "booking" },
      { onConflict: "email", ignoreDuplicates: false }
    );
    expect(bookingsUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        client_id: "client-1",
        service_name: "Masaje 50 min",
        calcom_booking_uid: "booking-123",
        duration_minutes: 50,
        status: "confirmed",
      }),
      { onConflict: "calcom_booking_uid" }
    );
  });

  it.each([
    ["BOOKING_CANCELLED", "cancelled"],
    ["BOOKING_RESCHEDULED", "rescheduled"],
    ["BOOKING_CREATED", "confirmed"],
    ["BOOKING_REJECTED", "cancelled"],
  ])("maps %s to status '%s'", async (triggerEvent, expectedStatus) => {
    const body = JSON.stringify({
      triggerEvent,
      payload: { uid: "booking-1", attendees: [{ name: "Test" }] },
    });
    const signature = await signHex(body, SECRET);
    const { client, bookingsUpsert } = makeSupabaseMock();
    vi.mocked(getSupabaseServerClient).mockReturnValue(asSupabaseClient(client));

    await postWebhook(body, signature);

    expect(bookingsUpsert).toHaveBeenCalledWith(
      expect.objectContaining({ status: expectedStatus }),
      { onConflict: "calcom_booking_uid" }
    );
  });

  // Requires-confirmation event types: Cal.com sends BOOKING_REQUESTED when the
  // client books (still PENDING) and BOOKING_CREATED once the owner confirms.
  it.each(["BOOKING_REQUESTED", "MEETING_ENDED", "BOOKING_PAYMENT_INITIATED", undefined])(
    "ignores trigger %s without touching Supabase",
    async (triggerEvent) => {
      const body = JSON.stringify({
        triggerEvent,
        payload: { uid: "booking-1", status: "PENDING", attendees: [{ name: "Test", email: "t@example.com" }] },
      });
      const signature = await signHex(body, SECRET);
      const { client } = makeSupabaseMock();
      vi.mocked(getSupabaseServerClient).mockReturnValue(asSupabaseClient(client));

      const res = await postWebhook(body, signature);

      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ ok: true, skipped: true });
      expect(client.from).not.toHaveBeenCalled();
    }
  );

  it("does not store a BOOKING_CREATED whose payload is still PENDING", async () => {
    const body = JSON.stringify({
      triggerEvent: "BOOKING_CREATED",
      payload: { uid: "booking-1", status: "PENDING", attendees: [{ name: "Test" }] },
    });
    const signature = await signHex(body, SECRET);
    const { client } = makeSupabaseMock();
    vi.mocked(getSupabaseServerClient).mockReturnValue(asSupabaseClient(client));

    const res = await postWebhook(body, signature);

    expect(await res.json()).toEqual({ ok: true, skipped: true });
    expect(client.from).not.toHaveBeenCalled();
  });

  it("stores a requested-then-confirmed booking once, as 'confirmed', keyed by uid", async () => {
    const bookingPayload = {
      uid: "booking-rc",
      title: "Masaje 50 min — Pocitos",
      startTime: "2026-12-15T14:00:00.000Z",
      attendees: [{ name: "Ana Pérez", email: "ana@example.com" }],
      eventType: { length: 50 },
    };
    const { client, bookingsUpsert } = makeSupabaseMock();
    vi.mocked(getSupabaseServerClient).mockReturnValue(asSupabaseClient(client));

    const requested = JSON.stringify({
      triggerEvent: "BOOKING_REQUESTED",
      payload: { ...bookingPayload, status: "PENDING" },
    });
    await postWebhook(requested, await signHex(requested, SECRET));
    expect(bookingsUpsert).not.toHaveBeenCalled();

    const confirmed = JSON.stringify({
      triggerEvent: "BOOKING_CREATED",
      payload: { ...bookingPayload, status: "ACCEPTED" },
    });
    await postWebhook(confirmed, await signHex(confirmed, SECRET));

    expect(bookingsUpsert).toHaveBeenCalledTimes(1);
    expect(bookingsUpsert).toHaveBeenCalledWith(
      expect.objectContaining({ calcom_booking_uid: "booking-rc", status: "confirmed" }),
      { onConflict: "calcom_booking_uid" }
    );
  });

  it("returns 500 if the client upsert fails", async () => {
    const body = JSON.stringify({
      triggerEvent: "BOOKING_CREATED",
      payload: { uid: "booking-1", attendees: [{ name: "Test" }] },
    });
    const signature = await signHex(body, SECRET);
    const { client } = makeSupabaseMock({ clientData: null, clientError: { message: "db down" } });
    vi.mocked(getSupabaseServerClient).mockReturnValue(asSupabaseClient(client));

    const res = await postWebhook(body, signature);

    expect(res.status).toBe(500);
  });

  it("returns 500 if the booking upsert fails", async () => {
    const body = JSON.stringify({
      triggerEvent: "BOOKING_CREATED",
      payload: { uid: "booking-1", attendees: [{ name: "Test" }] },
    });
    const signature = await signHex(body, SECRET);
    const { client } = makeSupabaseMock({ bookingError: { message: "constraint violation" } });
    vi.mocked(getSupabaseServerClient).mockReturnValue(asSupabaseClient(client));

    const res = await postWebhook(body, signature);

    expect(res.status).toBe(500);
  });
});

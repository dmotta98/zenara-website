import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getSupabaseServerClient } from "@/lib/supabase/server";

const { sendMock, resendCtorMock } = vi.hoisted(() => ({
  sendMock: vi.fn(),
  resendCtorMock: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  getSupabaseServerClient: vi.fn(),
}));

vi.mock("resend", () => ({
  Resend: class {
    constructor(...args: unknown[]) {
      resendCtorMock(...args);
    }
    emails = { send: sendMock };
  },
}));

function makeSupabaseMock(insertError: unknown = null) {
  const insert = vi.fn().mockResolvedValue({ error: insertError });
  const from = vi.fn().mockReturnValue({ insert });
  return { client: { from } as never, insert };
}

async function postContact(payload: Record<string, unknown>) {
  const { POST } = await import("./route");
  const request = new Request("https://zenara.uy/api/contact", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  return POST(request);
}

describe("POST /api/contact", () => {
  const env = {
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    CONTACT_INBOX_EMAIL: process.env.CONTACT_INBOX_EMAIL,
    TURNSTILE_SECRET_KEY: process.env.TURNSTILE_SECRET_KEY,
  };

  beforeEach(() => {
    vi.mocked(getSupabaseServerClient).mockReset();
    sendMock.mockReset();
    resendCtorMock.mockReset();
    delete process.env.TURNSTILE_SECRET_KEY; // skip Turnstile unless a test opts in
  });

  afterEach(() => {
    process.env.RESEND_API_KEY = env.RESEND_API_KEY;
    process.env.CONTACT_INBOX_EMAIL = env.CONTACT_INBOX_EMAIL;
    process.env.TURNSTILE_SECRET_KEY = env.TURNSTILE_SECRET_KEY;
    vi.restoreAllMocks();
  });

  it("rejects when required fields are missing", async () => {
    const res = await postContact({ name: "", email: "a@b.com", message: "hola" });

    expect(res.status).toBe(400);
    expect(getSupabaseServerClient).not.toHaveBeenCalled();
  });

  it("rejects when Turnstile is configured and the check fails", async () => {
    process.env.TURNSTILE_SECRET_KEY = "secret";
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ success: false }), { status: 200 })
    );

    const res = await postContact({ name: "Ana", email: "ana@example.com", message: "hola", turnstileToken: "bad" });

    expect(res.status).toBe(400);
    expect(getSupabaseServerClient).not.toHaveBeenCalled();
  });

  it("saves the message and sends the email on the happy path", async () => {
    process.env.RESEND_API_KEY = "re_test_key";
    process.env.CONTACT_INBOX_EMAIL = "owner@zenara.uy";
    const { client, insert } = makeSupabaseMock();
    vi.mocked(getSupabaseServerClient).mockReturnValue(client);
    sendMock.mockResolvedValue({ data: { id: "email-1" }, error: null });

    const res = await postContact({ name: "Ana Pérez", email: "ana@example.com", message: "Consulta por turnos" });
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json).toEqual({ ok: true });
    expect(insert).toHaveBeenCalledWith({
      name: "Ana Pérez",
      email: "ana@example.com",
      message: "Consulta por turnos",
    });
    expect(sendMock).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "owner@zenara.uy",
        replyTo: "ana@example.com",
        subject: expect.stringContaining("Ana Pérez"),
      })
    );
  });

  it("still saves the message and returns ok when RESEND_API_KEY isn't set (degrades gracefully)", async () => {
    delete process.env.RESEND_API_KEY;
    const { client, insert } = makeSupabaseMock();
    vi.mocked(getSupabaseServerClient).mockReturnValue(client);

    const res = await postContact({ name: "Ana", email: "ana@example.com", message: "hola" });

    expect(res.status).toBe(200);
    expect(insert).toHaveBeenCalled();
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("returns 202 (message saved, email failed) if Resend throws", async () => {
    process.env.RESEND_API_KEY = "re_test_key";
    const { client, insert } = makeSupabaseMock();
    vi.mocked(getSupabaseServerClient).mockReturnValue(client);
    sendMock.mockRejectedValue(new Error("resend is down"));

    const res = await postContact({ name: "Ana", email: "ana@example.com", message: "hola" });

    expect(res.status).toBe(202);
    expect(insert).toHaveBeenCalled();
  });

  it("still attempts the email even if saving to Supabase throws (message loss over email loss)", async () => {
    process.env.RESEND_API_KEY = "re_test_key";
    vi.mocked(getSupabaseServerClient).mockImplementation(() => {
      throw new Error("Supabase env vars missing");
    });
    sendMock.mockResolvedValue({ data: { id: "email-1" }, error: null });

    const res = await postContact({ name: "Ana", email: "ana@example.com", message: "hola" });

    expect(res.status).toBe(200);
    expect(sendMock).toHaveBeenCalled();
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { verifyTurnstile } from "./turnstile";

describe("verifyTurnstile", () => {
  const originalSecret = process.env.TURNSTILE_SECRET_KEY;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    process.env.TURNSTILE_SECRET_KEY = originalSecret;
  });

  it("skips verification (returns true) when TURNSTILE_SECRET_KEY isn't set", async () => {
    delete process.env.TURNSTILE_SECRET_KEY;
    const fetchSpy = vi.spyOn(global, "fetch");

    await expect(verifyTurnstile("any-token")).resolves.toBe(true);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("rejects when the secret is configured but no token was sent", async () => {
    process.env.TURNSTILE_SECRET_KEY = "secret";
    const fetchSpy = vi.spyOn(global, "fetch");

    await expect(verifyTurnstile(null)).resolves.toBe(false);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("accepts a token Cloudflare confirms as valid", async () => {
    process.env.TURNSTILE_SECRET_KEY = "secret";
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ success: true }), { status: 200 })
    );

    await expect(verifyTurnstile("good-token")).resolves.toBe(true);
  });

  it("rejects a token Cloudflare reports as invalid", async () => {
    process.env.TURNSTILE_SECRET_KEY = "secret";
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ success: false }), { status: 200 })
    );

    await expect(verifyTurnstile("bad-token")).resolves.toBe(false);
  });

  it("fails closed if Cloudflare's siteverify endpoint errors", async () => {
    process.env.TURNSTILE_SECRET_KEY = "secret";
    vi.spyOn(global, "fetch").mockResolvedValue(new Response("", { status: 500 }));

    await expect(verifyTurnstile("some-token")).resolves.toBe(false);
  });

  it("forwards the remote IP when provided", async () => {
    process.env.TURNSTILE_SECRET_KEY = "secret";
    const fetchSpy = vi
      .spyOn(global, "fetch")
      .mockResolvedValue(new Response(JSON.stringify({ success: true }), { status: 200 }));

    await verifyTurnstile("token", "1.2.3.4");

    const [, init] = fetchSpy.mock.calls[0];
    const sentBody = (init?.body as URLSearchParams).toString();
    expect(sentBody).toContain("remoteip=1.2.3.4");
  });
});

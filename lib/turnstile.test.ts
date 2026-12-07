import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readTurnstileConfig, turnstilePolicy, verifyTurnstile } from "./turnstile";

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

describe("turnstilePolicy", () => {
  it.each([
    [{ secretKey: "s", appEnv: "prod", siteKey: "k" }, "verify"],
    [{ secretKey: "s", appEnv: "desa" }, "verify"],
    [{ secretKey: "s" }, "verify"],
    [{ appEnv: "prod", siteKey: "k" }, "reject-misconfigured"],
    [{ appEnv: "prod" }, "allow-unprotected"],
    [{ appEnv: "desa", siteKey: "k" }, "allow-unprotected"],
    [{ appEnv: "desa" }, "allow-unprotected"],
    [{ siteKey: "k" }, "allow-unprotected"],
    [{}, "allow-unprotected"],
  ] as const)("%j -> %s", (config, expected) => {
    expect(turnstilePolicy(config)).toBe(expected);
  });
});

describe("readTurnstileConfig", () => {
  it("reads the three vars from the given env", () => {
    expect(
      readTurnstileConfig({
        TURNSTILE_SECRET_KEY: "s",
        NEXT_PUBLIC_TURNSTILE_SITE_KEY: "k",
        APP_ENV: "prod",
      } as unknown as NodeJS.ProcessEnv),
    ).toEqual({ secretKey: "s", siteKey: "k", appEnv: "prod" });
  });

  it("treats empty strings as unset", () => {
    expect(
      readTurnstileConfig({ TURNSTILE_SECRET_KEY: "", APP_ENV: "" } as unknown as NodeJS.ProcessEnv),
    ).toEqual({ secretKey: undefined, siteKey: undefined, appEnv: undefined });
  });
});

describe("verifyTurnstile with explicit config", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("allows and warns when unprotected", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const fetchSpy = vi.spyOn(global, "fetch");
    await expect(verifyTurnstile(null, undefined, { appEnv: "prod" })).resolves.toBe(true);
    expect(warn).toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("rejects and logs an error in prod with a site key but no secret", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(
      verifyTurnstile("tok", undefined, { appEnv: "prod", siteKey: "k" }),
    ).resolves.toBe(false);
    expect(error).toHaveBeenCalled();
  });

  it("rejects a null token when the secret is set", async () => {
    const fetchSpy = vi.spyOn(global, "fetch");
    await expect(verifyTurnstile(null, undefined, { secretKey: "s" })).resolves.toBe(false);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("logs an error but still verifies when the secret is set without a site key", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ success: true }), { status: 200 }),
    );
    await expect(verifyTurnstile("tok", undefined, { secretKey: "s" })).resolves.toBe(true);
    expect(error).toHaveBeenCalled();
  });
});

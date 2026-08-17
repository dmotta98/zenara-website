import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { verifyCalcomSignature } from "./calcom-signature";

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

describe("verifyCalcomSignature", () => {
  const originalSecret = process.env.CALCOM_WEBHOOK_SECRET;

  beforeEach(() => {
    process.env.CALCOM_WEBHOOK_SECRET = SECRET;
  });

  afterEach(() => {
    process.env.CALCOM_WEBHOOK_SECRET = originalSecret;
  });

  it("accepts a correctly signed body", async () => {
    const body = JSON.stringify({ triggerEvent: "BOOKING_CREATED" });
    const signature = await signHex(body, SECRET);

    await expect(verifyCalcomSignature(body, signature)).resolves.toBe(true);
  });

  it("rejects a body signed with the wrong secret", async () => {
    const body = JSON.stringify({ triggerEvent: "BOOKING_CREATED" });
    const signature = await signHex(body, "wrong-secret");

    await expect(verifyCalcomSignature(body, signature)).resolves.toBe(false);
  });

  it("rejects a tampered body (signature no longer matches)", async () => {
    const originalBody = JSON.stringify({ triggerEvent: "BOOKING_CREATED" });
    const signature = await signHex(originalBody, SECRET);
    const tamperedBody = JSON.stringify({ triggerEvent: "BOOKING_CANCELLED" });

    await expect(verifyCalcomSignature(tamperedBody, signature)).resolves.toBe(false);
  });

  it("rejects when the signature header is missing", async () => {
    const body = JSON.stringify({ triggerEvent: "BOOKING_CREATED" });

    await expect(verifyCalcomSignature(body, null)).resolves.toBe(false);
  });

  it("fails closed when CALCOM_WEBHOOK_SECRET isn't configured", async () => {
    delete process.env.CALCOM_WEBHOOK_SECRET;
    const body = JSON.stringify({ triggerEvent: "BOOKING_CREATED" });
    const signature = await signHex(body, SECRET);

    await expect(verifyCalcomSignature(body, signature)).resolves.toBe(false);
  });
});

/**
 * Verifies Cal.com's `X-Cal-Signature-256` header: HMAC-SHA256 of the raw
 * request body, hex-encoded, using the webhook secret configured in Cal.com.
 * Uses Web Crypto so it works the same on the Workers runtime as anywhere else.
 */
export async function verifyCalcomSignature(rawBody: string, signatureHeader: string | null): Promise<boolean> {
  const secret = process.env.CALCOM_WEBHOOK_SECRET;
  if (!secret) return false;
  if (!signatureHeader) return false;

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const signatureBytes = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(rawBody));
  const expectedHex = Array.from(new Uint8Array(signatureBytes))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");

  return timingSafeEqual(expectedHex, signatureHeader);
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}

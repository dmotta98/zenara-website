/**
 * Verifies a Cloudflare Turnstile token server-side.
 * Returns true (skips verification) if TURNSTILE_SECRET_KEY isn't configured yet,
 * so the contact form keeps working before this is set up — see docs/09-open-questions.md.
 */
export async function verifyTurnstile(token: string | null, remoteIp?: string): Promise<boolean> {
  const secretKey = process.env.TURNSTILE_SECRET_KEY;
  if (!secretKey) return true;
  if (!token) return false;

  const body = new URLSearchParams({ secret: secretKey, response: token });
  if (remoteIp) body.set("remoteip", remoteIp);

  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  if (!res.ok) return false;
  const data = (await res.json()) as { success: boolean };
  return data.success;
}

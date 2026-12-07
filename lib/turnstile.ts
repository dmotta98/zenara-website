export type TurnstileConfig = { secretKey?: string; siteKey?: string; appEnv?: string };
export type TurnstilePolicy = "verify" | "allow-unprotected" | "reject-misconfigured";

/**
 * Pure policy decision. Fail-closed only in prod AND only when the widget is
 * present (site key set); otherwise an unset secret stays permissive so the
 * form keeps working until Unit 4b ships the widget.
 */
export function turnstilePolicy(c: TurnstileConfig): TurnstilePolicy {
  if (c.secretKey) return "verify";
  if (c.appEnv === "prod" && c.siteKey) return "reject-misconfigured";
  return "allow-unprotected";
}

export function readTurnstileConfig(env: NodeJS.ProcessEnv = process.env): TurnstileConfig {
  return {
    secretKey: env.TURNSTILE_SECRET_KEY || undefined,
    siteKey: env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || undefined,
    appEnv: env.APP_ENV || undefined,
  };
}

/**
 * Verifies a Cloudflare Turnstile token server-side.
 * See turnstilePolicy for what happens when TURNSTILE_SECRET_KEY isn't configured.
 * Do not set the secret until Unit 4b ships the widget — see docs/09-open-questions.md.
 */
export async function verifyTurnstile(
  token: string | null,
  remoteIp?: string,
  config: TurnstileConfig = readTurnstileConfig(),
): Promise<boolean> {
  const policy = turnstilePolicy(config);
  if (policy === "reject-misconfigured") {
    console.error("Turnstile: TURNSTILE_SECRET_KEY is missing in prod while the widget is enabled; rejecting.");
    return false;
  }
  if (policy === "allow-unprotected") {
    console.warn("Turnstile: TURNSTILE_SECRET_KEY is not set; contact form is unprotected.");
    return true;
  }
  const secretKey = config.secretKey as string;
  if (!config.siteKey) {
    console.error("Turnstile: secret is set but NEXT_PUBLIC_TURNSTILE_SITE_KEY is missing; the form cannot send a token.");
  }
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

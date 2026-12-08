const EXPIRED = "Tu link venció o ya se usó. Pedí uno nuevo abajo.";
const INVALID = "No pudimos validar tu link. Pedí uno nuevo abajo.";

/**
 * Maps the auth failure signals on /ingresar to a friendly Spanish message.
 * `hash` is only available client-side (Supabase puts error_code there).
 * The raw error_description is deliberately never shown.
 */
export function loginErrorMessage({
  searchParams,
  hash,
}: {
  searchParams: URLSearchParams;
  hash: string;
}): string | null {
  const hashParams = new URLSearchParams(hash.replace(/^#/, ""));
  if (hashParams.get("error_code") === "otp_expired") return EXPIRED;
  const error = searchParams.get("error");
  if (error === "invalid_link" || error === "missing_code") return INVALID;
  if (hashParams.get("error")) return INVALID;
  return null;
}

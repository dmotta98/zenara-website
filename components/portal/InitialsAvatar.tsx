/**
 * Shown when there is neither a usable name nor an email. A middle dot reads as
 * "no data" without implying a letter that belongs to someone else.
 */
export const INITIALS_FALLBACK = "·";

/**
 * Up to two initials: first letter of the first and last words of `fullName`.
 * Falls back to the first letter of `email`, then to INITIALS_FALLBACK.
 * Uses Array.from so accented/astral characters are taken whole.
 */
export function getInitials(fullName?: string | null, email?: string | null): string {
  const words = (fullName ?? "").trim().split(/\s+/).filter(Boolean);
  if (words.length > 0) {
    const first = Array.from(words[0])[0];
    const last = words.length > 1 ? Array.from(words[words.length - 1])[0] : "";
    return (first + last).toLocaleUpperCase("es");
  }
  const emailFirst = Array.from((email ?? "").trim())[0];
  return emailFirst ? emailFirst.toLocaleUpperCase("es") : INITIALS_FALLBACK;
}

/**
 * Decorative profile avatar (the name is already on the page, so it is hidden
 * from assistive tech). Single component so an uploaded photo can replace the
 * initials here later without touching callers.
 */
export function InitialsAvatar({ fullName, email }: { fullName?: string | null; email?: string | null }) {
  return (
    <div
      aria-hidden="true"
      className="flex h-16 w-16 shrink-0 select-none items-center justify-center rounded-full bg-light-brown text-ink font-serif text-2xl font-semibold sm:h-20 sm:w-20 sm:text-3xl"
    >
      {getInitials(fullName, email)}
    </div>
  );
}

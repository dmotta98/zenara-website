# Supabase Auth email templates

Branded HTML for the emails Supabase Auth sends. Supabase does **not** read these files: they are the source of truth that you copy into the Dashboard by hand.

| File | Dashboard template | Subject |
| --- | --- | --- |
| `magic-link.html` | Magic Link | `Tu acceso a Zenara` |
| `confirm-signup.html` | Confirm signup | `Confirmá tu cuenta en Zenara` |

`signInWithOtp` sends **Magic Link** to existing users and **Confirm signup** to first-time users, so both are needed.

## How to apply

Do this in **both** Supabase projects: desa and prod.

1. Supabase Dashboard → select the project → **Authentication → Emails → Templates**.
2. Open the template (Magic Link or Confirm signup).
3. Paste the subject from the table above into **Subject heading**.
4. Replace the whole **Message body** with the content of the matching `.html` file.
5. Save. Send yourself a login from `/ingresar` to check it.

**Whenever a file here changes, re-paste it in desa and prod.** Nothing syncs automatically.

## Rules for editing

- Keep `{{ .ConfirmationURL }}` as the button and fallback link. Don't swap it for a custom token URL: the auth flow (`/auth/callback`) depends on it.
- `{{ .Email }}` is optional and only shown as text.
- Email-client-safe HTML only: table layout, inline styles, no external CSS, JS or web fonts, no tracking pixels.
- The copy says the link expires "en 1 hora", which matches the Supabase default (Email OTP expiration = 3600 s, under Authentication → Providers → Email). If you change that setting, update the copy.
- The logo points at the desa Worker. Switch it to `https://zenara-centro.com/photos/logo-ab095831-160.png` once the custom domain is attached (there is a comment in each file).
- Keep the site's look: header = round logo badge + "Zenara" wordmark (`HeaderNav`), eyebrow + serif heading (`PageIntro`), white card with 24px radius (`Card`), pill button (`Button`), beige footer band (`Footer`). Fonts are named `'Fraunces'` (headings) and `'Hanken Grotesk'` (body) with Georgia / system-sans fallbacks; no web fonts are loaded.
- Button: white bold 20px on terracotta `#B5643C` = 4.33:1, which passes WCAG AA only as large text (bold ≥ 18.66px). Don't shrink the button text or make it regular weight.

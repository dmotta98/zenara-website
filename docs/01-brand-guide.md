# Zenara — Brand Guide

## Logo

- Source: `assets/logo.png` — lowercase "z." mark, rounded/organic letterform.
- Also appears as a circular badge (mark inside a solid-color circle) in `assets/important.png` and `assets/template-coupon.png`. Use the circular badge version for compact spaces (favicon, avatar, coupon).

## Color palette (brand-confirmed)

Raw pixel sampling of `logo.png` and the coupon badge in `template-coupon.png` consistently measured `#A95F3A`. The brand owner confirmed the intended value is `#B5643C` (range `#B05C38–#B86A42`) — likely a color-profile/monitor rendering difference from the raw file bytes. **`#B5643C` is the canonical token going forward.**

| Token | Hex | Usage |
|---|---|---|
| `--color-terracotta` (primary/brand) | `#B5643C` | Logo color, primary buttons, headings accents, section backgrounds (used sparingly, full-bleed), coupon border |
| `--color-cream` (base) | `#F4EDE4` | Page background, logo mark color on dark, card backgrounds — warm off-white, not pure white |
| `--color-beige` | `#F0E4D8` | Secondary backgrounds, section alternation, input backgrounds |
| `--color-light-brown` | `#C99B72` | Secondary accents, hover states, dividers, coupon label text |
| `--color-ink` (text) | `#2B211C` | Primary body text (near-black, warm-toned, not pure `#000`) |
| `--color-white` | `#FFFFFF` | Cards, contrast surfaces, reserved for actual white (vs. `--color-cream` for "off-white" uses) |

Note: the coupon template's outer frame (behind the white card) measured as a distinct, darker brown `#774932` — treat that as a possible `--color-terracotta-dark` shade for shadows/borders if needed, separate from the primary brand token.

Rule from the brief: **beige, white, black (used sparingly), light brown, and the logo's terracotta are the only palette.** No unrelated accent colors (no blues/greens/etc.) anywhere in the UI, including form focus states, links, and price highlights — use terracotta/light-brown for those instead of a default blue.

## Typography

Reference materials use two pairings:
- A **rounded/humanist sans-serif** for body copy and most headings (seen in `important.png`, PDF price list).
- A **serif** for the wordmark "Zenara" in the price list header — reserve serif for the brand name / hero moments only, sans-serif everywhere else.

Suggested web fonts (self-hosted or Google Fonts, both free): `"Fraunces"` or `"Playfair Display"` (serif, wordmark/hero) + `"Nunito"` or `"Poppins"` (sans, body/UI). Final pick to confirm with the user before implementation.

## Tone

Warm, calm, professional, personal (the copy in `important.png` is written in first person singular — "compensaré", "debo reprogramar" — this is a solo practitioner, not a corporate spa). Copy across the site should keep that first-person, close, trustworthy tone.

## Imagery

No treatment/interior photos included in `/assets` yet — flagged in [09-open-questions.md](09-open-questions.md).

# VCOM design system

## Point of view

VCOM is about people meeting around shared interests: watching, talking, belonging. The identity uses **deep violet ink** rather than black, with two "voices" (periwinkle Signal, pink Bloom) that meet in the logo. Mint marks communities and success states. The page spends its boldness on **one** element, the 3D hero. Everything else is flat, quiet and left-aligned.

## Colour

| Token | Hex | Use |
|---|---|---|
| ink | `#17143a` | Dark theme background |
| ink-2 / ink-3 | `#221e52` / `#2e2a66` | Raised surfaces, avatars |
| paper / paper-2 | `#f5f4ff` / `#ebe9fb` | Light theme background, sunk |
| signal | `#5b5bf7` | Primary actions, focus ring, links |
| bloom | `#ff4f9a` | Likes, video, unread badges |
| mint | `#2fd6a6` | Communities, success, security commitments |
| haze | `#a9a5cc` | Muted text on dark |
| danger / warn | `#ff6b6b` / `#ffc857` | Errors, security warnings |

Semantic variables (`--bg`, `--bg-raised`, `--bg-sunk`, `--fg`, `--fg-muted`, `--line`) switch between dark and light themes, following `prefers-color-scheme` or `data-theme`. Body text on ink is #f2f1ff (contrast > 13:1), and muted haze on ink is about 7:1. White on signal is 4.6:1, so it meets AA for normal text.

## Typography

- **Display:** Bricolage Grotesque (variable optical size), tracking −0.025em, line-height 1.05. Hero size is `clamp(2.75rem, 6.5vw, 5.75rem)`.
- **Body:** Atkinson Hyperlegible 400/700, line-height 1.6. It was designed for low-vision readers, which suits an accessibility-first platform.
- **Scale:** 1.25 major third, xs 0.8rem through 5xl 3.815rem.
- **Rules:** sentence case everywhere. No all-caps labels, no eyebrow labels, no single-word colour accents in headlines. Lines are capped at about 70ch (`max-w-xl`/`2xl`).

## Shape, depth, motion

- **Radius by hierarchy:** chip 999px · control 0.75rem · panel 1.25rem · stage 2rem.
- **Shadow:** a single `--shadow-lift` for hovering or raised items only. Most surfaces use a 1px `--line` ring instead.
- **Durations:** fast 120ms, base 220ms, slow 600ms, easing `--ease-out-quint`.
- **Motion budget:** one orchestrated load moment (the hero headline rises line by line). Everything else moves only in response to the user: tab switches, the tilt under the pointer, like toggles. `prefers-reduced-motion` disables all of it globally.

## Z-index

nav 40 · overlay 60 · modal 70 · toast 80.

## Breakpoints

sm 40rem · md 48rem (sidebar appears, bottom nav hides) · lg 64rem (right rail) · xl 80rem.

## Components

| Component | File | Notes |
|---|---|---|
| Button | `components/ui/button.tsx` | primary / secondary / ghost / danger; sm/md/lg; `loading` sets `aria-busy` |
| Field / PasswordField | `components/ui/field.tsx` | label, hint and error wired through `aria-describedby` / `aria-invalid`; show/hide toggle with `aria-pressed` |
| StrengthMeter | `components/auth/strength-meter.tsx` | advisory, `aria-live` |
| OtpInput | `components/auth/otp-input.tsx` | 6 boxes, auto-advance, paste, SMS autofill, arrow keys |
| Turnstile | `components/auth/turnstile.tsx` | explicit render, single-use reset |
| AuthShell | `components/auth/auth-shell.tsx` | calm, animation-free |
| AppShell | `components/layout/app-shell.tsx` | sidebar ≥ md, bottom nav < md, unread badge, `aria-current` |
| SessionWatcher | `components/layout/session-watcher.tsx` | native `<dialog>` expiry warning |
| Skeleton | `.skeleton` utility | loading states |

## 3D standards

- Procedural geometry only (no model downloads), local lights (no HDR fetch, keeps the CSP strict), DPR capped at 1.75, `powerPreference: low-power`.
- Lazy-loaded on the landing page only. Paused off-screen or when the tab is hidden. The SVG fallback shows for reduced motion, no WebGL, or `deviceMemory < 4`.
- The canvas is `aria-hidden`. Meaning always lives in the HTML text.
- Category cards use CSS perspective transforms (mouse only), not WebGL.

## Accessibility checklist (WCAG 2.2 AA target)

Skip link · visible 3px focus ring · labelled inputs and inline errors with `role="alert"` · `aria-live` for counters and timers · 44px minimum touch targets in the bottom nav · keyboard-operable tabs, OTP boxes and dialogs · reduced motion · alt text on images · no information conveyed by colour alone (icons and text accompany colour).

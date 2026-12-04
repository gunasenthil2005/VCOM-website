# Changelog

## 0.2.0 — 2026-12-04 (branch `feature/spectra-app`)

### Added
- **Spectra app integrated as VCOM's signed-in experience** (from `spectra-app.zip`, kept in `archive/`): interest onboarding (`/interests`), home feed (`/home`), explore and search (`/explore`), category pages (`/category/[slug]`), vertical video player, upload UI (`/upload`), notifications (`/notifications`) and profile (`/profile`). The UI is unchanged; only the app name changed from Spectra to VCOM.
- `src/app/(spectra)/layout.tsx`: Spectra's root layout, plus request-time rendering (CSP nonce) and a server-side VCOM session check.

### Changed
- Type-check and lint now run during `next build` again (all clean). CSRF origin check accepts proxy-forwarded hosts.
- Two root layouts: `src/app/(vcom)` (landing, auth, legal, communities, settings) and `src/app/(spectra)` (signed-in app). Each loads only its own fonts and CSS, so neither design affects the other.
- Spectra's shared code lives in `src/spectra/` (components, context, lib, types). Only import paths changed, so names like `Button.tsx`/`button.tsx` can't clash on Windows or macOS.
- After verifying a new account, users go to `/interests`; after login, to `/home`.
- Removed VCOM's own `/home`, `/explore` and `/notifications` pages (Spectra's replace them).
- CSP allows Spectra's sample media hosts (picsum.photos, fastly.picsum.photos, i.pravatar.cc, commondatastorage.googleapis.com).
- Added `framer-motion` (used by Spectra).

## 0.1.5 — 2026-12-04

### Added
- Email via SMTP (e.g. your own Gmail with an App Password): set `SMTP_USER` and `SMTP_APP_PASSWORD`. It takes priority over Resend. Resend's test sender only delivers to the account owner, which caused the 403 at sign-up.
- Welcome email ("Your VCOM account is ready") after a sign-up is verified. A delivery failure doesn't undo the sign-up.

## 0.1.4 — 2026-12-04

### Changed
- CAPTCHA is now behind a switch, `NEXT_PUBLIC_CAPTCHA_ENABLED` (off by default). While off, no widget is shown and the server skips Turnstile verification. Rate limits, the OTP second step and breached-password checks still apply. Turned off because the Turnstile widget wasn't connecting on the Vercel domain.

## 0.1.3 — 2026-12-04

### Security
- Upgraded Next.js 15.5.4 → ~15.5.28 (Maintenance LTS) and React 19.1.1 → ^19.1.2. This fixes CVE-2025-66478 (React2Shell RCE, which made Vercel block the deploy), CVE-2025-55184/CVE-2025-67779 (DoS), CVE-2025-55183 (source exposure) and the October 2026 advisories (`use cache` RCE, image-optimizer RCE via sharp, Server Actions DoS).

## 0.1.2 — 2026-12-04

### Changed
- Preview deploys without a database: auth screens show a notice when the server isn't configured, and the CAPTCHA slot shows a placeholder when no site key is set.
- TEMPORARY: `typescript.ignoreBuildErrors` and `eslint.ignoreDuringBuilds` are on so the first, never-yet-type-checked Vercel build isn't blocked. Remove once typecheck and lint pass.

## 0.1.1 — 2026-12-04

### Changed
- MongoDB setup is now automatic: `autoIndex` is on in production (additive `createIndex`), and the default categories are inserted on first read if missing. A fresh Atlas database works without running `db:indexes` or `db:seed`.

## 0.1.0 — 2026-12-03

### Added
- Project scaffold: Next.js 15, TypeScript strict, Tailwind 4, Vitest, Playwright, ESLint.
- Validated server environment with production guards (no dev OTP, no Turnstile test keys, distinct secrets, https).
- 27 Mongoose models with unique, partial-unique, compound, text and TTL indexes. Index, seed, purge and secret-scan scripts.
- Authentication: registration with pending accounts, OTP verification, login (password then OTP), forgot/reset password, logout and logout-all, session list and revocation, password change, account deletion with a 14-day grace period and restore on login.
- Security: Argon2id, dummy-hash timing defence with response floor, HIBP k-anonymity, password history (5), Turnstile with replay guard, token-bucket rate limiting (Mongo/Upstash), CSRF middleware, nonce CSP, security headers, security log, suspicious-login notices.
- UI: original VCOM identity, landing page with R3F 3D hero and fallbacks, auth screens, category discovery, app shell (desktop and mobile), home feed with text posts and likes, communities, notifications, profile, security settings.
- Docs: README, CLAUDE.md, architecture, database, API, security, design system, tech stack, flowcharts (12), integration, deployment, testing, tasks.

### Fixed
- HIBP unit test false positive: the leak assertion matched "password" inside the API domain name.

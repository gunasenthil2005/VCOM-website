# Changelog

## 0.4.0 — 2026-12-04 (branch `feature/spectra-app`)

### Added
- **Real notifications.** The bell menu, the notifications page, the sidebar count and the bottom-nav dot now come from MongoDB for the signed-in user only. The sample notifications and creator profiles are gone.
- **Live updates** over Server-Sent Events (`/api/notifications/stream`). New, removed and read notifications show up within about two seconds without a refresh. If the stream can't connect, the page falls back to polling, and it also rechecks when the tab regains focus.
- **Follows and follow requests** (`POST/DELETE /api/users/:id/follow`, `POST /api/follow-requests/:id`):
  - Following a public account starts at once.
  - Following a private account sends a request the receiver can accept or reject.
  - Every request is stored in the new `follow_requests` collection with sender, receiver, status and time.
  - Accepting updates both users' follower and following counts and tells the sender.
- **Follow button** on user profiles (`/profile/<username>`): Follow, Request to follow, Requested or Following. It also lets you answer a request that person sent you. Counts there are live, and a private account's posts are visible to approved followers.
- **Categories:** All, Follows, Likes, Comments, Follow requests. Each shows only its own kind.
- **Real dates:** days are headed "Today", "Yesterday" or the weekday, each with the full date and year (no more "Earlier"). Each item shows its time, newest first.
- **Profile pictures:** a user's picture appears only if they uploaded one. Otherwise the space stays empty but aligned, and a new picture shows the next time the list loads.
- Loading, empty (per category) and error states with retry. "Show older notifications" for paging.
- Integration tests with three accounts (18), unit tests for date grouping (3), and a 33-check multi-account browser run.

### Changed
- Likes and comments create exactly one notification each (dedupe key). An unlike removes its notification.
- The "New videos" filter is replaced by "Follow requests", as requested.
- The purge job also removes follow requests.
## 0.3.0 — 2026-12-04 (branch `feature/spectra-app`)

### Added
- **Real profile data.** The Spectra profile, top bar and home greeting now show the signed-in user's name, username, user ID and picture from MongoDB. The demo user (`CURRENT_USER`) is gone.
- **Live counts.** Followers, following and posts come from `countDocuments` on every load (0 when there are none).
- **Profile picture.** Click the avatar to upload or replace it. It's cropped and resized to 512 px in the browser, stored in the new `profile_images` collection (max 1 MB, JPEG/PNG/WebP checked by magic bytes) and shown straight away.
- **Edit profile.** Name, username (live availability check, unique, case-insensitive) and bio. The user ID never changes and no new user record is created.
- **Account activity.** Shows account created, last login, password last changed, logged-in device count, a timeline of sign-ins, logouts, password and profile changes, and per-device sessions with "Sign out". Passwords are never logged.
- **Settings page** (`/account`, Instagram-style): account information, edit profile, preferences, privacy, security and password, login activity, devices and sessions, notifications, log out.
- **Log out** on the profile and Settings pages. It ends the session server-side, records the logout and returns to `/auth/login`. Protected pages redirect until you sign in again.
- APIs: `GET/PATCH /api/me`, `PUT/DELETE /api/me/avatar`, `GET /api/users/:id/avatar`, `PATCH /api/me/preferences`.
- Security events: `password_set`, `profile_updated`, `username_changed`, `avatar_updated`, `preferences_updated`.
- 12 integration tests in `tests/integration/profile.test.ts`.

### Changed
- Activating an account sets `lastLoginAt` and records `password_set`.
- Like and comment notifications respect the user's notification preferences.
- `/account` is a protected route.
- Profile header: action buttons sit under the name until the screen is wide enough, so they no longer overlap the username.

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

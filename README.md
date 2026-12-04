# VCOM

A short-video and interest-community platform with a strong focus on account security: watch and make short videos, discuss things in communities, and message people. Built with Next.js, MongoDB Atlas and an original 3D-accented design.

> **Status (0.1.0):** the authentication, security core, landing page, category discovery and a first slice of the app (feed, communities, notifications, settings) are implemented. Short-video upload, threads, search and messaging are **not built yet**. Their nav entries show a clear "Not built yet" screen. See [`docs/TASKS.md`](docs/TASKS.md).

## Features

**Implemented**
- Sign-up with email **or** phone, unique case-insensitive usernames, reserved/impersonating names blocked, age gate, ToS/Privacy acceptance, CAPTCHA, OTP activation
- Sign-in with username, email or phone, then a one-time code (choose email or SMS when both are verified)
- Exact generic failure message, dummy-hash timing defence, response-time floor
- Argon2id hashing, HIBP breached-password check (k-anonymity), last-5 password history, strength meter
- Forgot/reset password with no account enumeration, single-use reset authorisation, all sessions revoked afterwards
- Server-side sessions: 30-min idle / 24 h absolute (7 days with "Keep me signed in"), expiry warning, device list, revoke one or all, security activity log, new-network alerts
- Distributed rate limiting (MongoDB or Upstash) with 429 and `Retry-After`; CSRF protection; nonce CSP; security headers
- Account deletion: password, typed confirmation, CAPTCHA and OTP, then a 14-day grace period with restore on sign-in, and a purge job
- Landing page with an interactive Three.js hero (SVG fallback for reduced motion or no WebGL)
- Category discovery: 24 topics, search, multi-select, skip; stored interests drive the feed
- Rule-based home feed, text posts with hashtags, edit/delete, likes, comments API; profiles; communities (create, join, request access, leave); notifications with filters

## Tech stack

Next.js 15 · TypeScript · Tailwind CSS 4 · React Three Fiber · Motion · MongoDB Atlas + Mongoose · Argon2id · Zod · Cloudflare Turnstile · HIBP · Resend / Twilio · Vitest · Playwright · Vercel. Details: [`docs/TECH_STACK.md`](docs/TECH_STACK.md).

## Quick start

```bash
npm install
cp .env.example .env.local     # set MONGODB_URI + two random secrets
npm run db:indexes && npm run db:seed
npm run dev
```
In development, OTP codes are printed in the terminal until you add email or SMS provider keys.

## Environment variables

| Variable | Required | Notes |
|---|---|---|
| `APP_URL` | ✓ | https in production |
| `MONGODB_URI`, `MONGODB_DB_NAME` | ✓ | `vcom_dev` / `vcom_prod` |
| `AUTH_SECRET`, `OTP_HMAC_SECRET` | ✓ | ≥ 32 chars, different from each other |
| `NEXT_PUBLIC_CAPTCHA_SITE_KEY`, `CAPTCHA_SECRET_KEY` | ✓ | Turnstile (test keys for dev only) |
| `EMAIL_PROVIDER_API_KEY`, `EMAIL_FROM_ADDRESS` | prod | Resend |
| `SMS_PROVIDER_ACCOUNT_SID`, `SMS_PROVIDER_API_KEY`, `SMS_SENDER_ID` | for phone | Twilio (paid) |
| `RATE_LIMIT_STORE_URL`, `RATE_LIMIT_STORE_TOKEN` | optional | Upstash Redis REST |
| `MEDIA_STORAGE_*` | later | Cloudinary (Phase 8) |
| `DEV_OTP_CONSOLE` | dev only | must be unset in production |

## Testing

```bash
npm run typecheck && npm run lint
npm test            # unit + integration (in-memory MongoDB, real Argon2id)
npm run test:e2e    # Playwright, 6 browser/device profiles
```
Current results and the coverage map are in [`docs/TESTING.md`](docs/TESTING.md).

## Deployment

See [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) for Atlas, GitHub and Vercel setup. Vercel Hobby is for non-commercial use only.

## Documentation

[Architecture](docs/ARCHITECTURE.md) · [Database](docs/DATABASE.md) · [API](docs/API.md) · [Security](docs/SECURITY.md) · [Design system](docs/DESIGN_SYSTEM.md) · [Flowcharts](docs/FLOWCHARTS.md) · [Integration](docs/INTEGRATION.md) · [Tasks](docs/TASKS.md) · [Changelog](docs/CHANGELOG.md)

## Known limitations

- No `npm install` / build / integration / e2e run yet. The build environment had no package-registry access. Unit tests (30/30) were executed.
- Media uploads, short-video player, threads, search, messaging, follow, bookmarks, reports/moderation, profile editing and MFA are pending.
- Legal pages are placeholders.
- Messages will **not** be end-to-end encrypted. Recommendations are rule-based, not ML.

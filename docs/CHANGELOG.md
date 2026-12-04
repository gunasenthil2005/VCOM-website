# Changelog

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

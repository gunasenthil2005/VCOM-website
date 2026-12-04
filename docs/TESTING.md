# VCOM testing

## Strategy

| Layer | Tool | Location | What it proves |
|---|---|---|---|
| Unit | Vitest | `tests/unit` | Pure security primitives: OTP, HMAC binding, CSPRNG distribution, HIBP k-anonymity, token bucket, session windows, strength scoring, non-blocking timing floor |
| Integration | Vitest + mongodb-memory-server + real Argon2id | `tests/integration` | Real route handlers against real Mongoose models. Cookies, CAPTCHA, HIBP and delivery are stubbed. |
| End-to-end | Playwright | `tests/e2e` | Rendering, keyboard access, reduced-motion fallback, redirects, CSRF rejection across Chrome, Firefox, Safari, iPad, Pixel 7 and iPhone 14 |

## Commands

```bash
npm install
npm run typecheck && npm run lint
npm test                 # unit + integration (downloads a MongoDB binary on first run)
npm run dev & npm run test:e2e
npm run build
npm run secrets:scan
npm audit --omit=dev
```

## Results so far

**2026-12-04, notifications (0.4.0), Vercel Sandbox:**

- `tsc --noEmit`: **0 errors**. `next lint`: **clean**. `next build`: **passed**.
- `vitest run`: **9 files, 75 tests passed**. The new `notifications.test.ts` (18 tests) uses three accounts and covers:
  - no sample data;
  - public follow, with one notification and live counts;
  - unfollow removes the follow and its notification;
  - private request stored as pending, duplicates refused;
  - only the receiver can answer, and accept updates the counts and tells the sender;
  - reject and withdraw;
  - statuses persist after logout;
  - like dedupe and unlike;
  - comment preview;
  - newest-first and ownership;
  - uploaded picture only, including after a change;
  - mark read;
  - unknown category (422);
  - the stream requires sign-in and pushes a new event when another user acts.
- `notification-time.test.ts` (3) covers Today/Yesterday/weekday labels with the year, and day grouping.
- **Multi-account browser run, 33/33 checks.** Headless Chromium on `next dev` with an in-memory MongoDB. asha watches in the browser; bilal and chen act through the API. Checked:
  - empty state;
  - unread badge appears on Home with no refresh;
  - follow, request, like and comment appear live on the open page;
  - no image for a user without a picture;
  - Accept clicked in the UI, then counts become 2 and 1;
  - every category tab shows only its own kind;
  - each user sees only their own notifications;
  - real date headers;
  - updated picture appears;
  - signed out → login page, and after signing in again the request still shows Accepted;
  - `follow_requests` documents have sender, receiver, status and time;
  - mobile layout.

**2026-12-04, profile and account (0.3.0), Vercel Sandbox:**

- `tsc --noEmit`: **0 errors**. `next lint`: **clean**.
- `vitest run`: **7 files, 54 tests passed**. New in `profile.test.ts`: real data with zero counts, live counts, edit in place, duplicate username (409), unknown field (422), avatar stored and served from MongoDB and replaced (not duplicated), non-image rejected, preferences saved, wrong current password rejected, password change logged without the password, logout revokes the session.
- In a browser against `next dev` and an in-memory MongoDB, with a test account:
  - the profile shows the real name, username, ID, 0/0/0 counts, dates and 1 device;
  - the avatar uploads and shows in the top bar;
  - the rename keeps the same ID and shows on the home greeting;
  - the privacy toggle saves and is logged;
  - requests without the CSRF header get 403;
  - Log out goes to `/auth/login`, after which `/api/me` returns 401 and `/profile`, `/account` and `/home` redirect.

**2026-12-04, branch `feature/spectra-app`, run in a Vercel Sandbox (real `npm install`):**

- `tsc --noEmit`: **0 errors**, after fixing 4: an argon2 const enum, two strict-index cases in Spectra's `data.ts` (type-only) and the test setup.
- `next lint`: **no warnings or errors**. `react/no-unescaped-entities` is off; it only flagged apostrophes in text.
- `vitest run`: **6 files, 42 tests passed**, including all integration tests against an in-memory MongoDB with real Argon2id.
  - Timing test: invalid-login medians were 488.1, 477.4 and 471.7 ms (spread 16.5 ms).
- `next build` with type-checking and linting enabled: **passed**. The temporary ignore flags are removed.
- End-to-end in a browser against `next dev` with an in-memory MongoDB:
  - register → OTP (dev console) → `/interests` (Spectra) → pick 3 → `/home` (Spectra feed, images load).
  - `/explore`, `/upload`, `/notifications`, `/profile`, `/category/gaming`, `/settings/security` and `/communities` all return 200 while signed in. Every Spectra route redirects to `/auth/login` when signed out.
- Found and fixed: the CSRF origin check rejected same-origin requests behind a reverse proxy. It now also accepts X-Forwarded-Host/Proto.
- Known, not caused by the integration: Spectra's sample clips return 403 from Google's bucket, so the player shows its offline fallback.


**Run on 2026-12-03 in the Claude workspace:**

- Unit tests: **30 / 30 passed**. They ran through Node's built-in test runner with a small `vitest` → `node:test` shim, because Vitest itself couldn't be installed. The test files are unchanged and run under real Vitest with `npm test`.
  - The first run caught a real test bug. The leak check flagged the word "password" inside the HIBP domain name. The test now checks a distinctive password and the exact `/range/XXXXX` URL shape.
- Mermaid diagrams: 12 / 12 rendered with mermaid-cli.
- Syntax check: all 118 `.ts`/`.tsx` files parse cleanly with the TypeScript 6 compiler (transpile diagnostics).
- Strict type-check (`strict`, `noUncheckedIndexedAccess`): **passed** for the 9 dependency-free core modules: crypto, OTP core, HIBP, password strength, timing, token bucket, session policy, reserved usernames, categories. The full `tsc --noEmit` needs the installed Next/Mongoose/React types.
- Secret scan (`npm run secrets:scan`): **no secrets found**.

**Not yet executed** (no network for `npm install`):

- Integration tests: `tests/integration/auth.test.ts` and `timing.test.ts`
- Playwright e2e
- `tsc --noEmit`, ESLint, `next build`, `npm audit`

Record the results here after the first local run. Don't mark them as passed until they actually pass.

## Coverage map against the requirements

| Requirement | Test |
|---|---|
| Successful registration | integration: registration › creates a pending account… |
| Duplicate username (case-insensitive) | integration: rejects a duplicate username |
| Duplicate email (no enumeration) | integration: does not reveal that an email is already registered |
| CAPTCHA failure | integration: rejects a wrong captcha |
| Compromised password | integration: rejects a breached password; unit: HIBP |
| Invalid / correct credentials, exact message | integration: login › generic message; requires OTP |
| Incorrect OTP, OTP reuse | integration: rejects OTP reuse and incorrect OTPs; unit: OTP |
| Expired OTP, lockout, cooldown | unit: OTP verification |
| Rate limit + Retry-After | integration: rate-limits repeated attempts; unit: token bucket |
| NoSQL injection | integration: rejects NoSQL operator injection |
| Password reset, history reuse, session revocation | integration: password reset |
| Timing-attack mitigation | integration: timing.test.ts (median comparison) |
| Session expiry | unit: session policy |
| CSRF | e2e: cross-site POST rejected |
| Reduced motion / WebGL fallback | e2e: reduced motion |
| Still to write | duplicate phone, OTP resend abuse, logout/revocation API, account deletion, unauthorized message/profile access, token tampering, malicious upload, feed/communities functional tests |

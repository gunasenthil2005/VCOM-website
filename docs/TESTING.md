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

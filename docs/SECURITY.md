# VCOM security design

This describes what is **implemented** in the code. Anything not yet built is listed under *Limitations*.

## Authentication design

- **Server-side sessions** (not JWT). The browser holds only an opaque 256-bit random token in an `HttpOnly; Secure; SameSite=Lax` cookie (`__Host-` prefix in production). MongoDB stores `SHA-256(token)`, so a database leak doesn't yield usable cookies.
- **Two steps for every sign-in:** password, then a one-time code to a verified email or phone. No session exists until the OTP step succeeds (`src/app/api/auth/login/route.ts` never calls `createSession`).
- A **new token is issued on every authentication** and any previous cookie for that browser is revoked (session-fixation defence).
- Pending flows are bound to the browser by a separate HttpOnly `pending` cookie, never by an id the client can choose.

## Password hashing

- **Argon2id** via `@node-rs/argon2`: memory 19 MiB, 2 iterations, parallelism 1, 32-byte output. These are the OWASP Password Storage Cheat Sheet baseline values. Each hash gets a unique random salt, stored in the PHC string.
- Hashing runs on the libuv thread pool, so the event loop isn't blocked.
- Passwords are 12–128 characters. Longer input is **rejected, never truncated**. There are no composition rules. Pasting and password managers are supported.
- `passwordHash` is `select: false` in the schema, so it is never returned unless a query explicitly asks for it, and it never appears in an API response.

## Breached-password check (HIBP k-anonymity)

`src/lib/security/hibp.ts` computes `SHA-1(password)` locally and sends only the **first 5 hex characters** to `api.pwnedpasswords.com/range/{prefix}` with `Add-Padding: true`. The 35-character suffix is matched locally. A unit test asserts that neither the password nor the full hash leaves the process.

**Limitation (by design):** this detects passwords that appear in *known public breach corpora*. It cannot tell whether a password is in use on any other website, and VCOM never tries to retrieve passwords from GitHub, Instagram, Google or anywhere else. If HIBP is unreachable, the check **fails open** and logs a warning, to keep sign-up available. Change this in `checkNewPassword` if you prefer fail-closed.

## Password history

- `password_history` stores Argon2id hashes of the **last 5** passwords, including the current one. It is written on activation, change and reset.
- A new password is verified against each retained hash with Argon2id. Plaintext is never stored.
- Older entries are trimmed. There are no forced periodic changes (NIST SP 800-63B).

## Timing-attack and enumeration defences (login)

| Scenario | Work performed |
|---|---|
| Correct user, wrong password | 1 × Argon2id verify (real hash) |
| Unknown user, any password | 1 × Argon2id verify (**precomputed dummy hash, same parameters**) |
| Malformed identifier | 1 × Argon2id verify (dummy) |
| Correct user, correct password | 1 × Argon2id verify, then the OTP challenge |

- No early return between lookup and verification.
- Every credential failure returns **the same status (401), body and headers**, with the exact message *"Check if username and password is correct."*
- Every response is padded to a **450 ms floor plus up to 60 ms jitter** using a timer, so the event loop isn't blocked. The floor is above typical Argon2id + DB time, so variance is smoothed without creating a DoS amplifier.
- Security logging and OTP delivery run in `after()`, after the response is sent, so they add no measurable time to the response.
- **Registration:** a contact that is already verified gets the *same* 201 response and the same verification screen. A decoy challenge is created, the password is still hashed, and the real owner gets a notice instead.
- **Password reset:** always the same generic response. A non-deliverable decoy challenge is created when no account matches, and the verify screen never shows a masked contact.
- **Not claimed:** identical response times. Database load, network and cold starts still vary. `tests/integration/timing.test.ts` compares the **median** latency of the three invalid scenarios and requires the spread to be < max(40 ms, 10 %).
- **Known residual leak:** username availability is public by design (the sign-up availability check). It is rate-limited.

## CAPTCHA

Cloudflare Turnstile protects registration, login, forgot-password, account deletion and OTP resend from the 3rd send onward. Tokens are verified **server-side** (`siteverify`) and checked against the expected `action`. They are also recorded as `SHA-256(token)` with a 10-minute TTL in `captcha_tokens`, so a token can't be replayed across our endpoints. Production startup fails if Turnstile test keys are configured.

## OTP security

- 6 digits from `crypto.randomInt` (CSPRNG, no modulo bias).
- Stored value: `HMAC-SHA256(OTP_HMAC_SECRET, challengeId | purpose | code)`. The code is bound to its challenge and purpose, and a database leak can't be brute-forced offline without the server secret. Plaintext codes are never stored.
- Codes expire after 5 minutes. A challenge lasts 15 minutes. A TTL index removes old records.
- 5 attempts per code, then locked. Resend has a 60 s cooldown, with at most 5 sends per challenge. Token buckets apply per challenge (3 / 15 min) and per IP (10 / h).
- Issuing a new code replaces the old HMAC. Starting a new challenge consumes older open challenges of the same purpose.
- Success consumes the challenge atomically (`updateOne … consumedAt: null`), so a code can't be reused.
- Dev-only console delivery requires `NODE_ENV=development` **and** `DEV_OTP_CONSOLE=true`. `env.ts` refuses to start production with it enabled, and delivery throws in production when no provider is configured.

## Rate limiting

Token bucket algorithm (`src/lib/rate-limit/token-bucket.ts`):

- **capacity** = largest burst allowed
- **refillPerSec** = continuous refill rate, never above capacity
- **cost** = tokens consumed per request (default 1)
- A request is **rejected** when the refilled balance is below the cost. The response is 429 with `Retry-After = ceil((cost − balance) / refill)`.

| Policy | Capacity | Refill | Key |
|---|---|---|---|
| loginIp | 20 | 20 / 15 min | client IP |
| loginAccount | 5 | 5 / 15 min | normalised identifier |
| register | 5 | 5 / h | IP |
| otpSend | 3 | 3 / 15 min | challenge |
| otpSendIp | 10 | 10 / h | IP |
| otpVerify | 10 | 10 / 15 min | challenge and IP |
| forgot | 5 | 5 / h | IP and identifier |
| usernameCheck | 30 | 1 / 2 s | IP |
| write (posts/comments/communities) | 20 | 20 / 5 min | user |
| sensitive (password change, deletion) | 5 | 5 / h | user |
| search / message / upload | 30 / 30 / 10 | 1/s, 1/2 s, 10/h | user (for later phases) |

**Store:** the default is MongoDB, where one atomic `findOneAndUpdate` with an update pipeline refills and consumes in a single server-side step, with a TTL clean-up. Upstash Redis REST (Lua `EVAL`) is used instead when `RATE_LIMIT_STORE_URL` is set. In-memory counters are used **only** in unit tests. If the store fails, authentication policies fail **closed** and low-risk reads fail open.

**No permanent lockouts.** The per-identifier bucket refills, so an attacker can only delay a victim for up to 15 minutes. Combined with the per-IP bucket and CAPTCHA, this limits credential stuffing.

## Session management

- Standard session: 30 min idle, 24 h absolute. Remember me: 7 days. **Enforced on the server** (`sessionState()`), and the TTL index removes expired records.
- The idle window slides at most once a minute and never past the absolute limit. The client shows a warning 2 minutes before expiry.
- Logout, logout from all devices, and revoking an individual session are supported. A password change revokes all *other* sessions. A password reset or account deletion revokes *all* sessions.
- Each session record stores a truncated IP (/24 IPv4, /48 IPv6) and the browser/OS for the device list. Raw IPs are never stored.
- A suspicious-login check flags a sign-in from a network prefix never seen on the account, producing a notification and an email/SMS notice.

## Access control

- Every authenticated route uses `authedRoute()`, which runs `requireAuth()` and checks the session in the database on each request.
- **Ownership lives in the query filter** (`{ _id, userId: me }` / `{ _id, authorId: me }`). A modified id from another user matches nothing and returns 404, which prevents IDOR.
- Community roles are owner, moderator and member. Membership checks happen on the backend before posting to a community.

## CSRF, XSS, headers

- **CSRF:** SameSite=Lax cookies, plus middleware that rejects state-changing `/api` requests unless the `Origin` (or `Referer`) matches the site **and** the `X-VCOM-Request: 1` header is present. That header forces a CORS preflight that other origins can't pass.
- **XSS:** React escapes all user text. There is no `dangerouslySetInnerHTML`. The CSP is nonce-based with `strict-dynamic`, plus `object-src 'none'` and `frame-ancestors 'none'`.
- **Headers:** HSTS, `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, COOP and `Permissions-Policy`. API responses carry `Cache-Control: private, no-store`.

## NoSQL injection and mass assignment

All input is parsed by **strict Zod schemas** into primitives. Unknown keys are rejected, and an object such as `{"$ne": null}` fails validation (422, covered by an integration test). Documents are built from named fields only and never from `req.body` spread, which prevents mass assignment. Mongoose `strictQuery` is on.

## Request limits and error handling

JSON bodies are limited to 64 KiB. Errors use a uniform `{ ok:false, error:{ code, message } }` envelope. Internal errors are logged without stack traces or values, and clients get a generic 500.

## Threat model (summary)

| Threat | Mitigation |
|---|---|
| Credential stuffing / brute force | CAPTCHA, IP and identifier buckets, OTP second step, breached-password block |
| Account enumeration | Dummy hash, uniform failures, timing floor, decoy challenges |
| OTP guessing / flooding | 5 attempts, 5-min expiry, cooldown, per-challenge and per-IP buckets |
| Session theft / fixation | HttpOnly Secure cookies, hashed tokens, rotation, idle/absolute expiry, revocation |
| CSRF | SameSite, Origin check, custom header |
| XSS | React escaping, nonce CSP |
| IDOR | Ownership in every query filter |
| DB leak | Argon2id, hashed tokens, HMAC'd OTPs, no secrets in collections |
| Malicious uploads | **Planned** (Phase 8): type/size allow-list, signature check, owner-scoped folders |

## Limitations

- **CAPTCHA is currently switched off** (`NEXT_PUBLIC_CAPTCHA_ENABLED` unset). Bot protection relies on the rate limits and OTP step until it is re-enabled.

- Authenticator-app MFA and recovery codes are **not implemented** (the schema fields are reserved).
- Media upload validation is **not implemented** because no storage credentials are configured.
- Email/phone change flows are **not implemented**. The OTP purposes exist.
- The timing floor reduces observable differences. It does not eliminate them under heavy load.
- No WAF or bot management beyond Turnstile. Add Vercel Firewall rules for production.
- Legal pages are placeholders and need legal review.
- Dependency audit (`npm audit`) must be run after install. It couldn't run in the build environment.

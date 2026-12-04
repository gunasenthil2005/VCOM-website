# VCOM API

Base path is `/api`. Requests and responses are JSON.

**Envelope**
```json
{ "ok": true,  "data": { } }
{ "ok": false, "error": { "code": "validation", "message": "…", "fields": { "password": "…" } } }
```

**Every POST/PUT/PATCH/DELETE** must send `Content-Type: application/json` and `X-VCOM-Request: 1`, and must come from the same origin. Otherwise the request gets a 403 (CSRF protection). Bodies over 64 KiB get a 413. Unknown body keys get a 422.

**Error codes:** `bad_request` 400 · `captcha` 400 · `otp_invalid` 400 · `otp_expired` 400 · `invalid_credentials` 401 · `unauthenticated` 401 · `forbidden` 403 · `reauth_required` 403 · `not_found` 404 · `conflict` 409 · `payload_too_large` 413 · `validation` 422 · `rate_limited` 429 (+ `Retry-After`) · `otp_locked` 429 · `internal` 500 · `unavailable` 503.

**Pagination:** cursor based, `?cursor=<lastId>&limit=1..50` (default 20). The response includes `nextCursor` (null at the end).

## Authentication

| Method & path | Auth | Rate limit | Body → Response |
|---|---|---|---|
| `POST /auth/register` | – | register (IP) | `{fullName, username, contactType: "email"\|"phone", email?, phone?, password, confirmPassword, dateOfBirth: "YYYY-MM-DD", acceptTerms: true, acceptPrivacy: true, captchaToken}` → 201 `{next:"/auth/verify", channel, masked}` and sets the pending cookie. The response is identical when the contact is already registered. |
| `GET /auth/username-available?u=` | – | usernameCheck | → `{available, reason}` |
| `POST /auth/login` | – | loginIp + loginAccount | `{identifier, password, rememberMe?, captchaToken}` → 200 `{next, otpRequired:true, autoSent, options:[{channel, masked}]}` or 401 `invalid_credentials` with *"Check if username and password is correct."* No session is created. |
| `GET /auth/otp/state` | pending cookie | – | → `{purpose, channel, options, codeExpiresAt, resendAvailableAt, attemptsLeft}` (masked contacts are omitted for reset) |
| `POST /auth/otp/send` | pending cookie | otpSend + otpSendIp | `{channel?, captchaToken?}` (CAPTCHA required from the 3rd send) → `{masked, codeExpiresAt, resendAvailableAt}` |
| `POST /auth/otp/verify` | pending cookie | otpVerify | `{code:"123456"}` → `{next}`: register → `/discover` with a session; login → `/discover` with a session; reset → `/auth/reset-password` with the reset cookie; delete → `/auth/deleted` |
| `POST /auth/forgot-password` | – | forgot (IP + identifier) | `{identifier, captchaToken}` → always `{next:"/auth/verify", message}` |
| `POST /auth/reset-password` | reset cookie | – | `{password, confirmPassword}` → `{next:"/auth/login?reset=1"}`. Revokes all sessions and does not sign the user in. |
| `POST /auth/logout` | optional | – | `{all?: boolean}` → `{next}` |
| `GET /auth/session` | optional | – | → `{authenticated, user?, expiresAt?, warnBeforeMs?}` (also slides the idle window) |

## Account

| Method & path | Auth | Notes |
|---|---|---|
| `GET /me` | ✓ | Your profile: `id`, `username`, `fullName`, `avatarUrl`, `bio`, `account{email, emailVerified, phone, phoneVerified, createdAt, passwordChangedAt, lastLoginAt}`, live `stats{followers, following, posts}`, `privacy`, `preferences`, active `sessions[]`, `activity[]` (last 100 events). No password material. |
| `PATCH /me` | ✓, write limit | Strict `{fullName?, username?, bio?}`. Username must be free (case-insensitive) → else **409**. Updates your own record in place; the id never changes. |
| `PUT /me/avatar` | ✓, upload limit | Raw image body (JPEG/PNG/WebP by magic bytes, ≤ 1 MB) → stored in `profile_images`; returns `{me}`. **422** for non-images. |
| `DELETE /me/avatar` | ✓ | Removes your picture (falls back to initials). |
| `GET /users/:id/avatar` | ✓ | Serves a stored picture (`nosniff`, sandboxed CSP, private cache). |
| `PATCH /me/preferences` | ✓, write limit | Strict `{privacy?{isPrivate, showInterests}, preferences?{messagePermission, personalizedRecommendations, saveSearchHistory, notify{follows, likes, comments, messages, community}}}`. |
| `GET /account/sessions` | ✓ | Active sessions (device, network prefix, last active, `current`) plus the last 30 security events |
| `DELETE /account/sessions/:id` | ✓ | Revokes one of **your** sessions (filtered by userId) |
| `POST /account/password` | ✓, sensitive limit | `{currentPassword, password, confirmPassword}`. Checks strength, HIBP and history, then revokes your other sessions. |
| `POST /account/delete` | ✓, sensitive limit | `{password, confirmText:"DELETE", captchaToken}` → `{next:"/auth/verify"}` and starts the deletion OTP |

## Categories & interests

| Method & path | Auth | Notes |
|---|---|---|
| `GET /categories` | – | `{categories:[{id, slug, name, description, icon, hue, sensitive, communityCount, followerCount, trending, following}]}`. `trending` is the top 5 by real 7-day activity (> 0). |
| `GET /interests` | ✓ | `{categoryIds}` |
| `PUT /interests` | ✓, write | `{categoryIds: string[] ≤30}` replaces the whole set (empty = skip) → `{added, removed, total}` |

## Posts

| Method & path | Auth | Notes |
|---|---|---|
| `GET /posts?cursor&limit` | ✓ | Rule-based home feed `{items, nextCursor, source:"personal"\|"recent"}` |
| `POST /posts` | ✓, write | `{caption, categoryId?, communityId?}` (text posts; you must be a member to post in a community) → 201 `{post}` |
| `PATCH /posts/:id` | ✓ author | `{caption}` |
| `DELETE /posts/:id` | ✓ author | Soft delete |
| `POST /posts/:id/like` / `DELETE` | ✓ | Idempotent → `{liked, likeCount}`; notifies the author |
| `GET /posts/:id/comments` | ✓ | Flattened tree ordered by path |
| `POST /posts/:id/comments` | ✓, write | `{body, parentId?}`, max depth 8; notifies the author or the parent commenter |

## Communities

| Method & path | Auth | Notes |
|---|---|---|
| `GET /communities?category&q` | ✓ | Public and restricted communities only, with your membership status |
| `POST /communities` | ✓, write | `{name, description?, categoryId, visibility, rules?}` → 201. The name is unique and case-insensitive. Health topics get a default disclaimer rule. |
| `POST /communities/:id/membership` | ✓, write | Joins a public community or requests access to a restricted one → `{status}` |
| `DELETE /communities/:id/membership` | ✓ | Leave (owners must transfer ownership first) |

## Notifications

| Method & path | Auth | Notes |
|---|---|---|
| `GET /notifications?category=all\|follows\|likes\|comments\|requests&cursor&limit` | ✓ | Your own social notifications, newest first: `{items, nextCursor, unread}`. Each item: `id, type, read, createdAt` (stored time), `actor{id, username, name, avatarUrl}` (`avatarUrl` is null unless they uploaded a picture), `message`, `preview`, `postId`, `request{id, status}` (follow requests), `relationship` (you → actor). Unknown category → 422. Legacy `?filter=unread\|security` still works. |
| `POST /notifications` | ✓ | `{ids?: string[]}` or `{all: true}` → `{marked, unread}` |
| `GET /notifications/stream` | ✓ | Server-Sent Events. `event: notifications` with `{unread}` whenever your notifications change. Each connection lasts ~25 s and the browser reconnects (`retry: 2000`). |

## Follows

| Method & path | Auth | Notes |
|---|---|---|
| `GET /users/:id/follow` | ✓ | `{state: self\|following\|requested\|none}` |
| `POST /users/:id/follow` | ✓, write limit | Public account → `{state: "following"}` at once; private account → `{state: "requested"}` (pending request). Idempotent: repeating never duplicates the follow, the request or the notification. Can't follow yourself (422); blocked or missing account → 404. |
| `DELETE /users/:id/follow` | ✓, write limit | Withdraws a pending request or unfollows; removes the matching notification. Idempotent. |
| `POST /follow-requests/:id` | ✓, write limit | `{action: "accept"\|"reject"}`. Receiver only (others get 404); answering twice → 409. Accepting starts the follow, updates both counts and notifies the sender. |

## Planned (not implemented)

`/media/sign` (Cloudinary signed upload) · `/search` · `/communities/:id/threads`, `/threads/:id`, `/votes` · `/conversations`, `/messages` · `/users/:username/follow` · `/bookmarks` · `/reports`, `/moderation/*` · `/account/profile`, `/account/contacts`, `/account/export`, `/account/mfa`. See `docs/TASKS.md`.

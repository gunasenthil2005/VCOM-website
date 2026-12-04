# VCOM database (MongoDB Atlas)

- **Databases:** `vcom_dev` and `vcom_prod`. Use separate Atlas database users per environment, each with `readWrite` on its own database only.
- **Models:** `src/models/{user,auth,content,social}.ts`. All references use `ObjectId`.
- **Indexes:** Mongoose `autoIndex` is on in every environment, so each model's indexes are created (additively, never dropped) the first time it is used. `npm run db:indexes` does the same on demand. Default categories are inserted on first read if missing (`$setOnInsert`, existing documents untouched).
- **Connection:** `src/lib/mongodb/connect.ts` caches the connection on `globalThis` so Vercel serverless functions reuse it (pool size 10).
- **Access:** only route handlers and server components touch the database. The browser never connects to MongoDB.

## Collections

Notation: **R** = required, **U** = unique index, **TTL** = expiring index.

### users
| Field | Type | Notes |
|---|---|---|
| username | String R ≤30 | display form |
| usernameLower | String R | **U** `uniq_username_ci`, case-insensitive uniqueness |
| fullName | String R ≤80 | |
| email / emailVerified | String, Boolean | **U partial** `{email}` where `emailVerified: true` |
| phone / phoneVerified | String (E.164), Boolean | **U partial** `{phone}` where `phoneVerified: true` |
| passwordHash | String R, `select:false` | Argon2id PHC string |
| passwordChangedAt | Date | |
| dateOfBirth | Date, `select:false` | age gate ≥ 13 |
| role | `user`/`admin` | |
| status | `pending`/`active`/`deactivated`/`pending_deletion`/`suspended` | |
| pendingExpiresAt | Date | **TTL 0** removes abandoned sign-ups after 15 min |
| termsAcceptedAt, privacyAcceptedAt | Date R | |
| mfa.totpEnabled, mfa.totpSecretEnc | reserved | not implemented |

Other indexes: `{email,status}`, `{phone,status}`, text index on `usernameLower, fullName`.
**Race safety:** two simultaneous registrations with the same username both hit the unique index, and one gets a 409. Two pending sign-ups with the same email can both exist, but only the first to verify succeeds, because the partial unique index rejects the second activation.

### profiles
`userId` (**U**), displayName, bio ≤300, avatarUrl, coverUrl, website, isPrivate, showInterests, followerCount, followingCount, postCount. This is public-facing data with no contact details.

### password_history
`userId`, `passwordHash`, `createdAt`. Index `{userId, createdAt:-1}`. Retention: the last 5 per user, trimmed on write. Restricted: never exposed by any API.

### verification_challenges
`tokenHash` (**U**, SHA-256 of the cookie token), `userId` (null = decoy), `purpose` (register/login/reset/email_change/phone_change/sensitive/delete), `channel`, `destination` (`select:false`), `allowedChannels`, `codeHmac` (`select:false`), `codeExpiresAt`, `attempts`, `maxAttempts` (5), `sendCount`, `lastSentAt`, `rememberMe`, `payload` (`select:false`), `consumedAt`, `expiresAt` (**TTL 0**, 15 min).

### password_reset_requests
`tokenHash` (**U**), `userId`, `usedAt`, `expiresAt` (**TTL 0**, 10 min). Single use.

### sessions
`tokenHash` (**U**), `userId`, `rememberMe`, `createdAt`, `lastSeenAt`, `idleExpiresAt`, `absoluteExpiresAt` (**TTL 0**), `revokedAt`, `revokedReason`, `reauthAt`, `ipPrefix`, `userAgent`, `device{browser,os,type}`. Index `{userId, revokedAt}`.

### security_logs
`userId`, `event` (enum; includes `password_set`, `profile_updated`, `username_changed`, `avatar_updated`, `preferences_updated`; never contains passwords), `ipPrefix`, `userAgent`, `meta`, `createdAt` (**TTL 90 days**). Index `{userId, createdAt:-1}`.

### rate_limits *(internal)*
`_id` = `policy:sha256(key)`, `tokens`, `updatedAt`, `expiresAt` (**TTL**).

### captcha_tokens *(internal)*
`_id` = SHA-256(token), `expiresAt` (**TTL**, 10 min).

### categories
`slug` (**U**), name, description, icon, hue, sensitive, order, followerCount, communityCount, activity7d. Text index on name + description. Seeded with `npm run db:seed`.

### user_interests
`{userId, categoryId}` (**U**), plus an index on `categoryId`.

### communities
name, `nameLower` (**U**), description, categoryId, visibility (public/restricted/private), bannerUrl, iconUrl, rules[], ownerId, memberCount, activity7d. Indexes: `{categoryId, memberCount:-1}`, text.

### community_members
`{communityId, userId}` (**U**), role (member/moderator/owner), status (active/requested/banned). Index `{userId, status}`.

### posts
authorId, kind (text/image/video), caption ≤2200, hashtags[], media[] (URL + storage key + metadata only, **no binary data**), categoryId, communityId, visibility, likeCount, commentCount, shareCount, editedAt, deletedAt (soft delete). Indexes: `{authorId,createdAt}`, `{categoryId,createdAt}`, `{communityId,createdAt}`, `{hashtags,createdAt}`, text.

### threads
communityId, authorId, title, body, kind, media, score, upvotes, downvotes, commentCount, hotRank, pinned, locked, removedAt. Indexes for Hot (`pinned, hotRank`), New and Top. *(UI/API planned for Phase 9.)*

### comments
targetType (post/thread), targetId, authorId, parentId, `path` (materialized path for ordered subtree reads), depth ≤ 8, body, score, deletedAt. Index `{targetType, targetId, path}`.

### votes
`{userId, targetType, targetId}` (**U**, one vote each), value ±1.

### likes
`{userId, postId}` (**U**, idempotent likes).

### followers
`{followerId, followingId}` (**U**), status (active/requested). Index `{followingId, status, createdAt}`.

### bookmarks
`{userId, targetType, targetId}` (**U**).

### conversations
participantIds[], `pairKey` (**U**, sorted pair), status (active/request), requestedBy, lastMessageAt, lastMessagePreview, reads[]. *(Phase 10.)*

### messages
conversationId, senderId, body ≤4000, media[], deletedForEveryoneAt, deletedFor[]. Index `{conversationId, createdAt:-1}`. Messages are **not** end-to-end encrypted.

### notifications
userId, type (enum: follow, follow_request, follow_accepted, like, comment, reply, mention, … and security types), actorId, targetType, targetId, text, `preview` (≤140 chars, e.g. the comment), `dedupeKey` (**U**, partial: one row per event such as `like:<actor>:<post>`), readAt, createdAt (**TTL 180 days**). Indexes `{userId, createdAt:-1}`, `{userId, readAt}`, `{userId, type, _id:-1}`. Actor names and pictures are read from `users`/`profiles` at display time, never copied.

### follow_requests
`senderId`, `receiverId`, `status` (pending / accepted / rejected / cancelled), `createdAt`, `respondedAt`. Unique `{senderId, receiverId}` **while pending** (partial index), so duplicate requests are impossible. Indexes `{receiverId, status, createdAt:-1}`, `{senderId, createdAt:-1}`. Every follow is recorded here; public accounts are accepted immediately. Removed with either account.

### search_history
userId, query, createdAt (**TTL 90 days**). Users can clear it (Phase 9).

### reports
reporterId, targetType, targetId, communityId, reason (includes `medical_misinformation`), details, status, resolvedBy. `{reporterId,targetType,targetId}` is **U** (one report per user per item).

### blocked_users
`{userId, blockedId, kind}` (**U**), kind block/mute.

### profile_images
`userId` (**U**), `contentType` (image/jpeg, image/png, image/webp), `data` (Buffer, ≤ 1 MB), `size`, timestamps. One picture per user; uploads replace it. Removed with the account.

### user_preferences
`userId` (**U**), theme, reducedMotion, messagePermission, personalizedRecommendations, saveSearchHistory, notify{…}.

### account_deletion_requests
userId, requestedAt, scheduledFor (+14 days), status (scheduled/cancelled/completed), completedAt.

## Retention summary

| Data | Retention |
|---|---|
| Abandoned sign-ups | 15 min (TTL) |
| OTP challenges | 15 min (TTL) |
| Reset authorisations | 10 min (TTL) |
| Sessions | until absolute expiry (TTL) |
| Security logs | 90 days (TTL) |
| Search history | 90 days (TTL) or until cleared |
| Notifications | 180 days (TTL); removed at once when the action is undone |
| Follow requests | until either account is deleted |
| Password history | last 5 per user |
| Deleted accounts | 14-day grace, then purged/anonymised by `jobs:purge-deleted -- --apply` |

## Safety rules

- Never run `drop-collection`, `drop-database` or `delete-many` against Atlas without explicit approval.
- `sync-indexes.ts` uses `createIndexes()` (additive only) rather than `syncIndexes()`.
- The purge job runs as a dry run unless `--apply` is passed.

# VCOM flowcharts

All diagrams are Mermaid and were validated with `@mermaid-js/mermaid-cli`. They describe the code as implemented; where a flow is planned but not built, the diagram says so.

## Account creation

```mermaid
flowchart TD
  A([Start]) --> B[Open /auth/register]
  B --> C[Enter name, username, email or phone, password, date of birth, accept terms]
  C --> D[Complete Turnstile CAPTCHA]
  D --> E[POST /api/auth/register]
  E --> F{IP rate limit ok?}
  F -- No --> F1[429 + Retry-After]
  F -- Yes --> G{Zod validation ok?}
  G -- No --> G1[422 with field errors]
  G -- Yes --> H{CAPTCHA verified server-side and not replayed?}
  H -- No --> H1[400 captcha]
  H -- Yes --> I{Username free? case-insensitive}
  I -- No --> I1[409 username taken]
  I -- Yes --> J{Length, strength, HIBP breach check}
  J -- Fail --> J1[422 password message]
  J -- Pass --> K[Argon2id hash]
  K --> L{Contact already verified on another account?}
  L -- Yes --> L1[Decoy challenge + notify real owner\nsame 201 response]
  L -- No --> M[Create user status=pending\nTTL 15 min reserves username]
  M --> N[Create challenge + HttpOnly pending cookie]
  N --> O[Generate CSPRNG OTP, store HMAC only, send]
  L1 --> P
  O --> P[/auth/verify — enter 6 digits/]
  P --> Q{OTP valid, unexpired, unused, attempts < 5?}
  Q -- No --> Q1[Error, attempts left, resend after cooldown]
  Q1 --> P
  Q -- Yes --> R[Activate: status=active, contact verified\nunique partial index enforces one owner]
  R --> S[Profile + preferences + password history]
  S --> T[New session cookie]
  T --> U[Redirect /discover]
  U --> V[Select interests or skip]
  V --> W([Home feed])
```

## Login

```mermaid
flowchart TD
  A([Start]) --> B[Enter username / email / phone + password]
  B --> C[Complete CAPTCHA]
  C --> D[POST /api/auth/login — start timer]
  D --> E{IP bucket and identifier bucket ok?}
  E -- No --> E1[429 + Retry-After]
  E -- Yes --> F{CAPTCHA valid?}
  F -- No --> F1[400 captcha]
  F -- Yes --> G[Normalise identifier]
  G --> H[Find account by username / verified email / verified phone]
  H --> I{Found?}
  I -- Yes --> J[hash = stored Argon2id hash]
  I -- No --> K[hash = precomputed dummy Argon2id hash]
  J --> L[Argon2id verify — always exactly once]
  K --> L
  L --> M{Valid AND account exists?}
  M -- No --> N[Log failure after response\npad to 450 ms + jitter]
  N --> N1[401 'Check if username and password is correct.']
  N1 --> B
  M -- Yes --> O[Create login challenge + pending cookie\nno session yet]
  O --> P{One verified channel?}
  P -- Yes --> Q[Send OTP after response]
  P -- No --> R[User picks email or phone]
  R --> Q
  Q --> S[Verify OTP]
  S --> T{Account pending deletion?}
  T -- Yes --> T1[Cancel deletion, restore]
  T -- No --> U
  T1 --> U[New-network check → security notice]
  U --> V[Create session — fresh token]
  V --> W([Redirect /discover])
```

## Forgot password

```mermaid
flowchart TD
  A([Start]) --> B[Enter username, email or phone]
  B --> C[CAPTCHA + IP and identifier rate limits]
  C --> D{Account exists?}
  D -- Yes --> E[Real challenge to verified contact]
  D -- No --> F[Decoy challenge — never delivers, never verifies]
  E --> G[Identical generic response, pad to floor]
  F --> G
  G --> H[Enter OTP]
  H --> I{Valid?}
  I -- No --> H
  I -- Yes --> J[Single-use reset authorisation\nHttpOnly cookie, 10 min]
  J --> K[Enter new password]
  K --> L{Strength + HIBP + last 5 passwords}
  L -- Fail --> K
  L -- Pass --> M[Claim authorisation atomically]
  M --> N[Argon2id hash, update user, add to history]
  N --> O[Revoke ALL sessions]
  O --> P[In-app notice + email/SMS notice]
  P --> Q([Redirect to /auth/login — not signed in])
```

## Session lifecycle

```mermaid
stateDiagram-v2
  [*] --> Active: OTP verified → createSession()\n256-bit token, SHA-256 stored
  Active --> Active: request → lastSeenAt (≤1/min)\nidle window slides, capped by absolute
  Active --> IdleExpired: no activity 30 min (7 d remember-me)
  Active --> AbsoluteExpired: 24 h (7 d remember-me)
  Active --> Revoked: logout / logout all / revoke device\npassword change or reset / account deletion
  IdleExpired --> [*]
  AbsoluteExpired --> [*]: TTL index removes record
  Revoked --> [*]
```

## Frontend ↔ backend communication

```mermaid
sequenceDiagram
  participant B as Browser
  participant MW as Edge middleware
  participant RH as Route handler (Node)
  participant DB as MongoDB Atlas
  B->>MW: POST /api/... (JSON, X-VCOM-Request: 1, cookie)
  MW->>MW: Origin check + custom header (CSRF), CSP nonce
  MW->>RH: forward
  RH->>RH: Zod strict parse (no $operators possible)
  RH->>DB: rate-limit bucket (atomic findOneAndUpdate)
  RH->>DB: session lookup by SHA-256(token)
  RH->>DB: business query scoped by userId
  RH-->>B: { ok, data } or { ok:false, error } — no stack traces
```

## MongoDB architecture

```mermaid
erDiagram
  users ||--|| profiles : has
  users ||--|| user_preferences : has
  users ||--o{ sessions : signs_in
  users ||--o{ password_history : keeps
  users ||--o{ verification_challenges : proves
  users ||--o{ password_reset_requests : resets
  users ||--o{ security_logs : audited_by
  users ||--o{ user_interests : follows
  categories ||--o{ user_interests : followed_in
  categories ||--o{ communities : groups
  communities ||--o{ community_members : has
  users ||--o{ community_members : joins
  users ||--o{ posts : writes
  communities ||--o{ threads : hosts
  posts ||--o{ comments : has
  threads ||--o{ comments : has
  users ||--o{ likes : gives
  users ||--o{ votes : casts
  users ||--o{ followers : follows
  users ||--o{ bookmarks : saves
  conversations ||--o{ messages : contains
  users ||--o{ notifications : receives
  users ||--o{ reports : files
  users ||--o{ blocked_users : blocks
  users ||--o| account_deletion_requests : requests
```

## Account deletion

```mermaid
flowchart TD
  A[Settings → Delete account] --> B[Password + type DELETE + CAPTCHA]
  B --> C{Password correct?}
  C -- No --> B
  C -- Yes --> D[Mark reauth, start 'delete' OTP challenge]
  D --> E[Verify OTP]
  E --> F[Schedule deletion +14 days\nstatus=pending_deletion]
  F --> G[Revoke all sessions, sign out]
  G --> H{Signs in within 14 days?}
  H -- Yes --> I[Deletion cancelled, account restored]
  H -- No --> J[Daily job purge-deleted-accounts --apply]
  J --> K[Delete content and relationships\nanonymise user, remove credentials]
  K --> L[Security logs expire via 90-day TTL]
```

## Content upload (planned — Phase 8, needs Cloudinary)

```mermaid
sequenceDiagram
  participant B as Browser
  participant API as /api/media/sign (planned)
  participant CL as Cloudinary
  participant P as /api/posts
  B->>API: request signature (type, size)
  API->>API: auth + upload rate limit + allowed types/size
  API-->>B: signed params, folder users/<id>/
  B->>CL: direct upload
  CL-->>B: public_id, format, bytes
  B->>P: create post with public_id
  P->>CL: Admin API — verify format, size, folder ownership
  P->>P: store URL + metadata only (no media bytes in MongoDB)
```

## Community creation

```mermaid
flowchart LR
  A[Create community form] --> B[POST /api/communities]
  B --> C{Valid name, topic exists, not reserved}
  C -- No --> C1[422]
  C -- Yes --> D[Insert — unique nameLower index]
  D -- duplicate --> D1[409 name taken]
  D --> E[Creator = owner member]
  E --> F[Health topic? add default disclaimer rule]
  F --> G[categories.communityCount +1]
```

## Messaging (planned — Phase 10)

```mermaid
sequenceDiagram
  participant A as Sender
  participant API as /api/messages (planned)
  participant DB as MongoDB
  participant R as Recipient
  A->>API: send (conversationId, body)
  API->>DB: conversation where participantIds contains sender
  API->>DB: blocked? message permission? → request vs inbox
  API->>DB: insert message, update lastMessageAt
  R->>API: poll every 5 s with since=<lastId>
  API->>DB: messages where conversation contains recipient
  API-->>R: new messages + unread count
```

## Notification generation

```mermaid
flowchart LR
  L[Like] --> N
  C[Comment / reply] --> N
  F[Follow a public account] --> N
  FR[Follow request to a private account] --> N
  A[Request accepted] --> N
  N[notify: upsert by dedupeKey\nskip self-actions] --> DB[(notifications)]
  UL[Unlike / unfollow / withdraw] --> X[retract by dedupeKey] --> DB
  DB --> S[GET /api/notifications/stream\nSSE, checks every 2s]
  S -->|event: unread count| B[Bell, sidebar and bottom-nav badges]
  S -->|version bump| R[GET /api/notifications?category=…\nfilter userId = me, newest first]
  R --> M[Mark all read on view]
```

### Follow requests

```mermaid
flowchart TD
  P[POST /api/users/:id/follow] --> Q{Target account private?}
  Q -- no --> FA[followers: active\nfollow_requests: accepted]
  FA --> NF[notify receiver: follow]
  Q -- yes --> FP[follow_requests: pending\nunique per pair while pending]
  FP --> NR[notify receiver: follow_request]
  NR --> D{Receiver answers\nPOST /api/follow-requests/:id}
  D -- accept --> AC[status accepted · followers: active\ncounts update]
  AC --> NA[notify sender: follow_accepted]
  D -- reject --> RJ[status rejected · no follow]
  W[DELETE /api/users/:id/follow] --> WC[pending → cancelled, notification removed\nor unfollow: follower row and notification removed]
```

## GitHub and Vercel deployment

```mermaid
flowchart LR
  D[Local dev\nvcom_dev] --> T[npm run lint, typecheck, test, build, secrets:scan]
  T --> G[Push feature branch]
  G --> PR[Pull request → main]
  PR --> V1[Vercel preview deploy\ndev database + Turnstile test keys]
  V1 --> M[Merge to main]
  M --> V2[Vercel production\nvcom_prod, real keys, HTTPS]
  V2 --> I[npm run db:indexes against prod once]
```

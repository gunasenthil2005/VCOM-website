# VCOM architecture

## System

```mermaid
flowchart TD
  U[Desktop / mobile browser] -->|HTTPS| N[Next.js 15 App Router on Vercel]
  N --> MW[Edge middleware\nCSRF origin check · CSP nonce · auth redirect]
  MW --> SC[Server components\nread via services]
  MW --> RH[Route handlers /api/*\nZod · rate limit · session · ownership]
  SC --> SV[Services + Mongoose models]
  RH --> SV
  SV --> DB[(MongoDB Atlas\nvcom_dev / vcom_prod)]
  RH --> TS[Cloudflare Turnstile]
  RH --> HI[HIBP range API]
  RH --> EM[Resend email]
  RH --> SM[Twilio SMS]
  RH --> RL[(Upstash Redis — optional)]
  RH -.planned.-> CL[Cloudinary media]
```

The browser never talks to MongoDB. Every read goes through a server component or a route handler, and every write goes through a route handler.

## Two root layouts (since 0.2.0)

| Group | Routes | Look |
|---|---|---|
| `src/app/(vcom)` | `/`, `/auth/*`, `/about`, `/legal/*`, `/discover`, `/communities`, `/settings/security`, `/profile/[username]`, planned sections | VCOM design system (Bricolage/Atkinson, ink/signal) |
| `src/app/(spectra)` | `/interests`, `/home`, `/explore`, `/category/[slug]`, `/upload`, `/notifications`, `/profile` | Spectra design (Sora/Manrope, ink/accent), unchanged |

Moving between the two groups is a full page load, so their CSS never mixes. `src/app/api` is shared. Spectra's code lives in `src/spectra/`.

## Folder structure

```
src/
  app/
    page.tsx                 landing (3D hero)
    auth/                    login, register, verify, forgot-password, reset-password, deleted
    (app)/                   authenticated shell: home, discover, communities, notifications,
                             profile/[username], settings/security, + planned sections
    api/                     route handlers (see docs/API.md)
    legal/[doc], about/
  components/
    ui/ auth/ layout/ three/ landing/ categories/ feed/ communities/ notifications/ settings/ brand/
  config/                    env (validated), default categories
  lib/
    api/handler.ts           envelope, error mapping, publicRoute/authedRoute wrappers
    auth/                    cookies, sessions, session policy, OTP challenges, messages
    security/                argon2, HIBP, OTP core, crypto, captcha, timing, request meta, strength
    rate-limit/              token bucket algorithm + Mongo/Upstash stores
    validation/              Zod schemas, normalisation, reserved names
    delivery/                email / SMS providers (+ dev console)
    mongodb/connect.ts
    client/                  browser fetch wrapper, cn()
  models/                    27 collections
  services/                  accounts, categories, feed
  middleware.ts
scripts/                     sync-indexes, seed-categories, purge-deleted-accounts, scan-secrets
tests/                       unit, integration, e2e
docs/
```

## Frontend

- Server components fetch data directly through services, so no client-side waterfall is needed. Client components handle interaction only.
- Design tokens live in `src/styles/globals.css` (`@theme`). See `DESIGN_SYSTEM.md`.
- 3D: `components/three/hero-scene.tsx` is lazy-loaded (`next/dynamic`, `ssr:false`) only on the landing page. It falls back to an SVG for reduced motion, no WebGL, or low device memory, and pauses when off-screen or the tab is hidden. Category cards use CSS 3D transforms, not WebGL.
- All mutations go through `lib/client/api.ts`, which adds the CSRF header and unwraps the response envelope.

## Backend

- Route handlers are wrapped by `publicRoute` / `authedRoute`, which handle DB connection, auth, per-user rate limits and uniform errors.
- Business logic that more than one route needs lives in `services/`. Primitives live in `lib/`.
- `after()` (from Next 15) runs logging and delivery after the response is sent, which keeps timing uniform.
- Runtime: Node.js. Argon2 and Mongoose need it, and the middleware alone runs at the edge.

## Data flow: sign-in

See `FLOWCHARTS.md` for the full set: registration, login, reset, session lifecycle, deletion, upload, community creation, messaging, notifications and deployment.

## Key decisions

| Decision | Why |
|---|---|
| Server-side sessions instead of JWT | Instant revocation (logout everywhere, password change), no token-refresh machinery, simpler to reason about |
| Mongo-backed rate limiting by default | Distributed and serverless-safe with zero extra services. Upstash is optional for higher throughput. |
| Pending users with a TTL rather than a separate pending store | The unique username index covers pending reservations, which removes the race. Abandoned sign-ups clean themselves up. |
| Partial unique indexes on *verified* contacts | Lets several unverified attempts exist while guaranteeing one owner per verified email or phone |
| Decoy challenges | Registration and reset look identical whether or not an account exists |
| Polling for messages (planned) | Vercel functions can't hold WebSockets. Polling has no extra cost or vendor. |

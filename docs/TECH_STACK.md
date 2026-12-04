# VCOM technology stack

Versions are pinned in `package.json`.

| Technology | Responsibility | Why | Limitations |
|---|---|---|---|
| **Next.js 15.5.28+ (App Router)** | Pages, server components, route handlers, middleware | One full-stack codebase. First-class on Vercel. `after()` keeps auth timing uniform. | Serverless: no WebSockets and no persistent filesystem |
| **TypeScript 5.9 (strict)** | Everything | Type safety, `noUncheckedIndexedAccess` | — |
| **Tailwind CSS 4** | Styling, design tokens via `@theme` | Consistent tokens with no runtime CSS | Long class lists. Components keep them local. |
| **lucide-react** | Icons | Consistent, tree-shakeable | — |
| **Three.js + React Three Fiber + Drei** | Landing 3D hero | Declarative 3D in React. Drei gives `Float` and `RoundedBox`. | About 150 KB gzip, so it's lazy-loaded on the landing page only |
| **Motion** | User-triggered transitions (feature tabs) | Small `AnimatePresence`, respects reduced motion | Used sparingly by design |
| **MongoDB Atlas + Mongoose 8** | Persistence, schemas, indexes, TTL | Free M0 tier, managed backups, flexible documents | M0: 512 MB storage and limited connections, so media files are not stored there |
| **@node-rs/argon2** | Argon2id hashing | Prebuilt native binaries (works on Vercel), runs off the event loop | Native module, so it needs the Node runtime, not the edge |
| **Zod 3** | Validation shared by client and server | Strict schemas also prevent NoSQL operator injection and mass assignment | — |
| **libphonenumber-js** | Phone validation and E.164 normalisation | Accurate per-country rules | The "max" metadata adds about 80 KB to the register page |
| **Cloudflare Turnstile** | CAPTCHA | Free, privacy-friendly, test keys for development | Third-party script, allowed in the CSP |
| **HIBP Pwned Passwords** | Breached-password check | Free, k-anonymity | Fails open if unreachable (configurable) |
| **Rate limiting: MongoDB token bucket / Upstash Redis** | Abuse prevention | Mongo needs no extra service. Upstash (free tier) gives more throughput. | Mongo adds about 1 DB round-trip per check |
| **Resend** | Email OTP and notices | Free tier (about 3k emails/month), simple HTTP API | Needs a verified sending domain |
| **Twilio** | SMS OTP | Global reach | **Paid** per message (trial credit only) |
| **Cloudinary** (planned) | Image and video storage and transforms | Free tier with signed direct uploads | Credits-based free tier |
| **Vitest / mongodb-memory-server** | Unit and integration tests | Fast, real Mongo in memory | Downloads a MongoDB binary on first run |
| **Playwright** | E2E across browsers and devices | Chromium, Firefox and WebKit | — |
| **Vercel** | Hosting | Zero-config Next.js | Hobby plan is for **non-commercial** use only |

Explicitly **not** used, per the brief: Supabase, Firebase, paid AWS services.
Not added yet: shadcn/ui, Aceternity UI, React Bits and GSAP. The current components are small, accessible and token-driven. Add shadcn/ui primitives (Dialog, DropdownMenu, Toast) when the settings and moderation UIs need them, rather than adding duplicate animation libraries up front.

## Estimated hosting costs (initial)

| Service | Free tier | When you pay |
|---|---|---|
| Vercel Hobby | ✓ (non-commercial) | Commercial use → Pro, per member per month |
| MongoDB Atlas M0 | ✓ 512 MB | Above that → Flex/M10 tiers |
| Turnstile | ✓ | — |
| HIBP range API | ✓ | — |
| Resend | ✓ (low volume) | Higher volume |
| Twilio SMS | ✗ | Every SMS is billed |
| Cloudinary | ✓ credits | Heavy video traffic |
| Upstash (optional) | ✓ | High command volume |

Check each provider's current pricing page before launch. These change.

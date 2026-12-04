# CLAUDE.md — VCOM working rules

Read `docs/ARCHITECTURE.md`, `docs/SECURITY.md` and `docs/INTEGRATION.md` before changing auth, data or API code.

## Stack
Next.js 15 App Router · TypeScript strict · Tailwind 4 tokens in `src/styles/globals.css` · Mongoose 8 · Zod · Vitest / Playwright.

## Architecture rules
- The browser never touches MongoDB. Reads happen in server components or services. Writes go through `/api` route handlers.
- Routes use `publicRoute` / `authedRoute` and return `ok()` or throw `ApiError`. Route files export only HTTP handlers and `runtime`.
- Client mutations go through `lib/client/api.ts` (it adds the CSRF header).
- Shared logic belongs in `services/`, primitives in `lib/`, and any server-only module imports `"server-only"`.

## Security restrictions (non-negotiable)
- Every request body goes through a `.strict()` Zod schema. Never spread `req.body` into a document.
- Ownership goes in the query filter (`userId` / `authorId` / participant).
- Never log, return or store plaintext passwords, OTPs or tokens. Store SHA-256 or HMAC only.
- Keep login failure paths uniform: one Argon2id verify (real or dummy hash), `padToFloor`, and the exact `INVALID_CREDENTIALS` message.
- Don't add `dangerouslySetInnerHTML`. Don't weaken the CSP. Don't put secrets in `NEXT_PUBLIC_*`.
- Never hardcode credentials. Never commit `.env.local`. Run `npm run secrets:scan` before commits.
- No destructive database operations (drop, deleteMany on shared data, `syncIndexes`) without explicit approval.

## Database conventions
- Collections are snake_case. References use ObjectId. Add new fields as optional with defaults.
- Every new query pattern gets an index in its schema. Index creation is additive (`npm run db:indexes`).
- Expiring data uses TTL indexes. Document retention in `docs/DATABASE.md`.

## UI standards
- Use the tokens (`--bg`, `--fg`, `signal`, `bloom`, `mint`, the radii scale). No new colours without updating `DESIGN_SYSTEM.md`.
- Sentence case, no all-caps labels, plain-verb CTAs ("Save changes", not "Submit").
- Every input has a label. Errors use `role="alert"`. Focus stays visible. Respect `prefers-reduced-motion`.
- Motion must answer a user action. The landing hero is the only ambient animation. 3D is lazy-loaded with a fallback.

## Testing requirements
- Add unit tests for new pure logic, and integration tests for new routes (auth, ownership, validation, rate limit).
- Before saying something is done: `npm run typecheck && npm run lint && npm test && npm run build`.
- Never record a test as passed unless it ran and passed.

## Documentation rules
- Update `docs/TASKS.md`, `docs/CHANGELOG.md` and the relevant docs (API, DATABASE, SECURITY, FLOWCHARTS) in the same change.
- Unfinished features stay marked as pending, and their UI shows `NotBuilt`.

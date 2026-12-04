# Integrating independently developed modules

Use these rules so that work on separate branches (messaging, threads, media, and so on) merges without breaking schemas, auth or API contracts.

## Contracts that must not change silently

1. **Response envelope:** `{ ok: true, data } | { ok: false, error: { code, message, fields? } }`. Build responses with `ok()` / `ApiError` from `lib/api/handler.ts`. Never call `NextResponse.json` directly in a route.
2. **Auth:** wrap every route in `publicRoute` or `authedRoute`. Never read the session cookie yourself. Use `getAuth()` / `requireAuth()`.
3. **CSRF:** client code calls the API only through `lib/client/api.ts`, which sends the `X-VCOM-Request` header.
4. **Validation:** every body uses a `.strict()` Zod schema, parsed with `parseJson()`. Ids use `objectIdSchema`.
5. **Ownership:** every query that reads or changes user-owned data includes `userId` / `authorId` / a participant check **in the filter itself**.
6. **Rate limits:** add new policies to `POLICIES` in `token-bucket.ts` and document them in `SECURITY.md`.

## Schema changes

- Models live in `src/models/*`. Add fields as optional with defaults, so existing documents stay valid.
- Never rename or remove a field in the same release that stops writing it. Add the new field, backfill, switch reads, then remove.
- New indexes go in the schema, and `npm run db:indexes` creates them additively. Never use `syncIndexes()` against shared databases.
- Unique indexes on existing collections need a duplicate check first, or the index build fails.

## Adding a feature module (checklist)

1. Model(s) → `src/models/<area>.ts`, exported from `index.ts`.
2. Service functions → `src/services/<area>.ts` (`import "server-only"`).
3. Routes → `src/app/api/<area>/…/route.ts`, only exporting HTTP method handlers and `runtime`.
4. UI → `src/components/<area>/`, page under `src/app/(app)/<area>/` (inherits the authenticated shell).
5. Replace the matching `NotBuilt` placeholder.
6. Update `API.md`, `DATABASE.md`, `FLOWCHARTS.md`, `TASKS.md` and `CHANGELOG.md`.
7. Add unit and integration tests, and run the whole suite before merging.

## Branch flow

`feature/<area>` → PR → CI (typecheck, lint, test, build, secrets scan) → review → squash-merge to `main` → Vercel preview then production.

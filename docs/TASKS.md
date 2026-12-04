# VCOM tasks

Status as of 2026-12-03. "Done" means the code is written. **Nothing has run against a real database or in `next build` yet**, because package installs were blocked in the build environment (see TESTING.md).

## Done

- [x] Phase 1: connectors inspected. MongoDB Atlas is connected but has no project or cluster. Figma, Three.js viewer and Front-End Checklist are connected. GitHub is not linked. Vercel and Context7 are not connected.
- [x] Phase 2: architecture, documentation, design tokens and Mermaid diagrams (12, validated).
- [x] Phase 3: project config, env validation, serverless-safe Mongo connection, all 27 Mongoose models with indexes, index and seed scripts.
- [x] Phase 4: registration, username availability, login with password then OTP, OTP send/resend/verify, forgot and reset password, account restore on login, pending sign-up expiry.
- [x] Phase 5: Argon2id, dummy-hash timing defence and response floor, HIBP k-anonymity, password history (5), Turnstile with replay guard, distributed token-bucket rate limiting (Mongo or Upstash), server-side sessions (idle/absolute/remember-me), session list, revoke and logout-all, CSRF middleware, nonce CSP, security headers, security log, suspicious-login notice.
- [x] Phase 6: landing page with a procedural 3D hero (R3F) plus a static and WebGL-less fallback, an interactive feature preview, legal and about pages, and a PWA manifest.
- [x] Phase 7: category discovery with CSS-3D tilt cards, search, multi-select, skip, and interest storage.
- [x] Phase 8 (partial): app shell (desktop sidebar, mobile bottom nav), session-expiry warning, home feed (rule-based), text posts, edit/delete, likes, comments API, profile page.
- [x] Phase 9 (partial): communities list, create, join/request and leave.
- [x] Phase 10 (partial): notifications API and page (filters, mark read).
- [x] Phase 11 (partial): security settings (sessions, password change, activity, deletion with OTP), account purge job (dry run by default).
- [x] Unit tests (30) for OTP, crypto, HIBP, token bucket, session policy, password strength and timing floor. **Executed: 30/30 passing.**
- [x] Integration tests (registration, login enumeration, OTP reuse, rate limit, NoSQL injection, reset/history, timing distributions) and Playwright e2e specs. **Written, not yet executed.**

- [x] Profile and account (0.3.0): real profile data, live counts, profile picture stored in MongoDB, edit profile with unique username, account activity, devices and sessions, Settings page, log out. **Tested: 54/54 passing; checked in a browser.**

- [x] Notifications (0.4.0): real data only, live updates (SSE), follows and follow requests with accept/reject, real dates, uploaded pictures only. **Tested: 75/75 automated tests, and 33/33 checks in a three-account browser run.**

## Pending

- [ ] Comments have an API but no comment box in the UI yet. Comment notifications work once a comment is posted.
- [ ] Spectra's "Following" tab on your own profile still lists Spectra's sample creators. Real follows are on `/profile/<username>` and in the counts.
- [ ] Spectra interests and liked videos are still stored per browser (`localStorage`), not in MongoDB.
- [ ] Spectra feed, search and notifications still use sample data (`src/spectra/lib/data.ts`, `search.ts`). Wire them to the VCOM APIs. (The signed-in user is real since 0.3.0.)
- [ ] Spectra's sample video clips (Google's public `gtv-videos-bucket`) now return 403, so the player shows its "Preview unavailable offline" fallback. Replace the URLs in `src/spectra/lib/data.ts` with working clips, or with real uploads once Cloudinary is set up.

- [ ] Run `npm install`, `npm run typecheck`, `lint`, `test`, `build` and `test:e2e`, then fix anything they surface. This is the first thing to do.
- [ ] Turn CAPTCHA back on: fix the Turnstile widget hostname/keys, set `NEXT_PUBLIC_CAPTCHA_ENABLED=true` in Vercel and redeploy.
- [ ] Connect the database: Atlas user `vcom_prod_app`, then set the environment variables in Vercel (accounts are disabled on the preview deploy until then).
- [ ] Phase 8: media uploads (Cloudinary signed upload + server-side verification of type, size, signature and owner folder), image/video posts, vertical short-video player (autoplay in view, mute, progress, swipe, lazy load), bookmarks, follow/unfollow, report content, comment UI on posts.
- [ ] Phase 9: threads (create, vote, Hot/New/Top/Trending, nested replies), moderation tools (pin, remove, review reports, approve restricted members), global search with filters and history, trending searches, `activity7d` recompute job.
- [ ] Phase 10: messaging (conversations, requests, polling, read status, search, deletion rules, block/report).
- [ ] Phase 11: profile editing (display name, bio, avatar), username change, email/phone change with OTP, privacy settings (private profile, message permission, block/mute), notification and recommendation preferences, data export, temporary deactivation, optional TOTP MFA with recovery codes.
- [ ] Phase 12: axe accessibility audit, Lighthouse/Chrome DevTools performance pass, cross-browser Playwright run, light-theme toggle UI.
- [ ] Phase 13: GitHub repo `vcom-project` (private) and Vercel project, env vars, production database user, Vercel Cron for the purge job.

## Blocked

- **Package installs are blocked** in the Claude workspace (network off), so no build or tests could run against real dependencies. Run them locally, or allow package installs in your network settings and continue in a new chat.
- **GitHub:** no account is linked in claude.ai. Connect GitHub, then ask Claude to create and push the private repo.
- **Vercel:** connector setup is incomplete.
- **MongoDB Atlas:** there is no cluster yet. Creating a free M0 cluster and a database user needs your approval.
- **Real OTP delivery:** needs a Resend API key (email) and/or a Twilio account (SMS). Until then, dev builds print codes to the server console.
- **Media:** needs Cloudinary credentials.

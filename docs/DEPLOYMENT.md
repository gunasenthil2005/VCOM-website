# VCOM deployment

## 1. Local development

```bash
git clone <your repo> vcom-project && cd vcom-project
npm install
cp .env.example .env.local        # fill in MONGODB_URI, secrets (see below)
npm run db:indexes                # additive only
npm run db:seed                   # default categories
npm run dev                       # http://localhost:3000
```

Generate each secret separately:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

In development, without email or SMS keys, OTP codes are printed to the terminal (`DEV_OTP_CONSOLE=true`). The Turnstile test keys in `.env.example` always pass.

## 2. MongoDB Atlas

1. Create a project and a **free M0 cluster**.
2. **Database Access:** create two users, `vcom_dev_app` (readWrite on `vcom_dev`) and `vcom_prod_app` (readWrite on `vcom_prod`).
3. **Network Access:** for local dev, add your IP. For Vercel, functions use dynamic IPs, so either allow `0.0.0.0/0` with a strong password, or use Vercel's Secure Compute / Atlas private endpoints on paid tiers.
4. Copy the SRV connection string into `MONGODB_URI` and set `MONGODB_DB_NAME`.
5. Optional: the app creates its indexes (additively) and inserts the default categories on first use, so a fresh database needs no manual step. You can still run `npm run db:indexes` and `npm run db:seed` yourself.

## 3. GitHub

```bash
npm run secrets:scan              # must print "No secrets found"
git init && git add . && git commit -m "VCOM: initial project"
gh repo create vcom-project --private --source . --push \
  --description "Secure short-video social media and interest-based community platform."
```
`.gitignore` excludes `.env*` (except `.env.example`), `node_modules`, `.next` and test output.

Suggested branches: `feature/authentication`, `feature/security`, `feature/dashboard`, `feature/categories`, `feature/communities`, `feature/messaging`, `feature/3d-ui`, `feature/database`, `feature/deployment`.

## 4. Vercel

1. Import the GitHub repo. The framework is detected as Next.js. Leave the build command as `next build`.
2. **Environment variables**, set per environment:

| Variable | Preview | Production |
|---|---|---|
| `APP_URL` | preview URL | `https://your-domain` |
| `MONGODB_URI` / `MONGODB_DB_NAME` | dev user / `vcom_dev` | prod user / `vcom_prod` |
| `AUTH_SECRET`, `OTP_HMAC_SECRET` | random | **different** random values |
| `NEXT_PUBLIC_CAPTCHA_SITE_KEY`, `CAPTCHA_SECRET_KEY` | test keys OK | real Turnstile keys (startup fails on test keys) |
| `SMTP_USER`, `SMTP_APP_PASSWORD` | optional | Gmail address + App Password (free, ~500/day) |
| `EMAIL_PROVIDER_API_KEY`, `EMAIL_FROM_ADDRESS` | optional | Resend alternative (needs a verified domain) |
| `SMS_PROVIDER_ACCOUNT_SID`, `SMS_PROVIDER_API_KEY`, `SMS_SENDER_ID` | optional | required for phone sign-up |
| `RATE_LIMIT_STORE_URL`, `RATE_LIMIT_STORE_TOKEN` | optional | optional (Upstash) |
| `DEV_OTP_CONSOLE` | unset | **unset** (startup fails if true) |

3. HTTPS is automatic. Production cookies get the `__Host-` prefix and `Secure`.
4. **Purge job:** add a Vercel Cron, or a scheduled GitHub Action, that runs `npm run jobs:purge-deleted -- --apply` daily against production.
5. **Hobby vs Pro:** Vercel Hobby is limited to personal, **non-commercial** projects. If VCOM will earn money or serve a business, use Pro.

## 5. Pre-launch checklist

- [ ] `npm run typecheck && npm run lint && npm test && npm run build && npm run test:e2e`
- [ ] `npm audit --omit=dev` is clean
- [ ] Real Turnstile, Resend and (optionally) Twilio keys are set
- [ ] Legal pages reviewed by a lawyer
- [ ] Atlas backups and alerts are on
- [ ] Vercel Firewall rate rules on `/api/auth/*`

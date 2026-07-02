# TrekWatch Pro — Publishing & Deployment Playbook

This document is **the runbook** to take TrekWatch Pro from a local Docker
stack to a live, installable product on:

- **Web** (PWA at a real domain, via Vercel or Nginx)
- **Android** (Google Play Store, via Capacitor)
- **iOS** (Apple App Store, via Capacitor)

Plus the production hardening tasks (Firebase Auth verification, Twilio SMS,
S3 storage, monitoring, CI/CD) that PUBLISHING.md tracks against the milestones
in `IMPLEMENTATION.md`.

Follow the sections **in order**. Each section is independent enough to skip if
already done, but the dependencies are noted.

---

## 0. Pre-flight checklist

You will need accounts / credentials for:

| Service | Purpose | Free tier? |
|---------|---------|------------|
| GitHub | Source + CI/CD | yes |
| Domain registrar (e.g. Namecheap) | Real domain (e.g. `trekwatch.app`) | no |
| **Render** *or* **Railway** | Backend + Postgres + Redis hosting | yes (small) |
| **Vercel** | PWA / frontend hosting | yes |
| **Supabase** | Postgres + Storage (alt to AWS S3) | yes |
| **Firebase** | OAuth (Google/Apple) ID token verification + Cloud Messaging | yes |
| **Twilio** | SMS + WhatsApp for SOS / alerts | trial credit |
| **OpenAI** | AI engines | pay-as-you-go |
| **Apple Developer Program** | App Store publishing | $99/yr |
| **Google Play Developer** | Play Store publishing | $25 one-time |
| **Sentry** (optional) | Error monitoring | yes |

Save every secret in a password manager. Never commit them.

---

## 1. Lock the source

```bash
git init   # if not already
git add .
git commit -m "trekwatch: backend + frontend + docker, ready to ship"
# Create a private repo on github.com then:
git remote add origin git@github.com:<you>/trekwatch-pro.git
git push -u origin main
```

Add the GitHub Actions workflow in §13.

---

## 2. Deploy the backend

Pick **one** of the three options below. Render is the recommended starting
point — it has managed Postgres + Redis and supports the Dockerfile flow.

### Option A — Render (recommended)

1. **Create the database**: New → PostgreSQL → free plan → region close to India
   (Singapore). Copy the *Internal Database URL*.
2. **Create the Redis instance**: New → Redis → free plan. Copy the URL.
3. **Create the web service**: New → Web Service → from repo →
   - Root directory: `backend`
   - Build command: `npm ci && npx prisma generate && npm run build`
   - Start command: `npx prisma migrate deploy && node dist/main.js`
   - Env vars (from `backend/.env.example`):
     ```
     NODE_ENV=production
     DATABASE_URL=<internal pg url>
     REDIS_URL=<redis url>
     JWT_ACCESS_SECRET=<openssl rand -hex 32>
     JWT_REFRESH_SECRET=<openssl rand -hex 32>
     JWT_ACCESS_TTL=900
     JWT_REFRESH_TTL=2592000
     CORS_ORIGINS=https://app.trekwatch.app
     OPENAI_API_KEY=sk-...
     OPENAI_MODEL=gpt-4o-mini
     ```
4. Deploy. Render gives you `https://trekwatch-api.onrender.com`. Confirm
   `GET /api/health` returns `{ "status": "ok", "db": "up" }`.
5. Seed once (Shell tab):
   ```bash
   npx prisma db seed
   ```

### Option B — Railway

1. Provision Postgres + Redis from Railway's marketplace.
2. New service → Deploy from repo, root `backend/`.
3. Same env vars as above. Railway auto-injects `DATABASE_URL` and `REDIS_URL`
   if you link the services — rename them to match.
4. Add a custom domain.

### Option C — AWS / GCP / Azure

Push the backend Docker image to ECR / GCR / ACR and deploy via ECS Fargate /
Cloud Run / Container Apps. Bring your own managed Postgres (RDS / Cloud SQL /
Azure Postgres). This is more involved — only choose if you already operate one
of these clouds.

---

## 3. Deploy the PWA

Vercel is the easiest because it auto-detects Vite and handles HTTPS + CDN.

```bash
npm i -g vercel
vercel link   # link the directory
vercel env add VITE_API_URL production   # value: https://trekwatch-api.onrender.com/api
vercel --prod
```

Vercel gives you `https://trekwatch-pro.vercel.app`. Add a custom domain
(`app.trekwatch.app`) in the Vercel dashboard and follow the CNAME instructions.

**Important**: after deploying, go back to your backend and set
`CORS_ORIGINS=https://app.trekwatch.app` so the browser is allowed to call it.

---

## 4. DNS + SSL

Buy `trekwatch.app` (or `.in`) at your registrar. Set DNS:

| Type | Host | Value |
|------|------|-------|
| A | `@` | (your landing page) |
| CNAME | `app` | cname.vercel-dns.com |
| CNAME | `api` | trekwatch-api.onrender.com |

SSL is automatic on Vercel and Render. If self-hosting, use Let's Encrypt via
`certbot` against the Nginx config in `nginx.conf`.

---

## 5. Firebase setup (OAuth + push)

This wires real Google/Apple sign-in and Firebase Cloud Messaging.

1. Console → Add project → `trekwatch-pro`.
2. Enable Google + Apple providers in Authentication → Sign-in method.
3. Add Android + iOS apps (you'll set the bundle IDs in §7 and §8).
4. Project settings → Service accounts → Generate new private key.
   Save as `backend/firebase-admin.json` (gitignored).
5. **Wire token verification on the backend** (the integration point is in
   `AuthService.oauth()`):
   ```ts
   // backend/src/auth/firebase.ts
   import * as admin from 'firebase-admin';
   admin.initializeApp({ credential: admin.credential.cert(require('../../firebase-admin.json')) });
   export async function verifyIdToken(idToken: string) {
     return admin.auth().verifyIdToken(idToken);
   }
   ```
   Then in `AuthService.oauth(dto)`, call `verifyIdToken(dto.idToken)` and
   require the returned `email` matches `dto.email`.
6. **Frontend**: add `firebase` SDK, call `signInWithPopup(googleProvider)`,
   send the resulting `idToken` to `POST /auth/oauth` instead of the current
   stub identity.

---

## 6. Outbound channels (SOS SMS / WhatsApp / Email)

The SOS endpoint already persists alerts and returns the list of contacts to
notify. Wire delivery:

```bash
cd backend
npm i twilio nodemailer
```

Add a `ChannelsService`:

```ts
// backend/src/notifications/channels.service.ts
import { Injectable } from '@nestjs/common';
import twilio from 'twilio';
import nodemailer from 'nodemailer';

@Injectable()
export class ChannelsService {
  private twilio = twilio(process.env.TWILIO_SID!, process.env.TWILIO_TOKEN!);
  private mailer = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });

  async sms(to: string, body: string) {
    return this.twilio.messages.create({ to, from: process.env.TWILIO_FROM!, body });
  }
  async whatsapp(to: string, body: string) {
    return this.twilio.messages.create({ to: `whatsapp:${to}`, from: `whatsapp:${process.env.TWILIO_WA_FROM}`, body });
  }
  async email(to: string, subject: string, html: string) {
    return this.mailer.sendMail({ from: process.env.SMTP_FROM, to, subject, html });
  }
}
```

Then inject it in `SosService.trigger()` and fan out to every contact.

Env vars to add on Render:

```
TWILIO_SID=...
TWILIO_TOKEN=...
TWILIO_FROM=+1234567890
TWILIO_WA_FROM=+1234567890
SMTP_HOST=smtp.sendgrid.net
SMTP_USER=apikey
SMTP_PASS=SG.xxxx
SMTP_FROM=alerts@trekwatch.app
```

---

## 7. Capacitor wrap — Android (Play Store)

```bash
# from the source root
npm i -D @capacitor/cli
npm i @capacitor/core @capacitor/android @capacitor/geolocation @capacitor/push-notifications

# Initialize
npx cap init "TrekWatch Pro" app.trekwatch.android --web-dir=dist
npm run build
npx cap add android
npx cap copy android
npx cap open android
```

In Android Studio:

1. Set the version code and version name in `android/app/build.gradle`.
2. Add the Firebase `google-services.json` to `android/app/`.
3. `AndroidManifest.xml`: add permissions for `ACCESS_FINE_LOCATION`,
   `ACCESS_BACKGROUND_LOCATION`, `INTERNET`, `POST_NOTIFICATIONS`, `VIBRATE`.
4. Generate a signed bundle: **Build → Generate Signed Bundle** → AAB.
   - Keep the keystore safe. It is the only thing that can sign updates.

Play Console:

1. Create app → Internal testing track first.
2. Upload the AAB.
3. Fill the data safety form: declare location, contacts, photos (if used).
4. Privacy policy URL (host one at `https://trekwatch.app/privacy`).
5. Start rollout to internal testers, then promote → closed → open → production.

---

## 8. Capacitor wrap — iOS (App Store)

```bash
npm i @capacitor/ios
npx cap add ios
npx cap copy ios
npx cap open ios
```

In Xcode:

1. Signing & Capabilities → select your team (Apple Developer Program).
2. Bundle id `app.trekwatch.ios`.
3. Capabilities: Background Modes (Location updates), Push Notifications.
4. `Info.plist`: add `NSLocationAlwaysAndWhenInUseUsageDescription`,
   `NSLocationWhenInUseUsageDescription`, `NSCameraUsageDescription`
   (if photo upload), `NSContactsUsageDescription`.
5. Archive → Distribute App → App Store Connect.

App Store Connect:

1. Create app record.
2. Submit screenshots: 6.7" (1290×2796), 6.5", 5.5" iPhones.
3. Privacy policy URL (mandatory).
4. App Review: explain that location runs in background for the SOS feature,
   pre-record a 30s demo. This is where most rejections happen — be specific.
5. Submit for review.

---

## 9. Production secrets management

Never commit `.env`. Use:

- **Render / Railway / Vercel** dashboards (env vars are encrypted at rest).
- For CI: GitHub Actions → Settings → Secrets and variables → Actions.
- For local dev: keep `backend/.env` gitignored.

Rotate JWT secrets every 90 days:

```bash
openssl rand -hex 32   # generates a new value
```

Update Render env var → service restarts → all sessions force-refresh.

---

## 10. Monitoring

### Errors (Sentry)

```bash
cd backend && npm i @sentry/node @sentry/profiling-node
```

In `main.ts`:

```ts
import * as Sentry from '@sentry/node';
Sentry.init({ dsn: process.env.SENTRY_DSN, tracesSampleRate: 0.1 });
```

Frontend:

```bash
npm i @sentry/react
```

```ts
// src/main.tsx
Sentry.init({ dsn: import.meta.env.VITE_SENTRY_DSN, integrations: [new Sentry.BrowserTracing()] });
```

### Metrics (Prometheus + Grafana)

```bash
cd backend && npm i @willsoto/nestjs-prometheus prom-client
```

Expose `GET /metrics` and point a managed Grafana Cloud agent at it. Free tier
covers small apps.

### Uptime

UptimeRobot (free) pinging `https://api.trekwatch.app/api/health` every 5 min.

---

## 11. Logging in production

NestJS default `Logger` writes to stdout. Render and Vercel capture stdout and
expose it in their dashboards. For long-term aggregation send logs to:

- **Logtail** (free tier) — drop-in
- **Datadog** — paid
- **AWS CloudWatch** — if you're on AWS

---

## 12. Database backups

Render Postgres includes daily backups on paid plans. On the free plan, set up
a nightly `pg_dump` in CI:

```yaml
# .github/workflows/backup.yml
name: Nightly DB backup
on: { schedule: [{ cron: "0 18 * * *" }] }
jobs:
  backup:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: sudo apt-get install -y postgresql-client
      - run: pg_dump "$DATABASE_URL" | gzip > "trekwatch-$(date +%F).sql.gz"
        env: { DATABASE_URL: ${{ secrets.DATABASE_URL }} }
      - uses: actions/upload-artifact@v4
        with: { name: db-backup, path: "*.sql.gz", retention-days: 30 }
```

For real disaster recovery, ship the dump to S3 with versioning + lifecycle.

---

## 13. CI/CD (GitHub Actions)

```yaml
# .github/workflows/ci.yml
name: CI
on: { push: { branches: [main] }, pull_request: {} }
jobs:
  frontend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20, cache: npm }
      - run: npm ci
      - run: npx tsc --noEmit
      - run: npm run build
  backend:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16-alpine
        env: { POSTGRES_USER: t, POSTGRES_PASSWORD: t, POSTGRES_DB: t }
        ports: ["5432:5432"]
        options: --health-cmd "pg_isready -U t" --health-interval 5s --health-retries 10
      redis:
        image: redis:7-alpine
        ports: ["6379:6379"]
    defaults: { run: { working-directory: backend } }
    env:
      DATABASE_URL: postgresql://t:t@localhost:5432/t?schema=public
      REDIS_URL: redis://localhost:6379
      JWT_ACCESS_SECRET: test-access
      JWT_REFRESH_SECRET: test-refresh
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20, cache: npm, cache-dependency-path: backend/package-lock.json }
      - run: npm ci
      - run: npx prisma migrate deploy
      - run: npm test
      - run: npm run build
```

Deploys can be triggered by tags:

```yaml
# .github/workflows/deploy.yml
name: Deploy
on: { push: { tags: ["v*"] } }
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: curl -X POST $RENDER_DEPLOY_HOOK
        env: { RENDER_DEPLOY_HOOK: ${{ secrets.RENDER_DEPLOY_HOOK }} }
      - uses: amondnet/vercel-action@v25
        with: { vercel-token: ${{ secrets.VERCEL_TOKEN }}, vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}, vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}, vercel-args: "--prod" }
```

---

## 14. Privacy + compliance (India + global)

- Publish a privacy policy at `/privacy`. Must list every data category
  collected (location, email, phone, photos, contacts) and lawful basis.
- Add a "Delete my account" endpoint and a Profile button that calls it.
  ```ts
  @Delete('/users/me') deleteMe(@CurrentUser() u) { return this.users.delete(u.id); }
  ```
  Prisma cascades will remove all dependent rows.
- Indian DPDP Act 2023: declare consent for processing health (medical profile)
  and biometric (face id, fingerprint) data.
- GDPR: only relevant if EU users sign up; if so add a cookie banner and a data
  export endpoint.
- App stores require both a privacy policy URL and an in-app account deletion
  flow (Apple enforces this).

---

## 15. Release checklist

Before flipping the production switch:

- [ ] All env vars set on Render + Vercel
- [ ] `OPENAI_API_KEY` set (or risk engine intentionally heuristic-only)
- [ ] Twilio + SMTP wired and verified by a test SOS to your own phone
- [ ] Firebase Admin SDK wired in `AuthService.oauth()`
- [ ] CORS allow-list contains the production frontend domain only
- [ ] JWT secrets rotated to 32+ char random values (not the example ones)
- [ ] `prisma migrate deploy` ran against production DB
- [ ] `prisma db seed` ran once
- [ ] Sentry DSN configured backend + frontend
- [ ] Privacy policy live at `/privacy`
- [ ] Account deletion endpoint live
- [ ] Capacitor builds signed with production keys
- [ ] Play Store + App Store internal testing tracks happy
- [ ] DNS + SSL green on `app.trekwatch.app` and `api.trekwatch.app`
- [ ] `https://api.trekwatch.app/api/health` returns `{ status: ok, db: up }`
- [ ] UptimeRobot monitor created

When every box is ticked, promote to production. Tag the release: `git tag v1.0.0
&& git push --tags`. The CI workflow above takes care of the rest.

---

## 16. Rollback plan

If a release is bad:

1. Render → Manual Deploy → roll back to the previous deploy (one click).
2. Vercel → Deployments → "Promote to production" on the previous good deploy.
3. If a migration is the culprit: `npx prisma migrate resolve --rolled-back
   <migration_id>` then deploy the previous tag. **Always test migrations on a
   staging DB first.**

---

## 17. Cost estimate (small launch)

| Item | Monthly |
|------|---------|
| Render Postgres + Redis + web service (starter) | $14 |
| Vercel (hobby) | $0 |
| Domain | ~$1 |
| Firebase (free tier) | $0 |
| Twilio (~500 SMS) | ~$5 |
| OpenAI (gpt-4o-mini, ~10k requests) | ~$3 |
| Sentry (free) | $0 |
| **Total** | **~$25/mo** |

Scales linearly with users. The biggest variable is OpenAI — cache hits on the
Risk Engine reduce cost roughly 80 %.

---

You are now ready to ship.

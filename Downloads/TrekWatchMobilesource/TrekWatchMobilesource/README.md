# TrekWatch Pro

**AI-powered safety platform for Himalayan trekkers in India.**
Live GPS tracking, real-time weather, multi-channel SOS, group tracking, and
nine specialised AI engines — wrapped in a PWA that also wraps for the Play
Store and App Store via Capacitor.

> **For the implementation deep-dive, see [`IMPLEMENTATION.md`](./IMPLEMENTATION.md).**
> **For the latest feature-by-feature status, see [`PROJECT_REPORT.md`](./PROJECT_REPORT.md).**
> **For deployment + publishing, see [`PUBLISHING.md`](./PUBLISHING.md).**

---

## Architecture

```
┌──────────────┐   HTTPS    ┌──────────────┐   HTTP   ┌──────────────┐
│   Browser    │ ─────────▶ │   Nginx      │ ──────▶  │   NestJS     │
│   PWA        │            │  /api proxy  │          │   Backend    │
│  React 18    │            │  /ws proxy   │          │   :4000      │
└──────────────┘            └──────────────┘          └──────┬───────┘
       │                                                     │
       ▼                                                     ├──▶ Postgres 16 (Prisma)
┌──────────────────────────────┐                             ├──▶ Redis 7 (cache)
│ Open-Meteo / CARTO tiles /   │                             ├──▶ OpenAI
│ Nominatim (direct calls,     │                             ├──▶ Firebase Admin (Auth + FCM)
│ cached by Workbox)           │                             ├──▶ Twilio (SMS + WhatsApp)
└──────────────────────────────┘                             └──▶ SMTP (email)
                                                                 ↕
                                                          Socket.IO `/ws`
                                                          (group tracking + chat)
```

---

## Tech stack

**Frontend** — React 18 · TypeScript · Vite 5 · Workbox PWA · MapLibre GL JS · Open-Meteo · Nominatim · code-split chunks · offline mutation queue.

**Backend** — NestJS 10 · Prisma 5 · PostgreSQL 16 · Redis 7 · OpenAI SDK · Firebase Admin v14 · Twilio · Nodemailer · Socket.IO · Helmet · Compression · Throttler · class-validator · Swagger.

**Infrastructure** — Docker Compose · Nginx Alpine · Multi-stage Dockerfiles · `.env.example` for both layers.

---

## Quick start

### Full stack (Docker)
```bash
cp backend/.env.example backend/.env
docker compose up --build
# Frontend  → http://localhost:8080
# Backend   → http://localhost:4000
# Swagger   → http://localhost:4000/api/docs
```

### Backend only (needs PG + Redis)
```bash
cd backend
cp .env.example .env
npm install
npx prisma migrate dev
npx prisma db seed
npm run start:dev
```

### Frontend only (offline mode if no backend)
```bash
npm install
npm run dev    # http://localhost:5173
```

### Tests
```bash
cd backend && npm test
```

---

## What's running

| Component | URL | Purpose |
|-----------|-----|---------|
| Frontend (PWA) | http://localhost:5173 (dev) / :8080 (docker) | React app, MapLibre, live GPS |
| Backend API | http://localhost:4000 | REST + Socket.IO + Swagger |
| Swagger UI | http://localhost:4000/api/docs | Full API contract |
| Postgres | localhost:5432 | Primary data store |
| Redis | localhost:6379 | AI cache + idempotency |
| Socket.IO | ws://localhost:4000/ws | Real-time group tracking + chat |

---

## Feature overview

### Core flows
- **Auth**: email/password (bcrypt + JWT), Google/Apple OAuth verified via Firebase Admin (when configured)
- **Tracking**: live GPS, haversine-summed distance, max altitude, GPX-compatible
- **SOS**: multi-channel fan-out — Twilio SMS + WhatsApp + SMTP email + FCM push, audit-logged
- **Group tracking**: Socket.IO `/ws` rooms, location:ping broadcast, in-group chat
- **Offline**: Workbox caches tiles + weather + API responses; mutations queued in `localStorage` and replayed on reconnect

### AI engines (9)
Risk · Weather Intelligence · Trek Recommendation · Smart Alerts · Packing Assistant · Companion Chat · First Aid Triage · Route Advisor · Fitness Coach · Trend Analyzer.
All share a base service with **cache → AI → heuristic fallback** so every endpoint returns a sane response even without an OpenAI key.

### Community
Hazard reports with upvote/downvote (auto-verify at +5 net), proximity bounding-box query, wildlife reports.

### Admin
Stats, user search + suspend, hazard moderation, recent SOS — RBAC-gated to `ADMIN`.

### Achievements
8 badges (FIRST_TREK, TRAIL_BLAZER, CENTURION, PEAK_BAGGER, HIGH_ALTITUDE, EXPEDITION, MULTI_STATE, CAMP_MASTER) evaluated automatically on session completion.

---

## Optional credentials

Every external integration is optional — set the env vars in `backend/.env` to
turn it on; the system stays functional without them.

| Service | Env vars | Without it |
|---------|----------|------------|
| OpenAI | `OPENAI_API_KEY`, `OPENAI_MODEL` | AI engines use heuristic fallback |
| Firebase Admin | `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` | OAuth trusts frontend payload, FCM disabled |
| Twilio | `TWILIO_SID`, `TWILIO_TOKEN`, `TWILIO_FROM`, `TWILIO_WA_FROM` | SOS persists + audit-logs but doesn't deliver SMS/WhatsApp |
| SMTP | `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Email channel disabled |

---

## Tests

```
Test Suites: 6 passed, 6 total
Tests:       12 passed, 12 total
```

Covered: `auth.service`, `tracking.service`, `treks.service`, `groups.service`, `community.service`, `achievements.service`.

---

## Project layout

```
TrekWatchMobilesource/
├── src/                       ← React PWA frontend (20 screens)
│   ├── api.ts                   HTTP client with JWT refresh
│   ├── offline.ts               Offline mutation queue
│   ├── screens/                 Login, Track, Weather, TrekBrowse, TrekDetail, etc.
│   ├── state.tsx                Global Context
│   └── treks.ts                 Static fallback catalog
│
├── backend/                   ← NestJS 10 + Prisma + Postgres + Redis
│   ├── prisma/                  24-model schema + seed script
│   └── src/
│       ├── auth/                JWT + Firebase Admin
│       ├── users/ profiles/ emergency-contacts/
│       ├── treks/ tracking/ sos/ hazards/ notifications/ push/
│       ├── groups/              Socket.IO gateway + REST
│       ├── community/           Hazard voting + wildlife
│       ├── history/             Past trek sessions
│       ├── achievements/        Badge engine
│       ├── admin/               RBAC ADMIN endpoints
│       └── ai/                  10 AI services + base class
│
├── docker-compose.yml
├── Dockerfile.frontend / nginx.conf
├── IMPLEMENTATION.md            ← deep-dive architecture
├── PROJECT_REPORT.md            ← Phase 2 feature changelog
├── PUBLISHING.md                ← Deployment runbook
└── README.md                    ← (this file)
```

---

## License

UNLICENSED — internal project.

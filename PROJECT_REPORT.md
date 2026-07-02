# TrekWatch Pro — Project Report (Phase 2)

This document is a comprehensive snapshot of the project after the Phase 2 build
that added Firebase Admin, Twilio SOS, FCM push, Socket.IO real-time, the 9 AI
engines, community / wildlife reports, offline sync, history + achievements,
admin dashboard, expanded tests, and a performance pass.

---

## Mission

TrekWatch Pro is an AI-powered safety platform for Himalayan trekkers in India.
It guides users **before, during, and after** every trek with live GPS, real
weather, multi-channel SOS, and nine specialised AI engines — wrapped in a PWA
that also wraps for the Play Store and App Store via Capacitor.

---

## Tech stack (current)

### Frontend
- **React 18 + TypeScript + Vite 5** PWA (Workbox)
- **MapLibre GL JS** + CARTO Dark Matter tiles
- **Open-Meteo** + **Nominatim** for live weather + reverse geocoding
- **Service-worker tile + API cache** for offline trekking
- **Offline mutation queue** (`src/offline.ts`) — GPS / SOS / hazards retried on reconnect
- **Code-split chunks** — MapLibre lazy-loaded (~283 KB gzip when needed)

### Backend (NestJS 10 + TypeScript)
- **Postgres 16** via **Prisma 5** (24 models, 6 enums)
- **Redis 7** for AI cache + idempotency
- **Auth**: bcrypt + JWT access/refresh (SHA-256 hashed in DB), Firebase Admin
  v14 verifying Google/Apple ID tokens when configured
- **Outbound channels**: Twilio SMS + Twilio WhatsApp + SMTP email + FCM push
- **Real-time**: Socket.IO `/ws` namespace for group tracking + chat
- **AI**: OpenAI SDK with `AiBaseService` (cache → AI → heuristic fallback)
- **Security**: Helmet, CORS allow-list, ValidationPipe, Throttler (120 req/min),
  compression, RBAC `@Roles(ADMIN)`
- **Docs**: Swagger UI at `/api/docs`

### Infrastructure
- Docker Compose (Postgres + Redis + backend + Nginx-served frontend)
- Multi-stage Dockerfiles
- `.env.example` files for both layers

---

## Modules shipped this phase

| # | Feature | Files | Status |
|---|---------|-------|--------|
| 1 | Firebase Admin auth verification | `auth/firebase.service.ts`, `auth/auth.service.ts` | ✅ verified ID tokens; falls back gracefully when not configured |
| 2 | Twilio SMS + WhatsApp SOS delivery | `notifications/channels.service.ts`, `sos/sos.service.ts` | ✅ multi-channel fan-out, per-contact result, audit log |
| 3 | FCM push notifications | `push/push.module.ts`, `auth/firebase.service.ts` | ✅ `DeviceToken` model, register/unregister, multicast helper |
| 4 | Socket.IO real-time group tracking | `groups/tracking.gateway.ts`, `groups/groups.*` | ✅ JWT-auth handshake, room per group, location:ping + chat:send |
| 5 | AI Weather Intelligence | `ai/engines.service.ts → WeatherIntelService` | ✅ multi-day window scoring |
| 6 | AI Trek Recommendation | `ai/engines.service.ts → RecommendationService` | ✅ uses session history, candidate filtering |
| 7 | AI Smart Alerts | `ai/engines.service.ts → SmartAlertService` | ✅ context-aware (battery, altitude, weather) |
| 8 | AI Packing Assistant | `ai/engines.service.ts → PackingService` | ✅ trek + days + season → categorised list |
| 9 | AI Companion Chat | `ai/engines.service.ts → CompanionService` | ✅ persistent `AiChatSession`, last 10 turns of history |
| 10 | AI First Aid | `ai/engines.service.ts → FirstAidService` | ✅ symptom triage with explicit SOS trigger when red flags appear |
| 11 | AI Route Advisor | `ai/engines.service.ts → RouteAdvisorService` | ✅ uses recent hazards in the model context |
| 12 | AI Fitness Coach | `ai/engines.service.ts → FitnessCoachService` | ✅ progressive 1–12 week plan, JSON-mode output |
| 13 | AI Trend Analyzer | `ai/engines.service.ts → TrendService` | ✅ real internal analytics + AI summary |
| 14 | Community hazard reports | `community/community.module.ts` | ✅ upvote/downvote, auto-verify at +5 net, nearby bbox query |
| 15 | Wildlife reports | `community/community.module.ts` | ✅ `WildlifeReport` model + create/list endpoints |
| 16 | Offline maps + sync | `vite.config.ts`, `src/offline.ts`, `tracking.controller.ts → POST /sync` | ✅ Workbox runtime caching, IndexedDB-less queue, batched sync |
| 17 | Trek history + achievements | `history/history.module.ts`, `achievements/achievements.service.ts` | ✅ 8 badges, evaluated on session stop |
| 18 | Admin dashboard | `admin/admin.module.ts` | ✅ stats, user search, hazard moderation, recent SOS — RBAC ADMIN gated |
| 19 | Test coverage uplift | `*.spec.ts` × 6 | ✅ 12 tests across Auth, Tracking, Achievements, Community, Treks, Groups |
| 20 | Performance pass | `main.ts`, `vite.config.ts`, treks pagination | ✅ gzip on backend, code-split chunks (MapLibre lazy), paginated lists |
| 21 | Docs refresh | this file, IMPLEMENTATION.md, README.md, Swagger | ✅ all up to date |

---

## API surface (Phase 2)

All routes under `/api`. Full schema at `/api/docs`.

### Public
- `GET /health`
- `POST /auth/register | login | oauth | refresh`
- `GET /treks?q=&difficulty=&state=&take=&skip=`
- `GET /treks/:slug`
- `GET /hazards?trekId=`
- `GET /community/hazards/nearby?lat=&lng=&radiusKm=`
- `GET /community/wildlife?trekId=&species=`

### Authenticated
- `POST /auth/logout`
- `GET /users/me`
- `PATCH /profile`
- `GET|POST|DELETE /emergency-contacts`
- `POST|DELETE /push/devices`
- `POST /tracking/sessions`, `POST /tracking/sessions/:id/points`, `POST /tracking/sessions/:id/stop`, `POST /tracking/sync`, `GET /tracking/sessions/active`
- `POST /sos/trigger | :id/resolve`, `GET /sos`
- `POST /hazards`
- `POST /community/hazards/:id/vote`, `POST /community/wildlife`
- `GET|POST /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all`
- `GET|POST /groups`, `POST /groups/join`, `DELETE /groups/:id/leave`, `GET /groups/:id/members`, `GET|POST /groups/:id/chat`
- `GET /history`, `GET /achievements`
- `POST /ai/risk`, `POST /ai/weather`, `POST /ai/recommend`, `POST /ai/alerts`, `POST /ai/packing`, `POST /ai/companion`, `POST /ai/first-aid`, `POST /ai/route`, `POST /ai/fitness`, `GET /ai/trends`

### Admin (RBAC: ADMIN)
- `GET /admin/stats | users | hazards/pending | sos/recent`
- `PATCH /admin/users/:id/active/:flag`
- `PATCH /admin/hazards/:id/verify/:flag`

### WebSocket (`/ws` namespace)
- `group:join`, `group:leave`
- `location:ping` → broadcasts `location:update` to all room members
- `chat:send` → broadcasts `chat:message` (also persisted)

---

## Data model (24 Prisma models)

`User`, `Profile`, `MedicalProfile`, `EmergencyContact`, `Trek`,
`TrackingSession`, `GpsLog`, `SosAlert`, `HazardReport`, `HazardVote`,
`WildlifeReport`, `Notification`, `Achievement`, `RefreshToken`, `AuditLog`,
`AiRiskAssessment`, `AiChatSession`, `Review`, `DeviceToken`,
`TrekGroup`, `GroupMember`, `ChatMessage`.

Enums: `Role`, `AuthProvider`, `Difficulty`, `SosStatus`, `TrackingStatus`,
`HazardKind`.

---

## What runs vs. what activates with credentials

| Capability | Without keys | With keys |
|------------|--------------|-----------|
| Auth (email/password) | ✅ works | ✅ works |
| Google/Apple OAuth | trusts frontend payload (dev only) | cryptographically verified via Firebase Admin |
| SOS persistence + audit | ✅ works | ✅ works |
| SOS SMS / WhatsApp delivery | logs `sms-disabled` per contact | actual Twilio messages, message SIDs returned |
| FCM push | no devices registered | multicast to all user devices |
| AI engines | deterministic heuristic fallback | OpenAI JSON-mode responses, cached in Redis |
| Real-time group tracking | ✅ works (Socket.IO over WS) | ✅ same |
| Offline tile cache | ✅ works (Workbox) | ✅ same |

---

## Test summary

```
Test Suites: 6 passed, 6 total
Tests:       12 passed, 12 total
```

Suites: `auth.service`, `tracking.service`, `treks.service`,
`groups.service`, `community.service`, `achievements.service`.

---

## Build verification

- Backend `tsc --noEmit`: 0 errors
- Frontend `tsc --noEmit`: 0 errors
- Frontend production build:
  - `react` chunk: 140 KB → 45 KB gzip
  - app chunk: 184 KB → 44 KB gzip
  - `maplibre` chunk: 1054 KB → 283 KB gzip *(lazy)*
  - PWA precache: 19 entries (~1.8 MB)
- Backend tests: 12/12 pass

---

## Known remaining work

These are not regressions — they are Phase 3 items that exceed the scope of
this session:

- E2E tests with supertest hitting a live Postgres test container
- Frontend coverage tests (Vitest + React Testing Library suites)
- Capacitor Android + iOS scaffolding (see PUBLISHING.md §7–8)
- pgvector RAG embeddings for trek-knowledge retrieval
- Sentry + Prometheus wiring (deployment-time, see PUBLISHING.md §10)
- Stripe/Razorpay payments for premium tier
- Admin UI (separate React app — schema + API are ready)

---

## How to run

```bash
# Full stack
cp backend/.env.example backend/.env
docker compose up --build
# → frontend at :8080, backend at :4000, Swagger at :4000/api/docs

# Backend only (needs PG + Redis running)
cd backend && npm install && npx prisma migrate dev && npm run start:dev

# Frontend only (offline mode without backend)
npm install && npm run dev
```

# BMS Chat

BMS Chat is a Persian-first, RTL full-stack chat application with a React web client, Express API, MongoDB persistence, Ably-powered realtime events, peer-to-peer WebRTC calls, and an optional 3D campsite with LiveKit spatial voice.

[English](./README.md) · [فارسی](./READMEFA.md)

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Key Features](#2-key-features)
3. [Screenshots / Preview](#3-screenshots--preview)
4. [Architecture Overview](#4-architecture-overview)
5. [Technology Stack](#5-technology-stack)
6. [Project Structure](#6-project-structure)
7. [System Requirements](#7-system-requirements)
8. [Prerequisites](#8-prerequisites)
9. [Installation Guide](#9-installation-guide)
10. [Environment Variables Configuration](#10-environment-variables-configuration)
11. [Frontend Setup](#11-frontend-setup)
12. [Backend Setup](#12-backend-setup)
13. [Database Setup](#13-database-setup)
14. [Running Locally](#14-running-locally)
15. [Production Build](#15-production-build)
16. [Deployment Guide](#16-deployment-guide)
17. [API Documentation](#17-api-documentation)
18. [Real-time Communication Architecture](#18-real-time-communication-architecture)
19. [Authentication & Security](#19-authentication--security)
20. [WebRTC Architecture](#20-webrtc-architecture)
21. [Game Module Architecture](#21-game-module-architecture)
22. [PWA Support](#22-pwa-support)
23. [External Services & Integrations](#23-external-services--integrations)
24. [Troubleshooting](#24-troubleshooting)
25. [Contributing](#25-contributing)
26. [License](#26-license)

## 1. Project Overview

The repository contains independent `frontend/` and `backend/` npm projects. The browser uses HTTP REST calls for durable operations and Ably channels for realtime delivery and signaling. Express persists users, rooms, messages and related records in MongoDB. Browsers negotiate calls directly with one another; LiveKit is a separate optional voice transport for the 3D game.

The active implementation does **not** use Socket.IO. The old Socket.IO architecture and commands in earlier documentation were stale. There is also no committed root license file; see [License](#26-license).

## 2. Key Features

- JWT-based registration, login, profiles, settings and account operations.
- Public/private rooms, invite links, membership management and deterministic direct-message rooms.
- Persisted messages, edit/delete, reactions, read state, unread notifications and message history returned when joining a room.
- Ably-powered messages, presence, typing, notifications, call signaling and game synchronization.
- Direct-to-object-storage file upload using short-lived S3-compatible presigned URLs.
- 1:1 and group audio/video calls using browser WebRTC; screen sharing is implemented for 1:1 calls.
- Optional browser Web Push notifications.
- A 3D multiplayer campsite with player synchronization, activities, quests, decoration persistence and optional LiveKit spatial voice.
- Responsive Persian RTL interface and a Vite PWA manifest/service worker.

## 3. Screenshots / Preview

Screenshots are not maintained in the repository documentation. Add genuine application screenshots here when they are available; no mock screenshots are included.

## 4. Architecture Overview

```mermaid
flowchart LR
  B[Browser: React + Vite + PWA]
  API[Express REST API]
  DB[(MongoDB / Mongoose)]
  Ably[Ably Pub/Sub]
  Obj[(S3-compatible object storage)]
  Peers[Peer browsers: WebRTC]
  LK[LiveKit server / cloud]
  TURN[TURN credential endpoints]
  Push[Browser push services]

  B -->|HTTP: auth, rooms, messages, calls, push| API
  API --> DB
  B <-->|Ably channels and presence| Ably
  API <-->|tokens and publish| Ably
  B -->|request presign; direct PUT| Obj
  API -->|signed upload URL| B
  B <-->|audio/video and game data channels| Peers
  B -->|request ICE configuration| API
  API --> TURN
  B -->|request game voice token| API
  API --> LK
  B <-->|LiveKit voice media/data| LK
  API -->|Web Push| Push
```

The production backend can serve `frontend/dist` as a single-page application. Separate deployment configurations also exist for Vercel rewrites and a Cloudflare Worker proxy. No Docker or Compose configuration is present.

### Frontend/backend communication

```mermaid
sequenceDiagram
  participant UI as React UI
  participant API as Express API
  participant DB as MongoDB
  participant RT as Ably
  participant Store as Object storage
  UI->>API: REST request (cookie and/or Bearer JWT)
  API->>DB: read/write durable records
  DB-->>API: result
  API-->>UI: JSON response
  UI->>RT: connect with server-issued Ably credentials
  API->>RT: publish persisted-message events
  RT-->>UI: realtime message, presence or notification event
  UI->>API: request upload URL
  API-->>UI: presigned PUT URL
  UI->>Store: PUT file bytes directly
```

## 5. Technology Stack

| Area | Technologies verified in manifests/source |
|---|---|
| Runtime and API | Node.js (ES modules), Express 4, REST, `express-rate-limit` |
| Data | MongoDB, Mongoose 9 |
| Authentication | `jsonwebtoken`, `bcryptjs`, `cookie-parser` |
| Realtime | Ably Pub/Sub server and device SDKs |
| Peer media | Browser WebRTC (`RTCPeerConnection`) |
| Game voice | LiveKit server SDK and React/client SDKs |
| File storage | AWS SDK v3 against an S3-compatible endpoint; presigned PUT |
| Push | `web-push`, VAPID, browser Service Worker Push API |
| Frontend | React 19, React Router 7, Vite 8, Tailwind CSS 4, Zustand |
| 3D | Three.js, React Three Fiber, Drei, postprocessing |
| Build/PWA | `vite-plugin-pwa`, Workbox, ESLint, nodemon |

`@upstash/blob` is listed as a backend dependency but is not used in the inspected runtime. There is no active Socket.IO dependency/client/server.

## 6. Project Structure

```text
.
├── README.md
├── READMEFA.md
├── frontend/
│   ├── .env.example
│   ├── package.json
│   ├── vite.config.js
│   ├── public/                 # PWA assets, service worker and 3D/audio assets
│   └── src/
│       ├── App.jsx             # route/session lifecycle
│       ├── components/         # authentication, chat, call and notification UI
│       ├── hooks/              # chat and WebRTC hooks
│       ├── lib/                # API/realtime, push and ICE helpers
│       ├── pages/              # profile, settings, invite and offline pages
│       ├── stores/             # notification state
│       └── game/               # 3D campsite and game networking
├── backend/
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── server.js           # middleware, routes, startup and SPA serving
│       ├── config/             # MongoDB, Ably and object storage clients
│       ├── middleware/         # rate limits
│       ├── models/             # Mongoose schemas
│       ├── routes/              # auth and /api endpoints
│       ├── services/            # push and room helpers
│       └── utils/               # JWT, CORS, migration and shared helpers
├── worker/                     # Cloudflare Worker API proxy
└── wrangler.jsonc
```

## 7. System Requirements

- Node.js **20.19+ or 22.12+** (Vite 8 requirement) and npm.
- A running MongoDB instance, local or hosted.
- Network access to Ably for realtime features.
- Modern WebRTC-capable browser. HTTPS is required for deployed secure cookies, camera/microphone access and push APIs.

## 8. Prerequisites

For core local chat, configure MongoDB, a private `JWT_SECRET`, and an Ably API key. Object storage is required for file uploads. LiveKit, VAPID and Hugging Face TURN credentials are optional feature integrations. See [Environment Variables Configuration](#10-environment-variables-configuration).

### Verified external account/documentation links

- MongoDB Atlas: [Atlas signup](https://www.mongodb.com/cloud/atlas/register), [connection string documentation](https://www.mongodb.com/docs/manual/reference/connection-string/).
- Ably: [official token-authentication documentation](https://ably.com/docs/auth/token). Dashboard/signup address: [Registration / Dashboard URL — To be added].
- LiveKit: [LiveKit Cloud dashboard](https://cloud.livekit.io/), [token and grants documentation](https://docs.livekit.io/frontends/reference/tokens-grants/).
- Hugging Face: [access-token settings](https://huggingface.co/settings/tokens).
- FastRTC TURN credential endpoints used by backend: [turn.fastrtc.org](https://turn.fastrtc.org/credentials?ttl=600), [Hugging Face Space](https://fastrtc-turn-service.hf.space/credentials?ttl=600).
- Web Push: [web-push documentation and VAPID key generation](https://github.com/web-push-libs/web-push#command-line).
- Vite environment behavior: [environment variables and modes](https://vite.dev/guide/env-and-mode).
- Deployment references: [Vercel signup](https://vercel.com/signup) and [documentation](https://vercel.com/docs), [Cloudflare Workers dashboard](https://dash.cloudflare.com/?to=/:account/workers-and-pages/templates) and [documentation](https://developers.cloudflare.com/workers/).

## 9. Installation Guide

Run each project from its own directory. On Windows PowerShell, macOS or Linux, use the same `cd` and npm commands (open separate terminals for the backend and frontend):

```bash
git clone <repository-url>
cd <repository-directory>
cd backend
npm ci
```

Then configure `backend/.env` by copying `backend/.env.example` and filling the required credentials. In a second terminal:

```bash
cd <repository-directory>/frontend
npm ci
```

Create `frontend/.env` from `frontend/.env.example` if you need to override its documented defaults. Environment files are local configuration; do not commit populated `.env` files.

## 10. Environment Variables Configuration

Copy the templates without replacing existing local files:

```text
backend/.env.example  -> backend/.env
frontend/.env.example -> frontend/.env
```

The templates contain every runtime environment variable verified in backend/frontend source. `VITE_` values are compiled into browser-delivered code; they are public. Never put private keys, database credentials, JWT secrets, Ably API keys, or VAPID private keys in frontend variables. Variables used only by the separate Cloudflare Worker are deployment configuration (`BACKEND_ORIGIN` in `wrangler.jsonc`), not frontend/backend `.env` settings. `import.meta.env.DEV` is a Vite-provided mode flag, not a developer-configured variable.

### Backend variables

| Variable | Requiredness | Purpose and setup |
|---|---|---|
| `MONGODB_URI` | Required | MongoDB connection string. Use local `mongodb://127.0.0.1:27017/bms-chat` or create an Atlas deployment and copy its Node.js connection string. |
| `JWT_SECRET` | Required | Private key for signing/verifying application JWTs. Generate a unique high-entropy value; do not use the example. |
| `PORT` | Optional (default `3000`) | Express listen port. |
| `CORS_ORIGIN` | Optional | Comma-separated extra allowed browser origins; takes precedence over `CORS_ORIGINS` and `FRONTEND_URL`. |
| `CORS_ORIGINS` | Optional | Fallback comma-separated extra origins. |
| `FRONTEND_URL` | Optional | Last fallback origin setting. Built-in origins remain allowed. |
| `ABLY_API_KEY` | Required for realtime app operation | Server-side Ably API key for token issuance, publishing and presence. Create an Ably app/key; see the registration note above. Never expose it to the browser. |
| `S3_BUCKET_NAME` | Required for file uploads | Bucket/container name in the configured S3-compatible provider. |
| `S3_ACCESS_KEY` | Required for file uploads | Storage access key. Obtain from the selected provider. |
| `S3_SECRET_KEY` | Required for file uploads | Storage secret. Obtain from the selected provider; keep private. |
| `S3_ENDPOINT` | Required for file uploads | S3-compatible endpoint, e.g. provider's endpoint URL. Set bucket CORS and public URL access according to your storage design. Provider-specific dashboard URL: [Registration / Dashboard URL — To be added]. |
| `S3_REGION` | Required for file uploads | Region accepted by the selected S3-compatible provider. |
| `VAPID_PUBLIC_KEY` | Optional; together with private key enables Web Push | Generate using the linked `web-push` command-line tool. Also set the same public key in frontend `VITE_VAPID_PUBLIC_KEY`. |
| `VAPID_PRIVATE_KEY` | Optional; paired with public key | Private VAPID signing key generated alongside public key. Backend only. |
| `VAPID_SUBJECT` | Optional | VAPID contact URI (`mailto:` or HTTPS); defaults to `mailto:admin@example.com`. Use a real contact URI for production. |
| `LIVEKIT_API_KEY` | Optional; required with secret for game voice | API key from a LiveKit project. |
| `LIVEKIT_API_SECRET` | Optional; required with key for game voice | LiveKit project secret; backend only. |
| `LIVEKIT_URL` | Optional for app; needed for browser to connect to voice | LiveKit WebSocket URL (typically `wss://...`) from the project. |
| `HF_TOKEN` | Optional | Hugging Face access token used by the backend to request credentials from its configured FastRTC TURN endpoints. Without it or on upstream failure, the API returns Google STUN only. |

### Frontend variables

| Variable | Requiredness | Purpose and setup |
|---|---|---|
| `VITE_API_URL` | Optional locally (defaults to `http://localhost:3000`); set for separate backend deployments | Absolute Express base URL used by frontend API clients. Set before building the frontend. |
| `VITE_VAPID_PUBLIC_KEY` | Optional; required for browser push subscription | Public half of the same backend VAPID key pair. This is public by design; never put the private half in Vite env. |

The local `VITE_SOCKET_URL` setting is not consumed by current frontend code and is intentionally not included. Vite exposes prefixed environment values to client code; see [Vite env documentation](https://vite.dev/guide/env-and-mode).

### Creating the external-service credentials

1. **MongoDB:** create an Atlas account/deployment at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register), configure a database user and network access for your backend, then copy the connection string from the deployment's connect flow into `MONGODB_URI`. For fully local development, run MongoDB locally instead. Atlas free-tier availability/limits vary; review current [pricing](https://www.mongodb.com/pricing).
2. **Ably:** create an Ably application, create/copy an API key from its dashboard, and set `ABLY_API_KEY`. The application requests short-lived credentials through its API. Ably dashboard URL: [Registration / Dashboard URL — To be added]. Do not send the API key to Vite/browser code. No free-tier quota is claimed here; check the provider's current plan details.
3. **S3-compatible storage:** select a provider implementing the S3 API, create a bucket and least-privilege upload credentials, then map endpoint, region, bucket and credentials to the five `S3_*` variables. Configure bucket CORS to allow browser `PUT` from your frontend origin and ensure uploaded `publicUrl` values are retrievable as intended. The repository does not establish a provider onboarding/dashboard link; use [Registration / Dashboard URL — To be added].
4. **LiveKit (optional game voice):** create a project at [LiveKit Cloud](https://cloud.livekit.io/), copy its API key and secret to `LIVEKIT_API_KEY` and `LIVEKIT_API_SECRET`, and set its WebSocket URL as `LIVEKIT_URL`. Missing keys disable token issuance; the game can otherwise run without LiveKit voice. Review current [pricing](https://livekit.com/pricing); no quota assumptions are made here.
5. **Web Push (optional):** generate a VAPID pair locally with `npx web-push generate-vapid-keys --json`; put the public/private values in backend variables and copy only the public key into `VITE_VAPID_PUBLIC_KEY`. Use `VAPID_SUBJECT` for a real `mailto:`/HTTPS contact. This flow does not require a separate BMS-owned provider account. Web Push requires browser permission, a working service worker and a secure deployed origin (localhost is treated as a secure development context by browsers).
6. **TURN credentials (optional enhancement):** `HF_TOKEN` is a Hugging Face access token configured at [Hugging Face token settings](https://huggingface.co/settings/tokens). The backend requests temporary credentials from the FastRTC endpoints embedded in its source. Without it, Google STUN-only configuration is returned. The external endpoint's availability/quotas are not guaranteed by this repository.

No email delivery provider or email configuration is implemented. The S3 endpoint currently used by deployment configuration is not enough to establish the storage provider's onboarding URL; choose and configure your own S3-compatible service.

## 11. Frontend Setup

```bash
cd frontend
npm ci
npm run dev
```

Vite listens on `http://localhost:5001` and proxies `/auth`, `/upload` and `/api` to `VITE_API_URL` (default `http://localhost:3000`). Many API helpers also use the absolute `VITE_API_URL`, so set it correctly when frontend and backend are hosted separately. `npm run lint` runs ESLint; there is no frontend test script.

## 12. Backend Setup

```bash
cd backend
npm ci
npm run dev
```

The backend connects to MongoDB before it starts listening, attempts a best-effort legacy room-member migration, and listens on `0.0.0.0:<PORT>` (default `3000`). `npm start` runs the same server without nodemon. The backend test script is a placeholder and exits with an error.

## 13. Database Setup

MongoDB is mandatory. Use an available local MongoDB service or Atlas and configure `MONGODB_URI`. Mongoose models create/use collections for `User`, `Room`, `Message`, `Notification`, `PushSubscription`, `GroupCall` and `CampPlacement`. Startup runs a legacy room membership migration.

```mermaid
erDiagram
  USER ||--o{ ROOM_MEMBER : joins
  USER ||--o{ MESSAGE : sends
  USER ||--o{ NOTIFICATION : receives
  USER ||--o{ PUSH_SUBSCRIPTION : registers
  USER ||--o{ GROUP_CALL_PARTICIPANT : participates
  USER ||--o{ CAMP_PLACEMENT : updates
  ROOM ||--o{ ROOM_MEMBER : contains
  ROOM_NAME ||--o{ MESSAGE : identifies
  ROOM_NAME ||--o{ GROUP_CALL : identifies
  ROOM_KEY ||--o| CAMP_PLACEMENT : identifies
```

`ROOM_MEMBER`, `GROUP_CALL_PARTICIPANT`, `ROOM_NAME` and `ROOM_KEY` in this diagram denote embedded references/string keys, not separate Mongoose models. Messages and calls identify rooms using strings rather than a `Room` document reference. These are not cascading relational constraints.

## 14. Running Locally

1. Start MongoDB locally or prepare an Atlas URI.
2. Copy `backend/.env.example` to `backend/.env`; set `MONGODB_URI`, a unique `JWT_SECRET`, and `ABLY_API_KEY` for realtime operation. Configure storage if testing file upload.
3. In a backend terminal run `cd backend && npm ci && npm run dev`.
4. In a second terminal run `cd frontend && npm ci && npm run dev`.
5. Visit `http://localhost:5001`.

The frontend directly calls backend absolute URLs for several operations. If proxy routing is not used, ensure `VITE_API_URL=http://localhost:3000` and backend CORS includes the frontend origin (the default allowlist includes localhost:5001). Cookies are configured as `Secure` and `SameSite=None`; browser handling on plain HTTP localhost can vary. The returned Bearer token is also used by API calls.

There is a combined `npm start` script under `frontend/`, but the recommended setup uses two terminals for clearer logs. The root package's `start` script references scripts that are not defined at the root and is not a supported run command.

## 15. Production Build

```bash
cd frontend
npm ci
npm run build
```

This writes `frontend/dist`. To use Express as the combined web/API server, build the frontend before starting the backend:

```bash
cd backend
npm ci
npm start
```

Vite's preview server uses port `5000` (`npm run preview`); it is a preview tool, not a production server. Run `npm run lint` from `frontend/`. No automated test suite is configured.

## 16. Deployment Guide

- Provide a Node.js runtime compatible with Vite 8 and backend dependencies, MongoDB connectivity, and a persistent configuration/secrets store.
- Build the frontend with deployment-specific `VITE_API_URL` and `VITE_VAPID_PUBLIC_KEY` values. Vite values are build-time public values.
- Deploy the Express backend with `MONGODB_URI`, `JWT_SECRET`, `ABLY_API_KEY` and any enabled feature credentials. Configure `CORS_ORIGIN` for actual browser origins and serve over HTTPS.
- If Express serves the SPA, deploy `frontend/dist` at the expected relative location so the backend's SPA serving path resolves.
- `frontend/vercel.json` rewrites API paths to a hard-coded backend origin. `wrangler.jsonc` serves the built assets and sets `BACKEND_ORIGIN` for the Cloudflare Worker proxy. Review these existing targets before deploying a fork; they are not controlled by `.env.example`.
- Configure the storage bucket's access policy, CORS and public URL behavior. Keep credentials in server-side secret storage.
- In multi-instance deployments, note that some call state, game character claims, caches and rate-limit state are process-local. Ably/MongoDB do not make those in-memory maps shared between instances.

No Dockerfile, Compose file or CI pipeline was found. The built-in root `npm start` is not valid because it calls undefined root scripts.

## 17. API Documentation

All routes are mounted in `backend/src/server.js`. Protected routes accept the `token` cookie or `Authorization: Bearer <JWT>` unless otherwise noted. This is a route index, not a complete schema/OpenAPI specification.

| Base path | Implemented endpoint groups |
|---|---|
| `/auth` | `POST /register`, `/login`, `/logout`, `/change-password`, `/logout-all`; `GET /me`, `/profile`, `/profile/:username`, `/call-token`; `PATCH /profile`, `/settings`; `DELETE /account` |
| `/api/rooms` | `GET /search`, `/list`, `/info`, `/:name/info`, `/:name/members`, invite info; `POST /create`, `/:name/join`, `/join`, `/leave`, `/delete`, `/:name/invite-link`, `/:name/revoke-invite`, `/:name/invite-user`, `/:name/remove-member`, `/join/:inviteCode`, `/open-dm`; `PUT /:name/description` |
| `/api/messages` | `POST /send`, `/edit`, `/delete`, `/react`, `/system`, `/mark-read`, `/:roomId/read` |
| `/api/notifications` | `GET /`, `POST /mark-read` |
| `/api/calls` | `POST /signal`, `/group/start`, `/group/join`, `/group/heartbeat`, `/group/leave`, `/game/claim-character`, `/game/release-character`; `GET /group/active`, `/game/campsites` |
| `/api/ably` | `POST /auth` |
| `/api/livekit` | `POST /token`; `GET /room-name`, `/health` |
| `/api/turn-credentials` | `GET /` |
| `/api/push` | `GET /public-key`, `/status`; `POST /subscribe`, `/unsubscribe`, `/test` |
| `/api/placements` | `GET /:roomName`, `PUT /:roomName`, `DELETE /:roomName` |
| `/upload` | `POST /presign` |

Message history is returned from room join and DM-open operations; no dedicated message-history GET endpoint exists in this backend. Upload presigning is not protected by the auth middleware in the route. Check backend source for payload fields and response details before writing an API client.

## 18. Real-time Communication Architecture

Ably is the realtime event bus, not Socket.IO. After authentication, the client obtains Ably credentials from `POST /api/ably/auth`. The frontend subscribes to room/DM channels, per-user notification channels and presence. Sending a message calls REST; the backend stores it in MongoDB, publishes a `new-message` event and creates notification records for room members. The sender's optimistic UI reconciles with the REST response. Edits, deletes and reactions are also persisted where implemented and published through Ably.

```mermaid
sequenceDiagram
  participant Sender as Sender browser
  participant API as Express API
  participant DB as MongoDB
  participant Ably as Ably
  participant Recipient as Recipient browser
  Sender->>API: POST /api/messages/send
  API->>DB: create Message
  API->>Ably: publish new-message to room channel
  API->>DB: create Notification records
  API->>Ably: publish per-user notification event
  API-->>Sender: persisted message JSON
  Ably-->>Recipient: realtime message / notification
  Recipient->>API: GET /api/notifications (when needed)
```

Room/message retrieval is REST-based, not a WebSocket history request. Browser push is a separate optional path using stored subscriptions and Web Push.

## 19. Authentication & Security

```mermaid
sequenceDiagram
  participant Browser
  participant API as Express /auth
  participant DB as MongoDB
  Browser->>API: POST /auth/login (credentials)
  API->>DB: find user and verify bcrypt hash
  API->>API: sign 7-day JWT
  API-->>Browser: httpOnly token cookie + JSON user/token
  Browser->>API: request with cookie and/or Bearer token
  API->>DB: validate session/user on auth routes
  API-->>Browser: protected resource
```

Registration and login hash passwords with bcrypt. JWT payloads contain user ID and username and expire after seven days. Auth cookies are `httpOnly`, `Secure`, `SameSite=None`, path `/`, and seven days; API clients may also send the returned token as a Bearer credential. Frontend restores the session through `GET /auth/me`.

Security-sensitive implementation notes for operators: backend auth middleware behavior is not uniform across all route files; some routes verify JWT cryptographically without the auth router's database/revocation check. The Ably token route currently grants wildcard channel capabilities. Some message/call endpoints have authorization checks that are narrower or less consistent than room membership; the upload presign endpoint is unauthenticated. These are implementation limitations, not security guarantees. Review and harden before exposing a production instance to untrusted users. Use HTTPS, least-privilege storage credentials, a unique JWT secret, and rotate any credential that may have been exposed.

Express applies global/API and route-specific rate limits. Limit counters are in process memory; they are not shared between replicas. CORS permits built-in origins plus configured values. Do not treat CORS as authentication or authorization.

## 20. WebRTC Architecture

```mermaid
sequenceDiagram
  participant A as Caller browser
  participant API as Express signaling API
  participant Ably
  participant B as Callee browser
  A->>API: POST /api/calls/signal (invite)
  API->>Ably: incoming-call notification
  B->>API: accept/continue signaling flow
  A->>Ably: SDP offer and ICE candidates
  Ably-->>B: offer and ICE events
  B->>Ably: SDP answer and ICE candidates
  Ably-->>A: answer and ICE events
  A->>B: direct peer media via RTCPeerConnection
  B->>A: direct peer media via RTCPeerConnection
```

The backend coordinates invitations and relays signaling via Ably; audio/video is peer-to-peer, not routed through Express. The 1:1 implementation includes audio/video tracks, mute/deafen and screen sharing. Group calls use WebRTC peer mesh, with REST-maintained call/participant state and Ably signaling; they are not LiveKit SFU calls. The frontend requests ICE configuration from `/api/turn-credentials`; without available TURN credentials, only STUN fallback is returned and some NAT/firewall combinations may fail. Calls require browser permission and usually HTTPS outside localhost.

## 21. Game Module Architecture

The game is a lazy-loaded Three.js/React Three Fiber campsite, integrated in the chat UI. It contains scene/world/asset systems, local player controls, quests and activities (including fishing/cooking), decoration UI and persistence, plus game-specific hooks and stores.

Game position and actions use Ably presence/events; direct WebRTC data channels provide peer mesh synchronization where available. Backend REST routes claim/release a character, report campsite counts and persist room placements. Some character claim/call coordination is held in process memory. Decoration state is synchronized over Ably and persisted through `/api/placements`. Spatial voice is separate: the frontend requests a token at `/api/livekit/token`, then joins the LiveKit room and sends spatial metadata used for distance-based audio volume. LiveKit voice is optional; the 3D experience is designed to remain available without it.

```mermaid
flowchart LR
  Chat[Chat UI] --> Overlay[Lazy GameOverlay]
  Overlay --> Canvas[GameCanvas / React Three Fiber]
  Canvas --> Assets[Asset manifest, GLB models and sounds]
  Overlay --> Local[Player controls, quests, activities, settings]
  Local <-->|presence and action events| Ably[Ably channels]
  Local <-->|position data channels when available| Peer[Other browsers / WebRTC mesh]
  Overlay -->|character and placement REST| API[Express API]
  API --> DB[(MongoDB placements and game records)]
  Overlay -->|voice token| API
  Overlay <-->|spatial voice| LiveKit[LiveKit]
```

## 22. PWA Support

`vite-plugin-pwa` generates a manifest and Workbox service worker with automatic update registration. The manifest sets Persian language and RTL direction, standalone display, icons and app colors. The config imports `public/push-sw.js` into the generated service worker for push handling, excludes large game/Draco assets from precaching and limits precache assets to 10 MiB each. PWA development options are enabled in the current Vite config. Push notifications additionally require VAPID configuration, browser permission and a supported secure context.

## 23. External Services & Integrations

| Service | Role | Required? | Credential/source |
|---|---|---|---|
| MongoDB (local or Atlas) | Persistent app data | Yes | `MONGODB_URI`; Atlas connection string or local URI |
| Ably | Realtime pub/sub and presence | Required for realtime features | `ABLY_API_KEY` server-side |
| S3-compatible storage | File uploads | Only for uploads | Five `S3_*` settings |
| LiveKit | Optional game spatial voice | No for chat/game core | Three `LIVEKIT_*` settings |
| Hugging Face + configured FastRTC endpoints | Optional temporary TURN credential retrieval | No; STUN fallback exists | `HF_TOKEN` |
| Web Push/VAPID | Browser push delivery | Optional | VAPID key pair generated locally; public key also in Vite |
| Cloudflare Workers | Optional hosting/proxy configuration present in repository | No | `BACKEND_ORIGIN` in Wrangler config; use Cloudflare dashboard/secret management when deploying |
| Vercel | Optional frontend rewrites config present | No | Existing `frontend/vercel.json`; its backend target is hard-coded |

No email integration is implemented. `@upstash/blob` is an unused declared dependency, not an active external integration. The project has no application-specific Redis integration. Service-plan limits/pricing can change; follow provider links above rather than relying on unverified quota claims.

## 24. Troubleshooting

- **Backend exits before listening:** verify `MONGODB_URI`, database reachability and Atlas network access; startup requires a successful connection.
- **Realtime/chat appears disconnected:** verify `ABLY_API_KEY` on backend and that frontend can reach `VITE_API_URL` and `/api/ably/auth`.
- **Login cookie is not retained locally:** cookies are always `Secure` and `SameSite=None`; check browser policy and use Bearer-token fallback behavior. Production must use HTTPS and correct credentialed CORS origins.
- **Frontend API requests hit the wrong host:** `VITE_API_URL` is used at build time by direct API helpers. Set it before `npm run build`; Vercel/Worker rewrites do not override absolute requests to another host.
- **Uploads fail:** confirm all five `S3_*` settings, bucket CORS for browser PUT, credentials, endpoint/region, bucket policy and public URL accessibility.
- **Calls fail on restrictive networks:** check microphone/camera permission, HTTPS, TURN service access and NAT/firewall. The STUN-only fallback is not sufficient for every network.
- **Game voice is unavailable:** check all three `LIVEKIT_*` settings and `/api/livekit/health`; core game functionality does not require LiveKit voice.
- **Push is unavailable:** check matching VAPID public/private keys, frontend public key, HTTPS, permission and service worker registration.
- **Vite/Node engine errors:** use Node.js 20.19+ or 22.12+ as required by Vite 8.
- **Root `npm start` fails:** run scripts from `frontend/` and `backend/`; root start references undefined scripts.

## 25. Contributing

1. Fork the repository and create a focused branch.
2. Install frontend/backend dependencies in their respective directories.
3. Keep secrets out of commits and do not modify unrelated local `.env` files.
4. Run `npm run lint` from `frontend/` and `npm run build` before submitting frontend changes. The backend currently has no automated test suite.
5. Describe behavior changes, configuration changes and validation performed in the pull request.

## 26. License

No root `LICENSE` file was present during this audit. The backend package manifest declares `ISC`, but that does not establish a repository-wide license. Confirm the project's intended license and add an authoritative root license file before treating the repository as licensed for redistribution.

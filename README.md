<!-- BMS Chat documentation -->
<p align="center">
  <a href="./README.md">English</a> · <a href="./READMEFA.md">فارسی</a>
</p>

<p align="center">
  <img src="docs/assets/bms-hero-en.svg" alt="BMS Chat — realtime conversations, calls and a 3D campfire">
</p>

<h1 align="center">BMS Chat</h1>

<p align="center">
  <strong>Persian-first realtime conversations with rooms, DMs, WebRTC calls, direct file sharing, and a cozy 3D campsite.</strong>
</p>

<p align="center">
  <a href="https://bms-chat.borhan13.workers.dev"><img alt="Verified live demo on Cloudflare Workers" src="https://img.shields.io/badge/LIVE_DEMO-CLOUDFLARE_WORKERS-0A0C18?style=for-the-badge&logo=cloudflare&logoColor=F5F7FF"></a>
  <a href="#6-deploy-your-own-production-instance"><img alt="Deploy your own production instance" src="https://img.shields.io/badge/DEPLOY_YOUR_OWN-6366F1?style=for-the-badge"></a>
  <a href="#7-running-locally"><img alt="Run locally" src="https://img.shields.io/badge/RUN_LOCALLY-8B5CF6?style=for-the-badge"></a>
  <a href="#18-api-documentation"><img alt="API reference" src="https://img.shields.io/badge/API_REFERENCE-8B5CF6?style=for-the-badge"></a>
  <a href="./READMEFA.md"><img alt="Read in Persian" src="https://img.shields.io/badge/READ_IN_PERSIAN-D946EF?style=for-the-badge"></a>
</p>

<p align="center">
  <img alt="React 19" src="https://img.shields.io/badge/REACT_19-20232A?style=flat-square&logo=react&logoColor=61DAFB">
  <img alt="Node.js" src="https://img.shields.io/badge/NODE.JS-339933?style=flat-square&logo=nodedotjs&logoColor=white">
  <img alt="Express" src="https://img.shields.io/badge/EXPRESS_4-000000?style=flat-square&logo=express&logoColor=white">
  <img alt="MongoDB" src="https://img.shields.io/badge/MONGODB-47A248?style=flat-square&logo=mongodb&logoColor=white">
  <img alt="Ably" src="https://img.shields.io/badge/ABLY-FF5416?style=flat-square&logoColor=white">
  <img alt="WebRTC" src="https://img.shields.io/badge/WEBRTC-333333?style=flat-square&logoColor=white">
  <img alt="LiveKit" src="https://img.shields.io/badge/LIVEKIT-1FD5B9?style=flat-square&logoColor=white">
  <img alt="Three.js" src="https://img.shields.io/badge/THREE.JS-000000?style=flat-square&logo=threedotjs&logoColor=white">
  <img alt="PWA" src="https://img.shields.io/badge/PWA-5A0FC8?style=flat-square&logo=pwa&logoColor=white">
</p>

<p align="center">
  <sub>English documentation · React 19 · Express 4 · MongoDB · Ably · WebRTC · optional LiveKit voice · installable PWA</sub>
</p>

<p align="center">
  <img src="docs/assets/bms-divider.svg" alt="">
</p>

<details open>
<summary><strong>Table of Contents / 27 chapters</strong></summary>

<table>
<tr>
<td width="50%" valign="top">

<a href="#1-project-overview">01. Project Overview</a><br>
<a href="#2-key-features">02. Key Features</a><br>
<a href="#3-screenshots--preview">03. Screenshots / Preview</a><br>
<a href="#4-architecture-overview">04. Architecture Overview</a><br>
<a href="#5-technology-stack">05. Technology Stack</a><br>
<a href="#6-deploy-your-own-production-instance">06. Deploy Your Own Production Instance</a><br>
<a href="#7-running-locally">07. Running Locally</a><br>
<a href="#8-project-structure">08. Project Structure</a><br>
<a href="#9-system-requirements">09. System Requirements</a><br>
<a href="#10-prerequisites">10. Prerequisites</a><br>
<a href="#11-installation-guide">11. Installation Guide</a><br>
<a href="#12-environment-variables-configuration">12. Environment Variables Configuration</a><br>
<a href="#13-frontend-setup">13. Frontend Setup</a>

</td>
<td width="50%" valign="top">

<a href="#14-backend-setup">14. Backend Setup</a><br>
<a href="#15-database-setup">15. Database Setup</a><br>
<a href="#16-production-build">16. Production Build</a><br>
<a href="#17-production-operations--hosting-notes">17. Production Operations &amp; Hosting Notes</a><br>
<a href="#18-api-documentation">18. API Documentation</a><br>
<a href="#19-real-time-communication-architecture">19. Real-time Communication Architecture</a><br>
<a href="#20-authentication--security">20. Authentication &amp; Security</a><br>
<a href="#21-webrtc-architecture">21. WebRTC Architecture</a><br>
<a href="#22-game-module-architecture">22. Game Module Architecture</a><br>
<a href="#23-pwa-support">23. PWA Support</a><br>
<a href="#24-external-services--integrations">24. External Services &amp; Integrations</a><br>
<a href="#25-troubleshooting">25. Troubleshooting</a><br>
<a href="#26-contributing">26. Contributing</a><br>
<a href="#27-license">27. License</a>

</td>
</tr>
</table>

</details>

## 1. Project Overview

The repository contains independent `frontend/` and `backend/` npm projects. The browser uses HTTP REST calls for durable operations and Ably channels for realtime delivery and signaling. Express persists users, rooms, messages and related records in MongoDB. Browsers negotiate calls directly with one another; LiveKit is a separate optional voice transport for the 3D game.

> [!NOTE]
> The active implementation does **not** use Socket.IO. The old Socket.IO architecture and commands in earlier documentation were stale.

The product is designed as a Persian-first RTL experience, but its technical surface is language-neutral: the frontend, API, realtime layer and game module are ordinary modern JavaScript services.

## 2. Key Features

<table>
<tr>
<td width="50%" valign="top">
  <img src="docs/assets/icon-realtime.svg" width="54" alt="Realtime messaging icon">
  <br>
  <strong>Realtime rooms &amp; DMs</strong><br>
  <sub>Public/private rooms, invite links, membership management and deterministic direct-message rooms.</sub>
</td>
<td width="50%" valign="top">
  <img src="docs/assets/icon-presence.svg" width="54" alt="Presence and typing icon">
  <br>
  <strong>Presence, typing &amp; read state</strong><br>
  <sub>Persisted messages on room join, live presence and typing, plus edits, deletions, reactions and unread notification records.</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
  <img src="docs/assets/icon-calls.svg" width="54" alt="Voice, video and screen sharing icon">
  <br>
  <strong>Voice, video &amp; screen share</strong><br>
  <sub>1:1 and group browser WebRTC calls; screen sharing is implemented for 1:1 calls.</sub>
</td>
<td width="50%" valign="top">
  <img src="docs/assets/icon-files.svg" width="54" alt="Direct file sharing icon">
  <br>
  <strong>Direct file sharing</strong><br>
  <sub>Short-lived presigned PUT URLs let the browser upload directly to S3-compatible object storage.</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
  <img src="docs/assets/icon-push.svg" width="54" alt="Notifications icon">
  <br>
  <strong>Notifications that travel</strong><br>
  <sub>Persisted unread notifications in the app plus optional browser Web Push with VAPID.</sub>
</td>
<td width="50%" valign="top">
  <img src="docs/assets/icon-game.svg" width="54" alt="Campfire 3D game icon">
  <br>
  <strong>Cozy Forest Campfire</strong><br>
  <sub>A lazy-loaded Three.js campsite with player sync, quests, fishing, cooking, decoration persistence and optional LiveKit spatial voice.</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
  <img src="docs/assets/icon-pwa.svg" width="54" alt="Installable PWA icon">
  <br>
  <strong>Installable PWA</strong><br>
  <sub>Manifest, Workbox service worker, auto-update registration and an offline page.</sub>
</td>
<td width="50%" valign="top">
  <img src="docs/assets/icon-auth.svg" width="54" alt="JWT authentication icon">
  <br>
  <strong>JWT sessions &amp; accounts</strong><br>
  <sub>Registration, login, profiles, settings, password changes and account operations backed by bcrypt and JWT.</sub>
</td>
</tr>
</table>

<p align="center">
  <sub>Every card above maps to verified frontend or backend implementation. There is no active Socket.IO dependency, client, or server.</sub>
</p>

## 3. Screenshots / Preview

> [!NOTE]
> The showcase below uses three authentic BMS Chat captures: room chat, a group call, and the Cozy Forest Campfire. The wide banner is genuine artwork already shipped by the app.

<p align="center">
  <img src="frontend/public/NeonPurpleBMSCosmicWelcomeBanner.webp" alt="Official BMS Chat welcome artwork from the application's public assets">
</p>

<p align="center">
  <sub>Official welcome artwork from <code>frontend/public</code> — a brand asset, not a product screenshot.</sub>
</p>

<p align="center">
  <img src="docs/assets/preview-placeholder-en.svg" alt="BMS Chat product screenshots: room chat, group call, and campfire">
</p>

<p align="center">
  <sub>Authentic captures: room chat, group call, and the Cozy Forest Campfire inside BMS Chat.</sub>
</p>

## 4. Architecture Overview

<p align="center">
  <a href="docs/assets/bms-architecture.svg"><img src="docs/assets/bms-architecture.svg" alt="BMS Chat verified system architecture map"></a>
</p>

The production backend can serve `frontend/dist` as a single-page application. Separate deployment configurations also exist for Vercel rewrites and a Cloudflare Worker proxy. No Docker or Compose configuration is present.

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

<table>
<tr>
<td width="22%" valign="top"><strong>Interface</strong></td>
<td valign="top">
  <img alt="React 19" src="https://img.shields.io/badge/React_19-20232A?style=flat-square&logo=react&logoColor=61DAFB">
  <img alt="React Router 7" src="https://img.shields.io/badge/React_Router_7-CA4245?style=flat-square&logo=reactrouter&logoColor=white">
  <img alt="Vite 8" src="https://img.shields.io/badge/Vite_8-646CFF?style=flat-square&logo=vite&logoColor=white">
  <img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind_4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white">
  <img alt="Zustand" src="https://img.shields.io/badge/Zustand-2D2D2D?style=flat-square">
</td>
</tr>
<tr>
<td valign="top"><strong>API &amp; data</strong></td>
<td valign="top">
  <img alt="Node.js" src="https://img.shields.io/badge/Node.js_ESM-339933?style=flat-square&logo=nodedotjs&logoColor=white">
  <img alt="Express 4" src="https://img.shields.io/badge/Express_4-000000?style=flat-square&logo=express&logoColor=white">
  <img alt="Mongoose 9" src="https://img.shields.io/badge/Mongoose_9-880000?style=flat-square">
  <img alt="MongoDB" src="https://img.shields.io/badge/MongoDB-47A248?style=flat-square&logo=mongodb&logoColor=white">
  <img alt="JWT" src="https://img.shields.io/badge/JWT-000000?style=flat-square&logo=jsonwebtokens&logoColor=white">
  <img alt="bcrypt" src="https://img.shields.io/badge/bcryptjs-5A4FCF?style=flat-square">
</td>
</tr>
<tr>
<td valign="top"><strong>Realtime &amp; media</strong></td>
<td valign="top">
  <img alt="Ably" src="https://img.shields.io/badge/Ably_Pub/Sub-FF5416?style=flat-square">
  <img alt="WebRTC" src="https://img.shields.io/badge/WebRTC-333333?style=flat-square">
  <img alt="LiveKit" src="https://img.shields.io/badge/LiveKit-1FD5B9?style=flat-square">
  <img alt="Web Push" src="https://img.shields.io/badge/Web_Push-4A148C?style=flat-square">
  <img alt="VAPID" src="https://img.shields.io/badge/VAPID-6D28D9?style=flat-square">
</td>
</tr>
<tr>
<td valign="top"><strong>Storage</strong></td>
<td valign="top">
  <img alt="AWS SDK v3" src="https://img.shields.io/badge/AWS_SDK_v3-FF9900?style=flat-square&logo=amazonaws&logoColor=white">
  <img alt="S3-compatible presigned uploads" src="https://img.shields.io/badge/S3_Presigned_PUT-569A31?style=flat-square&logo=amazons3&logoColor=white">
</td>
</tr>
<tr>
<td valign="top"><strong>3D / game</strong></td>
<td valign="top">
  <img alt="Three.js" src="https://img.shields.io/badge/Three.js-000000?style=flat-square&logo=threedotjs&logoColor=white">
  <img alt="React Three Fiber" src="https://img.shields.io/badge/React_Three_Fiber-000000?style=flat-square&logo=react&logoColor=61DAFB">
  <img alt="Drei" src="https://img.shields.io/badge/Drei-000000?style=flat-square">
  <img alt="React Three Postprocessing" src="https://img.shields.io/badge/Postprocessing-24243E?style=flat-square">
</td>
</tr>
<tr>
<td valign="top"><strong>Build &amp; PWA</strong></td>
<td valign="top">
  <img alt="vite-plugin-pwa" src="https://img.shields.io/badge/vite--plugin--pwa-5A0FC8?style=flat-square&logo=pwa&logoColor=white">
  <img alt="Workbox" src="https://img.shields.io/badge/Workbox-FF6D00?style=flat-square">
  <img alt="ESLint" src="https://img.shields.io/badge/ESLint-4B32C3?style=flat-square&logo=eslint&logoColor=white">
  <img alt="nodemon" src="https://img.shields.io/badge/nodemon-76D04B?style=flat-square&logo=nodemon&logoColor=white">
</td>
</tr>
</table>

`@upstash/blob` is listed as a backend dependency but is not used in the inspected runtime. There is no active Socket.IO dependency/client/server. The frontend also uses `react-hook-form`, `yup`, `sileo`, and `emoji-picker-react` for verified UI behavior.

## 6. Deploy Your Own Production Instance

Want to make BMS Chat your own? You can deploy a completely independent instance using your own hosting, database, storage, realtime, and TURN-credential accounts. This chapter is the production runbook: it explains what each service does, where to obtain its credentials, which environment variables receive them, and how to launch the frontend and backend.

> [!IMPORTANT]
> Use **your own** accounts, credentials, domains, buckets, database, and Ably application. Do not reuse the original developer's deployment, API keys, database, storage bucket, or domains. The provider walkthrough below follows the repository's actual Cloudflare Worker + Suga + Tigris architecture.

### Recommended production infrastructure

| Component | Recommended provider | Purpose |
|---|---|---|
| Frontend hosting | [Cloudflare](https://www.cloudflare.com/) | Serves the built React PWA and runs the Worker API proxy |
| Backend hosting | [Suga](https://dashboard.suga.app/) | Runs the Node.js / Express REST API backend |
| Real-time infrastructure | [Ably](https://ably.com/) | Realtime channels, presence, notifications, and signaling |
| Database | [MongoDB Atlas](https://cloud.mongodb.com/) | Persistent users, rooms, messages, calls, and placements |
| Object storage | [Tigris](https://www.tigrisdata.com/) | Private S3-compatible bucket with presigned uploads/downloads |
| TURN credentials | [Hugging Face](https://huggingface.co/) | Access token used by the backend's FastRTC TURN credential integration |

Other providers may work, but this walkthrough is aligned with the repository's actual deployment configuration. The backend has no Socket.IO dependency; Ably, not Socket.IO, provides realtime delivery.

### Production architecture

```mermaid
flowchart TB
  Browser[Browser]
  CF[Cloudflare Worker<br/>static frontend + API proxy]
  Suga[Suga<br/>Express REST API]
  Mongo[(MongoDB Atlas)]
  Ably[Ably Pub/Sub]
  Tigris[(Tigris Object Storage)]
  HF[Hugging Face account<br/>HF_TOKEN]
  FastRTC[FastRTC credential endpoints]
  TURN[TURN / STUN servers returned as ICE config]
  Peer[Peer browsers]
  LK[LiveKit optional game voice]

  Browser -->|HTTPS app| CF
  CF -->|serves frontend assets| Browser
  CF -->|proxies /api, /auth, /upload| Suga
  Suga -->|Mongoose| Mongo
  Suga <-->|token + publish| Ably
  Browser <-->|channels + presence| Ably
  Suga -.->|signs browser PUT/GET| Tigris
  Browser -->|direct presigned PUT/GET| Tigris
  HF -.->|token configured in Suga| Suga
  Suga -->|Bearer HF_TOKEN| FastRTC
  FastRTC -->|temporary ICE credentials| Suga
  Suga -->|/api/turn-credentials| Browser
  Browser <-->|WebRTC media + data| Peer
  Browser <-->|relay when credentials available| TURN
  Suga -->|optional voice token| LK
  Browser <-->|optional spatial voice| LK
```

The browser talks to the Cloudflare origin. The Worker serves `frontend/dist` and proxies `/api/*`, `/auth/*`, and `/upload/*` to Suga. Media remains peer-to-peer via WebRTC; LiveKit is a separate optional game-voice path.

### 6.1 Cloudflare — Frontend Hosting

**What it does:** Cloudflare hosts the built React application and runs the Worker that proxies API, auth, and upload requests to Suga.

**Why it is needed:** The repository contains `wrangler.jsonc`, `worker/index.js`, and a `frontend/dist` asset directory. This is a **Cloudflare Workers with Static Assets** deployment, not a Cloudflare Pages project. The Worker's `run_worker_first` rule sends `/api/*`, `/auth/*`, and `/upload/*` to the backend proxy.

1. Create a Cloudflare account at [cloudflare.com](https://www.cloudflare.com/).
2. In **Workers & Pages**, create or connect a Worker to your own GitHub fork. Cloudflare's Git integration uses **Workers Builds**.
3. Use these build settings:

| Setting | Value |
|---|---|
| Root directory | repository root (the directory containing `wrangler.jsonc`) |
| Build command | `cd frontend && npm ci && npm run build` |
| Output / assets directory | `frontend/dist`, declared by `assets.directory` in `wrangler.jsonc` |
| Deploy command | `npx wrangler deploy` |
| Production branch | your chosen branch, usually `main` |

4. The Worker name in the Cloudflare dashboard must match `name` in `wrangler.jsonc`. For a personal fork, change `name` to your own Worker name.
5. Configure build-time frontend variables under **Settings > Build > Build variables and secrets**:
   - `VITE_API_URL` — the final public Cloudflare origin, for example `https://chat.example.com` or your generated `https://<worker-name>.<account>.workers.dev` (no trailing slash). This routes browser API calls through the same-origin Worker proxy.
   - `VITE_VAPID_PUBLIC_KEY` — optional; only if enabling Web Push.
6. Configure the Worker runtime variable `BACKEND_ORIGIN` to the public Suga backend URL. Set it in `wrangler.jsonc` under `vars`, or in the Worker's **Settings > Variables and Secrets**. This is a Worker runtime value, not a Vite variable.

> [!IMPORTANT]
> In the recommended Worker deployment, `VITE_API_URL` is the **Cloudflare origin**, not the Suga URL. The browser talks to Cloudflare, and the Worker uses `BACKEND_ORIGIN` to reach Suga. Set `VITE_API_URL` to Suga only if you deliberately bypass the Worker proxy and configure direct cross-origin access.

7. Deploy the Worker. If the `workers.dev` origin is not known before the first deploy, deploy once, copy the final origin, set `VITE_API_URL` to it, and redeploy.
8. Add a custom domain in the Worker's **Domains & Routes** settings if desired. Cloudflare provisions HTTPS for its Worker/custom-domain endpoints.
9. Use a Node version compatible with Vite 8 in the Workers build environment: **20.19+ or 22.12+**. Node 22 is recommended for consistency with the backend runtime. If your Cloudflare build image exposes a Node-version setting, select accordingly.

> [!NOTE]
> Do not enable the old `frontend/vercel.json` rewrites for Cloudflare. That file is a separate Vercel deployment option. Cloudflare uses `worker/index.js` and `wrangler.jsonc` instead.

### 6.2 Suga — Backend Hosting

**What it does:** Suga runs the Express backend, connects to MongoDB, issues Ably tokens, signs Tigris uploads/downloads, coordinates calls, optionally issues LiveKit tokens, and serves the REST API.

**Why it is needed:** The Cloudflare Worker only serves the frontend and proxies API paths. All durable app logic runs in `backend/`.

1. Create an account at [dashboard.suga.app](https://dashboard.suga.app/).
2. Create a Node.js backend application/service and connect your own GitHub fork, or use Suga's supported deployment method. The Suga dashboard UI could not be inspected from this environment; its labels may differ, so map the verified values below to the matching fields.
3. Use these repository-verified settings:

| Setting | Value |
|---|---|
| Root / working directory | `backend` |
| Install command | `npm ci` |
| Build command | leave empty — the backend has no build script |
| Start command | `npm start` (runs `node src/server.js`) |
| Node version | Node 22 required/recommended; `@ably/pubsub-server` declares `node >=22` |
| Listening address | `0.0.0.0` (already set in `backend/src/server.js`) |

> [!IMPORTANT]
> Verify that the Suga runtime you select supports Node 22. If the available runtime selection differs, use a compatible Node 22 runtime or deployment path; an older Node major may fail because of the Ably SDK engine requirement.

4. Let Suga inject its port into `PORT` if it does. The backend falls back to `3000` when `PORT` is absent. Do not start the backend from the repository root; the root `npm start` script is not valid.
5. Add the backend environment variables in Suga's environment/secrets settings. At minimum: `MONGODB_URI`, `JWT_SECRET`, `ABLY_API_KEY`, and the five `TIGRIS_*` values if uploads are enabled.
6. Set `CORS_ORIGIN` to the exact Cloudflare frontend origin(s), for example `https://chat.example.com`. Use a comma-separated list if you expose both a custom domain and a `workers.dev` origin. `CORS_ORIGINS` and `FRONTEND_URL` are fallback variables. Do not rely on the built-in default origins; they belong to the original deployment.
7. Deploy and obtain the public Suga backend URL. Use that exact HTTPS origin as the Cloudflare Worker's `BACKEND_ORIGIN`.
8. Verify startup logs show a successful MongoDB connection and the server listening on the platform port. The backend does not expose a general-purpose health endpoint; `/api/livekit/health` only reports LiveKit configuration.

### 6.3 Ably — Real-time Infrastructure

**What it does:** Ably delivers realtime room/DM events, presence, typing state, notifications, call signaling, and game synchronization. The frontend never receives the Ably API key.

**Why it is needed:** The active implementation uses Ably instead of Socket.IO. Without Ably, realtime chat/calls/game synchronization will not work.

1. Create an account at [ably.com](https://ably.com/).
2. Create a new Ably application in your own account.
3. Create or copy an API key from the application's keys page.
4. Configure the backend environment variable `ABLY_API_KEY` in Suga. Keep it server-side only.
5. The frontend authenticates by calling `POST /api/ably/auth`. That route requires the app JWT and returns a short-lived Ably token request with `clientId` set to the user ID and capabilities limited to the user's own rooms, DMs, notifications, calls and game channels. The browser SDK uses this to connect; no Ably API key is placed in client code.
6. Confirm the browser is using your Ably application by checking the Ably dashboard's connection/message activity while testing.

> [!WARNING]
> `ABLY_API_KEY` is private and must never appear in a `VITE_` variable or frontend build. The backend issues scoped Ably tokens for the authenticated user's channels; it does not grant wildcard channel access.

### 6.4 MongoDB Atlas — Database

**What it does:** MongoDB stores users, rooms, messages, notifications, push subscriptions, group calls, and campsite placements.

**Why it is needed:** The backend connects to MongoDB before it begins listening. A failed connection exits the process.

1. Create an account at [cloud.mongodb.com](https://cloud.mongodb.com/).
2. Create your own cluster and database. Use a database name such as `bms-chat`.
3. Create a database user with a strong password.
4. Configure network access so Suga can reach Atlas. If Suga provides fixed egress IPs, allow only those. The exact Suga static-egress feature requires manual verification in the Suga dashboard; avoid permanently leaving the database open to every address unless that is an accepted tradeoff.
5. Copy the Node.js connection string from Atlas, substitute your database user/password, and include the database name, for example:
   ```text
   mongodb+srv://<user>:<password>@<cluster>/bms-chat?retryWrites=true&w=majority
   ```
6. Set `MONGODB_URI` in Suga to your own connection string. Do not use the original BMS Chat database.
7. Restart/redeploy the backend and confirm the connection succeeds. Mongoose creates/uses the required collections; startup also runs a best-effort legacy room-membership migration.

### 6.5 Tigris — Object Storage

**What it does:** Tigris provides private S3-compatible object storage for chat file uploads, voice messages, video posters and processed avatars. The backend signs short-lived PUT/GET URLs while keeping the bucket private and credentials server-side.

**Why it is needed:** The upload flow depends on a working private bucket and credentials with ReadWrite access to it. Without it, text chat still works but file uploads fail.

1. Create an account at [Tigris](https://console.storage.dev), then create a private bucket (for example `bms-chat-storage`).
2. Create an access key in the Tigris console and grant it **ReadWrite** access to that bucket. Keep the access key and secret server-side only.
3. Configure these backend variables in Suga:
   ```text
   TIGRIS_ENDPOINT=https://t3.storage.dev
   TIGRIS_REGION=auto
   TIGRIS_BUCKET=<your-bucket>
   TIGRIS_ACCESS_KEY_ID=<tid_...>
   TIGRIS_SECRET_ACCESS_KEY=<tsec_...>
   ```
   The backend maps these names explicitly to its AWS SDK v3 S3 client. It uses Tigris virtual-hosted-style addressing (`forcePathStyle: false`) as documented at [Tigris S3 compatibility](https://www.tigrisdata.com/docs/sdks/s3/).
4. Configure bucket CORS so the browser can perform presigned `PUT`/`GET`/`HEAD` requests from your Cloudflare frontend origin (including `Content-Type`, `Content-Length` and `Range` headers). Keep the bucket private.
5. New file URLs are stored as `${TIGRIS_ENDPOINT}/${TIGRIS_BUCKET}/${key}` identifiers. They are not fetched directly: the frontend exchanges them through `POST /upload/download-url` for short-lived presigned GET URLs after authorization.
6. Verify storage connectivity with `cd backend && npm run storage:verify`, then upload a small file in the deployed app and confirm the presigned upload, completion, message display and download all work.

> [!NOTE]
> Upload presigning requires the application JWT and membership in the target room. The backend also enforces an allowed MIME list, per-type size limits, per-user hourly/daily quotas, random storage keys and signed `Content-Type`/`Content-Length` headers. Bucket CORS is required for browser direct uploads/downloads.
>
> **Migrating from DBByte:** existing objects must be copied from DBByte to Tigris with the same keys before deploying this backend. The backend recognizes legacy `https://s3.dbbyte.com/<bucket>/<key>` URLs and resolves them to the active Tigris bucket, so MongoDB records do not need URL rewrites. See [docs/STORAGE_MIGRATION_TIGRIS.md](docs/STORAGE_MIGRATION_TIGRIS.md) for the migration script, verification steps, deployment order and rollback plan. Do not delete DBByte objects or credentials until the migration is verified.

### 6.6 Hugging Face — TURN Credential Integration

**What it does:** The backend can authenticate to source-defined FastRTC credential endpoints using `HF_TOKEN`. Those endpoints return temporary ICE server credentials that improve WebRTC connectivity across restrictive NAT/firewall setups.

**Why it is needed:** TURN credentials are optional but improve call reliability. They are separate from STUN: STUN helps peers discover their public addresses, while a TURN relay can forward media when direct connectivity fails.

1. Create an account at [huggingface.co](https://huggingface.co/).
2. Generate an access token at [huggingface.co/settings/tokens](https://huggingface.co/settings/tokens). A read token is sufficient unless the endpoint requires a different scope.
3. Set `HF_TOKEN` in Suga. It is used server-side only and is never returned to the browser.
4. The backend code currently calls the FastRTC endpoints `turn.fastrtc.org` and `fastrtc-turn-service.hf.space` with `Authorization: Bearer <HF_TOKEN>`. Hugging Face is the account/token layer for this credential integration; it does not necessarily host the TURN media relay itself. The returned `iceServers` determine the actual relay configuration.
5. If `HF_TOKEN` is absent or the upstream request fails, `/api/turn-credentials` returns Google STUN only:
   ```text
   stun:stun.l.google.com:19302
   ```
   Calls still work on many networks but may fail on restrictive NATs.
6. Verify `/api/turn-credentials` returns TURN entries when your token is valid. At audit time, one upstream host presented an expired TLS certificate; upstream availability and certificate validity are outside this repository. The code's STUN fallback remains the safe behavior.

### 6.7 Production deployment order

1. **MongoDB Atlas:** create the cluster, database user, network rule, and `MONGODB_URI`.
2. **Ably:** create the application and obtain `ABLY_API_KEY`.
3. **Tigris:** create a private bucket, grant the access key ReadWrite for that bucket, configure CORS, and run the DBByte migration if you are migrating existing data (see [docs/STORAGE_MIGRATION_TIGRIS.md](docs/STORAGE_MIGRATION_TIGRIS.md)).
4. **Hugging Face:** optionally create `HF_TOKEN` for TURN credentials.
5. **Suga backend:** deploy `backend/`, set the backend environment variables, and deploy.
6. **Suga public URL:** copy the HTTPS backend origin.
7. **Cloudflare runtime:** set `BACKEND_ORIGIN` in `wrangler.jsonc` or the Worker's Variables and Secrets to the Suga URL.
8. **Cloudflare build:** set `VITE_API_URL` to the final Cloudflare frontend origin (the same-origin Worker proxy) and build/deploy the Worker.
9. **CORS:** set Suga's `CORS_ORIGIN` to the same Cloudflare origin.
10. **HTTPS, domains, cookies:** attach a custom domain, use HTTPS, and verify secure cookie behavior.
11. **Verification:** register/login, send a message, upload a file, test realtime updates, test a call, and optionally test push/LiveKit/game.

If the final Cloudflare origin is not known before the first deployment, deploy once, copy the resulting `workers.dev` URL or attach the custom domain, update `VITE_API_URL`, and redeploy. If you change the frontend origin later, update both `VITE_API_URL` and `CORS_ORIGIN`.

### 6.8 Production environment checklist

**Suga backend**

| Variable | Required? | Where it goes / notes |
|---|---|---|
| `MONGODB_URI` | Required | Your MongoDB Atlas connection string |
| `JWT_SECRET` | Required | Private, unique signing secret |
| `COOKIE_SAMESITE` | Optional | `none` (default for cross-origin), `lax`, or `strict` |
| `ABLY_API_KEY` | Required | Your Ably app key; server-side only |
| `PORT` | Optional | Use the port injected by Suga; defaults to `3000` |
| `CORS_ORIGIN` | Required in practice | Exact Cloudflare frontend origin(s), comma-separated if needed |
| `CORS_ORIGINS` / `FRONTEND_URL` | Optional | Fallback origin settings only |
| `TIGRIS_ENDPOINT` | Required for uploads | `https://t3.storage.dev` |
| `TIGRIS_REGION` | Required for uploads | `auto` |
| `TIGRIS_BUCKET` | Required for uploads | Private Tigris bucket name |
| `TIGRIS_ACCESS_KEY_ID` | Required for uploads | Tigris access key ID (`tid_...`); backend only |
| `TIGRIS_SECRET_ACCESS_KEY` | Required for uploads | Tigris secret access key (`tsec_...`); backend only |
| `DBBYTE_ENDPOINT`, `DBBYTE_ACCESS_KEY_ID`, `DBBYTE_API_KEY`, `DBBYTE_BUCKET_NAME` | Migration/rollback only | Legacy DBByte source for `npm run migrate:dbbyte`; do not remove until migration is verified |
| `VAPID_PUBLIC_KEY` | Optional | Enables Web Push with private key |
| `VAPID_PRIVATE_KEY` | Optional | Private VAPID key; never expose |
| `VAPID_SUBJECT` | Optional | `mailto:` or HTTPS contact URI |
| `LIVEKIT_API_KEY` | Optional | LiveKit game voice |
| `LIVEKIT_API_SECRET` | Optional | LiveKit secret |
| `LIVEKIT_URL` | Optional | LiveKit WebSocket URL |
| `HF_TOKEN` | Optional | FastRTC TURN credential access |

**Cloudflare frontend**

| Variable | Scope | Required? | Notes |
|---|---|---|---|
| `VITE_API_URL` | Build-time | Required in production | Final Cloudflare frontend origin, routed through the Worker proxy |
| `VITE_VAPID_PUBLIC_KEY` | Build-time | Optional | Public VAPID key only |
| `BACKEND_ORIGIN` | Worker runtime | Required | Public Suga backend origin used by `worker/index.js` |

**Security rules**

- Never put private credentials in `VITE_*` variables; Vite compiles them into browser JavaScript.
- Never commit populated `.env` files. Use `.env.example` only as a template.
- Store production secrets in Suga/Cloudflare environment settings.
- Generate your own JWT secret, Ably key, MongoDB credentials, Tigris keys, VAPID keys, and Hugging Face token.
- Keep the original developer's deployment, database, bucket, and domains out of your instance.

### 6.9 Verify the production instance

- Open the Cloudflare URL over HTTPS and check that the frontend loads.
- Register a new user and log in; verify cookies/session restore through `/auth/me`.
- Send a room message and a DM; verify realtime updates arrive.
- Upload a file; verify the presigned Tigris `PUT` succeeds and the returned `publicUrl` renders/downloads after signing.
- Test a 1:1 WebRTC call and, if desired, a group call; check TURN/STUN connectivity.
- Optionally verify Web Push, the 3D campsite, and LiveKit voice.
- If a request returns CORS or cookie errors, compare `CORS_ORIGIN` with the exact Cloudflare origin and confirm HTTPS is active.
- There is no general `/health` endpoint. Check Suga logs for `MongoDB connected` and `Server listening on port ...`; `/api/livekit/health` only reports LiveKit configuration.

## 7. Running Locally

**Production deployment** means a publicly accessible instance using Cloudflare, Suga, Atlas, Tigris, and Ably. **Local development** means running the two npm projects on your own computer for testing. You do not need a production domain to develop locally, but you do need MongoDB and an Ably account for realtime behavior.

### 7.1 Prerequisites

- Node.js **22** is recommended. Vite 8 requires 20.19+/22.12+, and `@ably/pubsub-server` declares Node `>=22`.
- npm and Git.
- MongoDB, local or Atlas.
- An Ably API key for realtime features.
- Optional: Tigris credentials for uploads, VAPID keys for Push, LiveKit for game voice, and `HF_TOKEN` for TURN.

### 7.2 Clone and install

```bash
git clone <repository-url>
cd <repository-directory>
```

Backend:

```bash
cd backend
npm ci
```

Frontend, in a second terminal:

```bash
cd <repository-directory>/frontend
npm ci
```

### 7.3 Create local environment files

Create `backend/.env` from the tracked `backend/.env.example`, then fill the required values. The populated `.env` file remains ignored by Git and must not be committed.

Minimum local backend configuration:

```text
MONGODB_URI=mongodb://127.0.0.1:27017/bms-chat
JWT_SECRET=<your-own-local-secret>
ABLY_API_KEY=<your-own-ably-key>
```

Add the `TIGRIS_*` values if you want to test file uploads. Optional integrations use `VAPID_*`, `LIVEKIT_*`, and `HF_TOKEN`.

Create `frontend/.env` only if you need to override defaults:

```text
VITE_API_URL=http://localhost:3000
VITE_VAPID_PUBLIC_KEY=
```

`VITE_` values are public and compiled into the browser bundle. Never place private keys there.

### 7.4 Configure MongoDB

Use local `mongodb://127.0.0.1:27017/bms-chat` if MongoDB is running on your machine, or use your own Atlas URI. The backend exits if it cannot connect, so verify `MONGODB_URI` before starting it.

### 7.5 Start backend and frontend

Backend terminal:

```bash
cd backend
npm run dev
```

This runs `nodemon -q src/server.js` and connects to MongoDB before listening on `0.0.0.0:3000` by default. For a non-watch start, use `npm start`.

Frontend terminal:

```bash
cd frontend
npm run dev
```

Vite listens on `http://localhost:5001` and proxies `/api`, `/auth`, and `/upload` to `VITE_API_URL` (default `http://localhost:3000`). Many frontend API helpers also use the absolute `VITE_API_URL`, so keep it on the backend URL when developing without the Cloudflare proxy.

### 7.6 Run both together

From `frontend/`, the package provides:

```bash
npm start
```

This uses `concurrently` to start the backend and Vite. Two terminals are still recommended when debugging. The root package's `npm start` references undefined root scripts and is not a supported command.

### 7.7 Test locally

- Open `http://localhost:5001`.
- Register/login, create or join a room, send a message, and open a DM.
- Confirm Ably realtime events arrive.
- Upload a file if `TIGRIS_*` is configured.
- Test a 1:1 call; browser media permissions and a secure context are required.
- Run `npm run lint` and `npm run build` from `frontend/`. There is no automated test suite.
- Cookies are always `Secure`; `SameSite` is configurable via `COOKIE_SAMESITE` (default `none` for cross-origin; use `lax` for same-site). Local HTTP browser cookie behavior can vary, and the client also supports a Bearer token.

## 8. Project Structure

```text
.
├── README.md
├── READMEFA.md
├── LICENSE
├── docs/
│   └── assets/                 # custom SVG documentation artwork
├── frontend/
│   ├── .env.example            # tracked environment template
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
│   ├── .env.example            # tracked environment template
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

> [!IMPORTANT]
> The tracked `.env.example` files are safe templates. Populated `.env` files remain ignored by Git; never commit real credentials. The documentation artwork is source material for GitHub only and is not loaded by the application.

## 9. System Requirements

- Node.js **22 recommended**. Vite 8 requires **20.19+ or 22.12+**, and the backend's `@ably/pubsub-server` dependency declares **Node >=22**.
- A running MongoDB instance, local or hosted.
- Network access to Ably for realtime features.
- Modern WebRTC-capable browser. HTTPS is required for deployed secure cookies, camera/microphone access and push APIs.

## 10. Prerequisites

For core local chat, configure MongoDB, a private `JWT_SECRET`, and an Ably API key. Object storage is required for file uploads. LiveKit, VAPID and Hugging Face TURN credentials are optional feature integrations. See [Environment Variables Configuration](#12-environment-variables-configuration).

### Verified external account/documentation links

- MongoDB Atlas: [Atlas signup](https://www.mongodb.com/cloud/atlas/register), [connection string documentation](https://www.mongodb.com/docs/manual/reference/connection-string/).
- Ably: [create an account or app](https://ably.com/), [official token-authentication documentation](https://ably.com/docs/auth/token).
- Tigris: [console](https://console.storage.dev), [documentation](https://www.tigrisdata.com/docs/), [S3 compatibility](https://www.tigrisdata.com/docs/sdks/s3/). Verify the endpoint, region, bucket, and bucket CORS in your own console.
- LiveKit: [LiveKit Cloud dashboard](https://cloud.livekit.io/), [token and grants documentation](https://docs.livekit.io/frontends/reference/tokens-grants/).
- Hugging Face: [access-token settings](https://huggingface.co/settings/tokens).
- FastRTC TURN credential endpoints are source-defined in `backend/src/routes/turnCredentials.js` and are called server-side with `HF_TOKEN`; they are not public registration links.
- Web Push: [web-push documentation and VAPID key generation](https://github.com/web-push-libs/web-push#command-line).
- Vite environment behavior: [environment variables and modes](https://vite.dev/guide/env-and-mode).
- Deployment references: [Vercel signup](https://vercel.com/signup) and [documentation](https://vercel.com/docs), [Cloudflare Workers dashboard](https://dash.cloudflare.com/?to=/:account/workers-and-pages/templates) and [documentation](https://developers.cloudflare.com/workers/).

## 11. Installation Guide

For the complete local workflow, see [Chapter 7](#7-running-locally). This section is a compact installation reference. Run each project from its own directory. On Windows PowerShell, macOS or Linux, use the same `cd` and npm commands (open separate terminals for the backend and frontend):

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

## 12. Environment Variables Configuration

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
| `COOKIE_SAMESITE` | Optional (default `none`) | Cookie SameSite policy: `none` (cross-origin), `lax`, or `strict` (same-site). |
| `PORT` | Optional (default `3000`) | Express listen port. |
| `CORS_ORIGIN` | Optional | Comma-separated extra allowed browser origins; takes precedence over `CORS_ORIGINS` and `FRONTEND_URL`. |
| `CORS_ORIGINS` | Optional | Fallback comma-separated extra origins. |
| `FRONTEND_URL` | Optional | Last fallback origin setting. Built-in origins remain allowed. |
| `ABLY_API_KEY` | Required for realtime app operation | Server-side Ably API key for token issuance, publishing and presence. Create an app/key at [Ably](https://ably.com/). Never expose it to the browser. |
| `TIGRIS_ENDPOINT` | Required for file uploads | Tigris S3 endpoint (`https://t3.storage.dev`). The backend uses it as the S3 client endpoint. |
| `TIGRIS_REGION` | Required for file uploads | Tigris signing region; keep `auto`. |
| `TIGRIS_BUCKET` | Required for file uploads | Private Tigris bucket name. |
| `TIGRIS_ACCESS_KEY_ID` | Required for file uploads | Tigris access key ID (`tid_...`). Backend only. |
| `TIGRIS_SECRET_ACCESS_KEY` | Required for file uploads | Tigris secret access key (`tsec_...`). Backend only. |
| `DBBYTE_ENDPOINT`, `DBBYTE_ACCESS_KEY_ID`, `DBBYTE_API_KEY`, `DBBYTE_BUCKET_NAME` | Migration/rollback only | Legacy DBByte source used by the one-off migration script; do not remove until migration is verified. Backend/script only. |
| `S3_ENDPOINT`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `S3_BUCKET_NAME`, `S3_REGION` | Optional legacy | Older S3-compatible provider kept only to sign/delete file URLs created before DBByte. |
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
| `VITE_API_URL` | Optional locally (defaults to `http://localhost:3000`); required for production | API base URL used by frontend clients. Use the backend URL when calling Suga directly, or the public Cloudflare origin when using the repository's Worker proxy. Set before building the frontend. |
| `VITE_VAPID_PUBLIC_KEY` | Optional; required for browser push subscription | Public half of the same backend VAPID key pair. This is public by design; never put the private half in Vite env. |

The local `VITE_SOCKET_URL` setting is not consumed by current frontend code and is intentionally not included. Vite exposes prefixed environment values to client code; see [Vite env documentation](https://vite.dev/guide/env-and-mode).

### Creating the external-service credentials

1. **MongoDB:** create an Atlas account/deployment at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register), configure a database user and network access for your backend, then copy the connection string from the deployment's connect flow into `MONGODB_URI`. For fully local development, run MongoDB locally instead. Atlas free-tier availability/limits vary; review current [pricing](https://www.mongodb.com/pricing).
2. **Ably:** create an account/application at [Ably](https://ably.com/), create/copy an API key from its dashboard, and set `ABLY_API_KEY`. The application requests short-lived credentials through its API. Do not send the API key to Vite/browser code. No free-tier quota is claimed here; check the provider's current plan details.
3. **Tigris:** open the [Tigris console](https://console.storage.dev), create a private bucket and an access key with **ReadWrite** access to that bucket, then map endpoint, region, bucket and credentials to the five `TIGRIS_*` variables. Configure bucket CORS to allow browser presigned `PUT`/`GET`/`HEAD` requests from your frontend origin. New uploads are private; the backend issues short-lived presigned URLs after authorization. To migrate existing DBByte objects, follow [docs/STORAGE_MIGRATION_TIGRIS.md](docs/STORAGE_MIGRATION_TIGRIS.md) before switching the backend.
4. **LiveKit (optional game voice):** create a project at [LiveKit Cloud](https://cloud.livekit.io/), copy its API key and secret to `LIVEKIT_API_KEY` and `LIVEKIT_API_SECRET`, and set its WebSocket URL as `LIVEKIT_URL`. Missing keys disable token issuance; the game can otherwise run without LiveKit voice. Review current [pricing](https://livekit.com/pricing); no quota assumptions are made here.
5. **Web Push (optional):** generate a VAPID pair locally with `npx web-push generate-vapid-keys --json`; put the public/private values in backend variables and copy only the public key into `VITE_VAPID_PUBLIC_KEY`. Use `VAPID_SUBJECT` for a real `mailto:`/HTTPS contact. This flow does not require a separate BMS-owned provider account. Web Push requires browser permission, a working service worker and a secure deployed origin (localhost is treated as a secure development context by browsers).
6. **TURN credentials (optional enhancement):** `HF_TOKEN` is a Hugging Face access token configured at [Hugging Face token settings](https://huggingface.co/settings/tokens). The backend requests temporary credentials from the FastRTC endpoints embedded in its source. Without it, Google STUN-only configuration is returned. The external endpoint's availability/quotas are not guaranteed by this repository.

No email delivery provider or email configuration is implemented. For the production walkthrough, use your own [Tigris](https://www.tigrisdata.com/) bucket and credentials as described in [Chapter 6](#6-deploy-your-own-production-instance).

## 13. Frontend Setup

```bash
cd frontend
npm ci
npm run dev
```

Vite listens on `http://localhost:5001` and proxies `/auth`, `/upload` and `/api` to `VITE_API_URL` (default `http://localhost:3000`). Many API helpers also use the absolute `VITE_API_URL`, so set it correctly when frontend and backend are hosted separately. For the recommended Cloudflare + Suga production path, follow [Chapter 6](#6-deploy-your-own-production-instance) and set `VITE_API_URL` to the Cloudflare origin so requests use the Worker proxy. `npm run lint` runs ESLint; there is no frontend test script.

## 14. Backend Setup

```bash
cd backend
npm ci
npm run dev
```

The backend connects to MongoDB before it starts listening, attempts a best-effort legacy room-member migration, and listens on `0.0.0.0:<PORT>` (default `3000`). `npm start` runs the same server without nodemon. The backend test script is a placeholder and exits with an error.

## 15. Database Setup

MongoDB is mandatory. Use an available local MongoDB service or Atlas and configure `MONGODB_URI`. Mongoose models create/use collections for `User`, `Room`, `Message`, `Notification`, `PushSubscription`, `GroupCall`, `CampPlacement` and `Upload`. Startup runs a legacy room membership migration.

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

## 16. Production Build

```bash
cd frontend
npm ci
npm run build
```

This writes `frontend/dist`. The recommended separate-host deployment is in [Chapter 6](#6-deploy-your-own-production-instance). As an alternative, to use Express as the combined web/API server, build the frontend before starting the backend:

```bash
cd backend
npm ci
npm start
```

Vite's preview server uses port `5000` (`npm run preview`); it is a preview tool, not a production server. Run `npm run lint` from `frontend/`. No automated test suite is configured.

## 17. Production Operations & Hosting Notes

This chapter preserves operational notes that complement the end-to-end runbook in [Chapter 6](#6-deploy-your-own-production-instance). Use Chapter 6 for first-time personal deployment; use these notes for build/hosting edge cases.

- Provide a Node.js 22 runtime compatible with Vite 8 and backend dependencies, MongoDB connectivity, and a persistent configuration/secrets store.
- Build the frontend with deployment-specific `VITE_API_URL` and `VITE_VAPID_PUBLIC_KEY` values. Vite values are build-time public values.
- Deploy the Express backend with `MONGODB_URI`, `JWT_SECRET`, `ABLY_API_KEY` and any enabled feature credentials. Configure `CORS_ORIGIN` for actual browser origins and serve over HTTPS.
- If Express serves the SPA, deploy `frontend/dist` at the expected relative location so the backend's SPA serving path resolves.
- `frontend/vercel.json` rewrites API paths to a hard-coded backend origin. `wrangler.jsonc` serves the built assets and sets `BACKEND_ORIGIN` for the Cloudflare Worker proxy. Review these existing targets before deploying a fork; they are not controlled by `.env.example`.
- Configure the storage bucket's access policy, CORS and public URL behavior. Keep credentials in server-side secret storage.
- In multi-instance deployments, note that some call state, game character claims, caches and rate-limit state are process-local. Ably/MongoDB do not make those in-memory maps shared between instances.

The verified demo is served at [bms-chat.borhan13.workers.dev](https://bms-chat.borhan13.workers.dev). No Dockerfile, Compose file or CI pipeline was found. The built-in root `npm start` is not valid because it calls undefined root scripts.

## 18. API Documentation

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
| `/upload` | `POST /presign`, `/complete` |

Message history is returned from room join and DM-open operations; no dedicated message-history GET endpoint exists in this backend. Upload presigning requires authentication, room membership and file validation; call `/upload/complete` after a successful direct PUT. Check backend source for payload fields and response details before writing an API client.

## 19. Real-time Communication Architecture

<p align="center">
  <img src="docs/assets/icon-dm.svg" width="58" alt="Private conversation icon">
</p>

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

## 20. Authentication & Security

<p align="center">
  <img src="docs/assets/icon-auth.svg" width="58" alt="JWT authentication icon">
</p>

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

Registration and login hash passwords with bcrypt. JWT payloads contain user ID, username and a unique `jti`, and expire after seven days. Auth cookies are `httpOnly`, `Secure`, `SameSite` configurable via `COOKIE_SAMESITE` (default `none` for cross-origin), path `/`, and seven days; API clients may also send the returned token as a Bearer credential. Frontend restores the session through `GET /auth/me`.

> [!NOTE]
> Authentication is centralized in `backend/src/middleware/auth.js`. Protected routes verify the JWT, the user's existence, session revocation (`tokensValidAfter`) and, where relevant, room membership/role, message access or group-call participation. Ably tokens are scoped to the authenticated user's channels. Upload presigning requires authentication and validates room membership, MIME type, size and per-user quotas. LiveKit voice tokens likewise require membership in the target room.

Use HTTPS, least-privilege storage credentials, a unique JWT secret, and rotate any credential that may have been exposed. Express applies global/API and route-specific rate limits. Limit counters are in process memory; they are not shared between replicas. CORS permits built-in origins plus configured values. Do not treat CORS as authentication or authorization.

## 21. WebRTC Architecture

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

## 22. Game Module Architecture

<p align="center">
  <a href="docs/assets/bms-campfire-en.svg"><img src="docs/assets/bms-campfire-en.svg" alt="Cozy Forest Campfire 3D campsite illustration"></a>
</p>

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

The game asset manifest and optimization scripts are under `frontend/src/game/` and `frontend/scripts/`. The 3D illustration above is documentation artwork, not a game capture.

## 23. PWA Support

`vite-plugin-pwa` generates a manifest and Workbox service worker with automatic update registration. The manifest sets Persian language and RTL direction, standalone display, icons and app colors. The config imports `public/push-sw.js` into the generated service worker for push handling, excludes large game/Draco assets from precaching and limits precache assets to 10 MiB each. PWA development options are enabled in the current Vite config. Push notifications additionally require VAPID configuration, browser permission and a supported secure context.

## 24. External Services & Integrations

| Service | Role | Required? | Credential/source |
|---|---|---|---|
| MongoDB (local or Atlas) | Persistent app data | Yes | `MONGODB_URI`; Atlas connection string or local URI |
| Ably | Realtime pub/sub and presence | Required for realtime features | `ABLY_API_KEY` server-side |
| Tigris | File uploads | Only for uploads | Five `TIGRIS_*` settings; [Tigris console](https://console.storage.dev) |
| LiveKit | Optional game spatial voice | No for chat/game core | Three `LIVEKIT_*` settings |
| Hugging Face + configured FastRTC endpoints | Optional temporary TURN credential retrieval | No; STUN fallback exists | `HF_TOKEN` |
| Web Push/VAPID | Browser push delivery | Optional | VAPID key pair generated locally; public key also in Vite |
| Cloudflare Workers | Recommended frontend hosting + API proxy | Recommended production path | [Cloudflare](https://www.cloudflare.com/); `wrangler.jsonc` |
| Suga | Recommended backend hosting | Recommended production path | [Suga dashboard](https://dashboard.suga.app/); backend environment variables |
| Vercel | Optional frontend rewrites config present | No | Existing `frontend/vercel.json`; its backend target is hard-coded |

Hosting links: [Suga dashboard](https://dashboard.suga.app/), [Cloudflare Workers dashboard](https://dash.cloudflare.com/?to=/:account/workers-and-pages/templates), [Tigris console](https://console.storage.dev), [Vercel signup](https://vercel.com/signup). No email integration is implemented. `@upstash/blob` is an unused declared dependency, not an active external integration. The project has no application-specific Redis integration. Service-plan limits/pricing can change; follow provider links above rather than relying on unverified quota claims.

## 25. Troubleshooting

- **Backend exits before listening:** verify `MONGODB_URI`, database reachability and Atlas network access; startup requires a successful connection.
- **Realtime/chat appears disconnected:** verify `ABLY_API_KEY` on backend and that frontend can reach `VITE_API_URL` and `/api/ably/auth`.
- **Login cookie is not retained locally:** cookies are always `Secure` and `SameSite` defaults to `none` for cross-origin; use `lax` for same-site deployments. Check browser policy and use Bearer-token fallback behavior. Production must use HTTPS and correct credentialed CORS origins.
- **Frontend API requests hit the wrong host:** `VITE_API_URL` is used at build time by direct API helpers. Set it before `npm run build`; Vercel/Worker rewrites do not override absolute requests to another host.
- **Uploads fail:** confirm all five `TIGRIS_*` settings, the access key's ReadWrite role on the bucket, bucket CORS for browser `PUT`/`GET`/`HEAD`, endpoint/region, and that legacy DBByte objects were migrated if old messages show 404. Run `cd backend && npm run storage:verify` for a diagnostic smoke test.
- **Calls fail on restrictive networks:** check microphone/camera permission, HTTPS, TURN service access and NAT/firewall. The STUN-only fallback is not sufficient for every network.
- **Game voice is unavailable:** check all three `LIVEKIT_*` settings and `/api/livekit/health`; core game functionality does not require LiveKit voice.
- **Push is unavailable:** check matching VAPID public/private keys, frontend public key, HTTPS, permission and service worker registration.
- **Vite/Node engine errors:** use Node.js 20.19+ or 22.12+ as required by Vite 8.
- **Root `npm start` fails:** run scripts from `frontend/` and `backend/`; root start references undefined scripts.

## 26. Contributing

1. Fork the repository and create a focused branch.
2. Install frontend/backend dependencies in their respective directories.
3. Keep secrets out of commits and do not modify unrelated local `.env` files.
4. Run `npm run lint` from `frontend/` and `npm run build` before submitting frontend changes. The backend currently has no automated test suite.
5. Describe behavior changes, configuration changes and validation performed in the pull request.

For documentation artwork, edit the SVGs under `docs/assets/`. The shared palette is recorded in `docs/assets/design-tokens.css`; it is a design source reference and is not loaded by GitHub. Do not add `<style>` or JavaScript to README files because GitHub strips or ignores them.

## 27. License

BMS Chat is released under the **MIT License**. See [LICENSE](./LICENSE) for the full text.

Copyright (c) 2026 Green. Rose.

<p align="center">
  <img src="docs/assets/bms-divider.svg" alt="">
</p>

<p align="center">
  <img src="docs/assets/bms-logo-mark.svg" width="54" alt="BMS Chat documentation mark">
</p>

<p align="center">
  <strong>BMS Chat</strong> · Persian-first realtime worlds<br>
  <sub>React 19 · Express 4 · MongoDB · Ably · WebRTC · LiveKit (optional) · PWA</sub>
</p>

<p align="center">
  <a href="#1-project-overview">Back to top</a> ·
  <a href="./READMEFA.md">Persian README</a> ·
  <a href="https://bms-chat.borhan13.workers.dev">Live demo</a>
</p>

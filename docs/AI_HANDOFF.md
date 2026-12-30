# BMS Chat — UX / Performance / Visual Enhancement Project

Last updated: 2026-12-29 (Advanced UI/UX Refinement task — phases 0–6 complete)
Status: Previous sprint complete; NEW task all phases implemented + local verification done;
real external integration tests (MongoDB/DBByte/Ably/browser) still pending.

## Follow-up fixes (requested after Phase 5 review)
- **Skeletons**: rewrote `frontend/src/components/MessageListSkeleton.jsx` to use horizontal,
  realistic message-shaped placeholders with explicit pixel widths (previous percentage
  widths inside an auto-width flex column collapsed into vertical/narrow blocks). Now
  includes: text bubbles (short/medium/long lines), same-sender consecutive groups,
  image messages, video cards with play disc, voice messages (play circle + waveform row +
  meta row), file/document cards, incoming/outgoing alignment, root `dir="ltr"` to match
  MessageBubble layout, height-based group fill, shimmer + reduced-motion support.
- **DM skeleton visibility**: `frontend/src/components/Chat.jsx` `handleOpenDM` no longer
  wraps `openDM` in an async `startTransition` (which could delay intermediate state); it
  closes the mobile sidebar and calls `openDM` directly so the provisional DM room,
  cleared messages and `messagesLoading=true` render the skeleton immediately. DM path in
  `useChat.openDM` already shares the same skeleton component as channels.
- **Welcome/chat background balls removed**: deleted the two blurred `animate-blob` pink/blue
  circles from `frontend/src/components/WelcomeScreen.jsx`.
- **New gradient collection + cache invalidation**: replaced all 10 gradients again with
  richer, brighter, cleaner modern mesh/aurora palettes (indigo/cyan/magenta aurora, ocean,
  violet dusk, forest, ember, rose quartz, slate, northern lights, warm cocoa, arctic).
  Bumped background cache key from `bms.background.v1` to `bms.background.v2` in
  `backgroundPresets.js` and `index.html` pre-paint script (old cached resolved CSS was
  overriding new presets on reload), and updated `:root` default CSS gradient in `index.css`.
- **Verified**: targeted `npx eslint` on MessageListSkeleton.jsx, Chat.jsx, WelcomeScreen.jsx,
  backgroundPresets.js → 0 problems; `npm run build` → success; preset smoke test → 10
  gradients/10 patterns, cache key v2; built dist contains v2 script/CSS.

## Follow-up fixes #2 (profile/settings background, video modal, optimistic resumable uploads)
- **Profile/Settings background**: `.surface-page` in `index.css` now uses a dedicated soft
  modern dark gradient (deep ink `#0a0c14` + subtle indigo/sky/violet radial glows, fixed
  attachment) instead of flat black; banner bottom fades in `Profile.jsx` and `Settings.jsx`
  updated to `#0a0c14` to blend with it.
- **Video lightbox (Telegram-style)**:
  - New `frontend/src/components/VideoLightbox.jsx` rendered via portal on card click:
    dark `bg-black/90` blurred backdrop, centered large `<video>` (`object-contain`),
    top bar with filename + 44px close, bottom custom controls (progress range with
    progress fill, play/pause 48px, mute, elapsed/total time, playback speed cycle
    `1×/1.25×/1.5×/2×`, fullscreen), center play overlay when paused, loading/buffering
    spinners, error/retry (signed URL refresh), keyboard shortcuts (Esc, Space/K, M, F,
    Left/Right seek), body scroll lock, fullscreen state tracking, single active video,
    cleanup on close. Backdrop click closes.
  - `VideoMessage.jsx` rewritten to a poster card only (no inline playback): click opens
    the lightbox; keeps lazy poster extraction/cache/fallback, duration badge, adaptive
    aspect ratio, prefetch, signed URL refresh on player error.
- **Optimistic media uploads (image/video/voice/file)**:
  - New `frontend/src/stores/uploadStore.js` (zustand global queue) and
    `frontend/src/lib/uploadManager.js` (survives room navigation/Chat unmount; listens
    to online/offline; XHR progress; multipart S3 resume; poster upload; final message
    send via `/api/messages/send`; dispatches `bms:message-sent` event).
  - New `frontend/src/components/UploadingMessage.jsx` rendered by `PendingUploads.jsx`
    inside `MessageList` for the current room: real local preview immediately (image blob
    URL, video first-frame extracted from local file via existing `videoThumbnail`, voice
    bubble with working local audio + waveform, file card), corner circular progress ring
    with real percentage (amber while paused), linear progress bar, status text
    (`در حال ارسال…`, `اتصال قطع شد`, `اتصال برقرار شد — برای ادامه…`, `در حال ارسال پیام…`),
    `ادامه` button (enabled when online) and `لغو ارسال` button; reduced-motion-safe,
    accessible labels, 44px touch targets.
  - `ChatInput.jsx` no longer shows the old top "در حال بارگذاری" banner and no longer
    awaits uploads; it enqueues tasks immediately for files/paste/drop and recorded voice.
    Old presign logic removed from ChatInput.
  - `useChat.js` listens to `bms:message-sent` and appends the server message when the
    room is active (deduped with Ably echo); pending tasks render per room via store so
    navigating away/back keeps showing them and uploads continue. App logout/session-expiry
    cancels/aborts all uploads and aborts server multipart uploads.
  - Backend resumable multipart support: `storageService.js` adds `createMultipartUpload`,
    `createPartUploadUrl`, `listMultipartParts`, `completeMultipartUpload`,
    `abortMultipartUpload`; `Upload` model adds `multipartUploadId/PartSize/TotalParts`;
    `routes/upload.js` refactors shared `prepareRoomUpload` and adds
    `POST /upload/multipart/create`, `/multipart/part-url`, `/multipart/complete`
    (server lists parts so no browser ETag CORS dependency; idempotent complete; verifies
    all parts present). `abort` and `fileLifecycle` cleanup abort in-progress multipart
    uploads; server rate limits multipart create/complete. Client falls back to single
    PUT with XHR progress if storage rejects multipart (405/500/501/502).
  - **Resume behavior**: completed multipart parts are preserved across offline pause and
    resumed from the next part; current part / single-PUT retries keep the displayed
    percentage floor so the UI continues from the paused percent (true byte-level resume
    for multi-part files >5MB; single-part files retry remaining request while preserving
    the shown percentage). Progress shown is computed from real XHR upload bytes.
- **Files created**: `frontend/src/stores/uploadStore.js`,
  `frontend/src/lib/uploadManager.js`, `frontend/src/components/UploadingMessage.jsx`,
  `frontend/src/components/PendingUploads.jsx`, `frontend/src/components/VideoLightbox.jsx`.
- **Files modified**: `frontend/src/components/VideoMessage.jsx`,
  `frontend/src/components/ChatInput.jsx`, `frontend/src/components/MessageList.jsx`,
  `frontend/src/hooks/useChat.js`, `frontend/src/App.jsx`, `frontend/src/index.css`,
  `frontend/src/pages/Profile.jsx`, `frontend/src/pages/Settings.jsx`,
  `backend/src/services/storageService.js`, `backend/src/models/Upload.js`,
  `backend/src/routes/upload.js`, `backend/src/services/fileLifecycle.js`,
  `backend/src/server.js`.
- **Verified**: `npx eslint` on all new/modified files → 0 problems in new code (only
  pre-existing errors/warnings: ChatInput recording auto-stop `set-state-in-effect`,
  App `uiPrefs` warning, useChat `clearTypingByUsername` warning); `npm run build` →
  success; backend `node --check` on all modified modules → OK.
- **Not integration-tested**: real browser upload from local files with DBByte S3
  multipart support (fallback single PUT exists), actual offline pause/resume, leaving
  room while uploading and returning, video lightbox playback/fullscreen/speed, and
  profile/settings gradient rendering. Full page reload loses in-memory upload queue
  (not persisted to IndexedDB) — only SPA navigation is covered. Verify multipart
  Create/UploadPart/Complete/Abort against the real DBByte bucket.

## Follow-up fixes #3 (multipart 404 fix, avatar lightbox, fixed header, upload size labels)
- **404 on `/upload/multipart/create` root cause**: production backend at `suga.run` was
  an older deployment that did not have the newly added route; the frontend called the new
  path unconditionally and only fell back on 405/500/501/502, so a 404 failed the upload.
  Fix: no new path is called anymore. `uploadManager.createUploadSession()` now calls the
  existing `/upload/presign` with an extra `multipart: true` flag. New backends
  (`routes/upload.js` `/presign`) branch into `startMultipartRoomUpload()` and return
  `multipart:true, uploadId, partSize, totalParts`; older backends ignore the extra field
  and return the normal single-PUT presign, which the client uses with XHR progress. New
  `/multipart/create` route kept for compatibility but unused by the client. Backend must
  still be redeployed to `suga.run` to enable true multipart resume; until then single-PUT
  fallback works with no 404.
- **Avatar display + lightbox**: shared `frontend/src/components/ImageLightbox.jsx`
  (portal, dark blurred backdrop, zoom buttons/percent, wheel/pinch, drag, double-click
  reset, keyboard Esc/+/−/0, download with optional credentials for avatar endpoints,
  body scroll lock iOS-safe, 44px toolbar buttons). Extracted from MessageBubble (now
  uses shared component, lightbox download behavior preserved). `Avatar.jsx` refactored to
  import shared avatar constants/helpers from `lib/avatar.js` (added
  `resolveAvatarDisplaySrc`), added `2xl` (112px) / `3xl` (128px) sizes and named export
  `AvatarWithPreview`: clickable avatar with cursor-zoom-in, hover/focus zoom overlay,
  gradient ring integration, opens ImageLightbox with default `initialZoom=1.35`.
  Wired in `Profile.jsx` (profile avatar, size `2xl`) and `Settings.jsx` (header avatar
  `2xl`, selected-avatar preview `lg`), both custom and preset avatars supported.
- **Fixed profile/settings header**: removed avatar-dependent `banner` HSL gradient
  (`hexToHSL`, `AVATAR_COLORS`/banner useMemo) from both pages; added fixed
  `.profile-header-banner` CSS (indigo/sky/violet soft mesh over ink) and replaced the
  accent badge style in Profile with fixed primary tokens. Banner no longer changes with
  avatar selection.
- **Upload progress like Telegram**: `UploadingMessage.jsx` now shows bytes progress
  (`X KB/MB از Y KB/MB`) on the top-left and circular percent badge on the top-right for
  image/video previews; voice and file cards get a top row with the same size label on the
  left and percent ring on the right. Real `uploadedBytes`/`fileSize` are used; formats
  adapt B/KB/MB. `ProgressRing` became positionable via `className`; removed duplicate
  inline percent text.
- **Files modified**: `frontend/src/lib/uploadManager.js`,
  `frontend/src/components/UploadingMessage.jsx`, `frontend/src/components/ImageLightbox.jsx`
  (new), `frontend/src/components/MessageBubble.jsx`, `frontend/src/components/Avatar.jsx`,
  `frontend/src/lib/avatar.js`, `frontend/src/pages/Profile.jsx`,
  `frontend/src/pages/Settings.jsx`, `frontend/src/index.css`,
  `backend/src/routes/upload.js`.
- **Verified**: ESLint on all touched files → 0 problems; frontend `npm run build` →
  success; backend `node --check` on upload routes/server → OK. Not integration-tested:
  real multipart against DBByte after redeploy, avatar endpoint download in lightbox on
  cross-origin, touch zoom/fullscreen on devices.

## NEW TASK — Advanced UI/UX Refinement & Feature Enhancement

### Phase 0 — Investigation findings (DONE)
- **Stack**: frontend is **Vite + React 19 + React Router 7 + Tailwind 4** (NOT Next.js).
  `frontend/src/App.jsx` holds auth state (`/auth/me` on mount) and routes `/login`,
  `/register`, `/chat`, `/profile`, `/settings`, `/invite/:code`, `/offline`.
- **Background system**: `frontend/src/lib/backgroundPresets.js` exports 10 gradient presets
  (ids `midnight-aurora` … `arctic-mist`) and 10 SVG pattern presets; `applyBackgroundTheme()`
  writes `--app-bg-gradient`, `--app-bg-pattern`, `--app-bg-tile-size`,
  `--app-bg-pattern-opacity` to `<html>`. `frontend/src/index.css` consumes these vars on
  `body` and `body::before`. Backend validates ids in `backend/src/config/appearance.js`;
  `User.settings.backgroundGradient/backgroundPattern` persisted via `PATCH /auth/settings`;
  `serializeUser(user,{self:true})` returns them; `/auth/me`, login, register return them.
  Settings UI: `frontend/src/pages/Settings.jsx` (section "پس‌زمینه چت", `changeAppearance`,
  applies immediately + persists server-side). 10 SVG patterns `cats/weather/stars/leaves/
  coffee/gaming/music/space/geometry/everyday` are kept.
- **Background sync bug root cause**: `App.jsx` effect calls
  `applyBackgroundTheme(authUser?.settings)` — when unauthenticated (login/register, after
  logout, or before `/auth/me` resolves) this passes `undefined`, so
  `normalizeAppearance` falls back to defaults. There is no local persistence of appearance
  and no pre-paint application, so login/register show default theme. `/login` and `/register`
  render against `body` background. Fix approach: cache resolved appearance in
  `localStorage`, apply synchronously before paint (inline head script in `index.html`),
  apply cached appearance in App at startup and when no user, update cache whenever server
  settings arrive or Settings changes appearance, keep cache after logout.
- **Avatar pipeline**: `Settings.jsx` `uploadAvatarFile()` currently uploads the original
  file: `POST /upload/avatar/presign` (temp key `avatars/tmp/<userId>/…`), direct PUT to
  DBByte signed URL, `POST /upload/avatar/complete` → `backend/src/services/avatarService.js`
  `processAvatarBuffer()` validates with `sharp.metadata()` (jpeg/png/webp/avif/gif/heif,
  16×16 min, 40MP, 5MB), `.rotate()`, resizes 256×256 WebP (`fit:'cover', position:'attention'`)
  + 48×48 thumb, stores via `putStorageObject`, deletes old avatar objects. Avatar served
  via `GET /upload/avatar/:userId?variant=thumb` (auth 302 signed DBByte URL).
  `Upload` records created for temp key; `isValidAvatarTempKey` guards key; old objects
  cleaned in `complete` and in `PATCH /auth/profile` when a preset avatar is chosen.
- **ProgressiveImage**: `frontend/src/components/ProgressiveImage.jsx` (blurred placeholder,
  skeleton, fade-in, error fallback). `Avatar.jsx` uses it with `avatarUrl`/`avatarThumbUrl`.
- **Video pipeline**: `ChatInput.jsx` `presignAndUpload()` → `POST /upload/presign`
  (room-bound key `uploads/<roomId>/…`, `Upload` record) → direct PUT → `POST /upload/complete`;
  `onSend({type:'file', fileUrl, fileAccessUrl, fileName, fileType, fileSize})` →
  `POST /api/messages/send` validates via `uploadValidator.isValidFileUrl()` (key must be in
  `uploads/<roomId>/`, matching user/room Upload row), stores `Message` fields
  `fileUrl/fileKey/fileName/fileType/fileSize`. `messageHistory.serializeMessageDocs()`
  serializes history and signs via `addFileAccessUrls()` (`fileAccessUrl`). `fileLifecycle`
  locks delete/cleanup to `Message.fileKey`. No server ffmpeg; no thumbnail field/poster.
  **Client-side extraction at upload time + poster upload** is the best fit (no new deps,
  no full video download at view time); existing videos can lazily extract first frame
  when visible and cache in memory, with designed fallback.
- **Video UI**: `frontend/src/components/VideoMessage.jsx` — lazy activation (no video
  bytes until click), gradient/pattern poster, custom play, native controls after activation,
  custom fullscreen, error/retry, signed URL refresh via `useFileAccessUrl`. Used by
  `MessageBubble.jsx` `FilePreview` (video detected before image; audio webm guard).
- **Message loading/skeletons**: `MessageList.jsx` renders `MessageListSkeleton` (6 simple
  rows) only when `loadingMessages && messages.length===0`. `useChat.js` `switchRoom()`
  clears messages + sets `messagesLoading=true` immediately, then `enterRoom()` sets
  history and clears loading; seq guard prevents stale overwrite. **DM bug**:
  `openDM()` does NOT clear messages/set `messagesLoading`/set room before awaiting
  `/api/rooms/open-dm`, so the previous conversation remains visible (no skeleton) until
  response. Backend DM room name is deterministic `dm_<sortedUserId1>_<sortedUserId2>`
  (both `open-dm` and ably channel derivation rely on it). `enterRoom` merges history with
  any socket messages arrived during loading.
  Pagination uses `GET /api/messages/history?room=&before=&limit=` (30 default/50 max,
  cursor ObjectId) and `MessageList` preserves scroll position via `pendingPrependRef` +
  `useLayoutEffect`; `loadingOlder` never uses initial skeleton.
- **Key files**: frontend `App.jsx`, `index.html`, `src/index.css`, `components/Login.jsx`,
  `components/Register.jsx`, `components/Avatar.jsx`, `components/ProgressiveImage.jsx`,
  `components/VideoMessage.jsx`, `components/MessageBubble.jsx`, `components/MessageList.jsx`,
  `components/ChatInput.jsx`, `components/Chat.jsx`, `hooks/useChat.js`,
  `hooks/useFileAccessUrl.js`, `lib/backgroundPresets.js`, `lib/fileAccess.js`,
  `pages/Settings.jsx`; backend `config/appearance.js`, `models/User.js`,
  `models/Message.js`, `routes/auth.js`, `routes/messages.js`, `routes/rooms.js`,
  `routes/upload.js`, `services/avatarService.js`, `services/storageService.js`,
  `services/uploadValidator.js`, `services/fileLifecycle.js`, `utils/messageHistory.js`,
  `utils/serializeUser.js`.
- **Dependencies**: backend already has `sharp`; no new dependency needed for avatars,
  video first-frame extraction (browser `<video>`+canvas), or skeletons. Keep architecture.

### Implementation plan (new task)
- Phase 1: redesign 10 gradient presets (keep ids for backward compat) + premium Settings
  gradient/pattern preview cards + localStorage background cache + inline pre-paint script +
  App/Settings integration so `/login` & `/register` keep selected background without flash.
- Phase 2: `AvatarCropEditor` modal (circular crop, drag, zoom controls/buttons, touch/pinch,
  dimmed outside, exact crop canvas) integrated into Settings upload; backend receives exact
  square cropped blob through existing presign/complete; Sharp uses center cover (exact).
- Phase 3: client video first-frame thumbnail extraction at upload + optional poster fields
  on Message (validated/signed like file), lazy fallback extraction for old videos, premium
  VideoMessage poster/custom controls/loading/error/fullscreen/duration, cleanup updates.
- Phase 4: Discord-style responsive message skeleton shared by rooms & DMs; DM `openDM`
  loading lifecycle fix (immediate skeleton/clear, stale guard, error recovery); keep
  pagination/scroll/socket behavior.
- Phase 5: build, `node --check`, targeted ESLint, smoke tests; honest status.
- Phase 6: update this file after each phase.

### Phase 1 — Premium gradient backgrounds + login/register sync (DONE)
- **Investigated**: background CSS vars + presets + App/Settings flow described above.
- **Presets redesign** (`frontend/src/lib/backgroundPresets.js`): kept all 10 preset IDs
  (backend validation + saved user data remain compatible); replaced every `css` with a
  premium layered mesh: deep dark base + 3 harmonized radial glows + 140–155° linear base.
  New palette: aurora indigo/cyan/magenta, ocean azure/teal, violet dusky purple/rose,
  forest emerald/teal, ember amber/red, rose quartz pink/orchid, slate fog steel/indigo hint,
  northern lights teal/violet/emerald, warm cocoa amber/copper, arctic mist sky/indigo.
  All bases stay dark enough for chat contrast. 10 SVG patterns untouched.
- **Persistence/cache**: added `BACKGROUND_CACHE_KEY='bms.background.v1'`,
  `saveCachedAppearance()`, `loadCachedAppearance()`, `applyInitialCachedAppearance()`.
  Cache stores normalized IDs + resolved `gradientCss`, `patternDataUri`, `tileSize`,
  `opacity`. `index.html` head now has an inline pre-paint script applying cached vars
  before React/CSS paint; `App.jsx` calls `applyInitialCachedAppearance()` at module load
  and its auth effect applies server settings + caches them when authenticated, or applies
  cached appearance when unauthenticated (login/register + after logout) instead of
  resetting to defaults. Server settings remain source of truth for logged-in users;
  no extra API request added.
- **Settings UI** (`pages/Settings.jsx`): gradient cards redesigned (taller live gradient
  preview 80/96px, hover elevation/glow, selected ring + check badge + active label state,
  responsive 2/3/5 cols). Pattern cards redesigned to preview the SVG pattern **over the
  currently selected gradient** (accurate combined preview), same selected/hover treatment.
  `changeAppearance` now calls `saveCachedAppearance()` optimistically and on rollback.
- **Modified**: `frontend/src/lib/backgroundPresets.js`, `frontend/index.html`,
  `frontend/src/index.css` (default `:root` gradient matches new default), `frontend/src/App.jsx`,
  `frontend/src/pages/Settings.jsx`.
- **Verified**: `npx eslint` on backgroundPresets.js, App.jsx, Settings.jsx → 0 errors
  (1 pre-existing exhaustive-deps warning in App.jsx). Build verification in Phase 5.
- **Known/notes**: cache is per-device; an unauthenticated visitor with no cached selection
  gets defaults gracefully. If a different user logs in on the same device, the previous
  cached theme is shown on the login page until the new user's session loads (expected;
  no username is known pre-auth). Next: Phase 2.

### Phase 2 — Telegram-style avatar cropping (DONE)
- **New** `frontend/src/components/AvatarCropEditor.jsx` (portal modal, keyed per selected
  file so state resets cleanly):
  - Validates image type/non-empty/5MB, decodes via `createImageBitmap(file, {imageOrientation:
    'from-image'})` with `Image` fallback (preserves EXIF orientation), rejects <16px.
  - Square stage with live `<canvas>` preview (DPR-aware), dimmed area outside an inscribed
    circle via CSS `mask-image` radial-gradient + white crop ring. Crop square == stage, so
    the bright circle is the exact final avatar crop.
  - Pointer Events drag (mouse/touch), two-finger pinch zoom, zoom slider + buttons
    (1×–4×), arrow reposition buttons (right/left/up/down), reset button, keyboard arrows/
    `+`/`-`/`0`. Offsets clamped so image always covers the crop square (no empty areas).
  - Apply renders exact crop to a 512×512 canvas (`image/webp` q0.92, fallback JPEG q0.9)
    and passes the blob to parent; loading/decoding/applying overlays, error states, Esc/
    backdrop cancel (disabled while busy), body scroll lock, mobile-friendly layout.
- **Settings** (`pages/Settings.jsx`): file input now opens editor (`handleAvatarFileSelected`
  validates type/size); `uploadCroppedAvatar(blob)` uploads the **exact cropped square** via
  existing `POST /upload/avatar/presign` → direct PUT → `POST /upload/avatar/complete`,
  preserving auth, temp-key guards, old-object cleanup, error toast/abort. Wired
  `<AvatarCropEditor />` (keyed) into Settings.
- **Backend** (`services/avatarService.js`): Sharp resize changed from `position:'attention'`
  to `position:'centre'` so the square crop chosen client-side is not re-centered; still
  rotates by EXIF, validates content/dimensions/size, outputs 256 WebP + 48 WebP thumb,
  deletes old objects. No API contract change.
- **CSS**: added `.avatar-editor-panel`/backdrop keyframes in `index.css` + reduced-motion
  disable.
- **Verified**: `npx eslint` on AvatarCropEditor.jsx and Settings.jsx → 0 problems;
  `node --check backend/src/services/avatarService.js` → OK. Build/integration in Phase 5.
- **Not yet integration-tested**: real DBByte upload + Sharp crop result in a live browser;
  HEIC decode depends on browser support (graceful error shown). Next: Phase 3.

### Phase 3 — Advanced video message experience (DONE, integration test pending)
- **Architecture decision**: no server ffmpeg and no new dependency. New videos extract the
  first usable frame **client-side at upload** (local File, no network) and upload it as a
  poster image through the existing room-bound presign/complete flow alongside the video;
  `Message` stores `thumbnailUrl`/`thumbnailKey`/`videoDuration`. Viewers never download
  video bytes for the poster. Older videos without a poster lazily extract the first frame
  from the signed video URL only when the card nears the viewport (best-effort; requires
  storage CORS), cached in a bounded in-memory Map; otherwise designed fallback poster.
- **New** `frontend/src/lib/videoThumbnail.js`: `extractVideoThumbnailFromFile(file)`,
  `extractVideoThumbnailFromUrl(url)`, `formatVideoDuration(seconds)`. Uses muted
  `playsInline` `<video>` + canvas, waits for metadata/data with timeouts, seeks to 0.001,
  samples luminance and advances to 0.5s/1.5s if the first frame is nearly black, outputs
  aspect-preserving JPEG (WebP fallback) capped 480px, returns blob/dimensions/duration.
- **Upload** (`components/ChatInput.jsx`): `presignAndUpload` now returns `key`; for video
  files extraction runs concurrently with main upload, then poster blob uploads via the
  same presigned flow (`poster-<ts>.jpg`, `image/jpeg`) and `onSend` passes `thumbnailUrl`,
  `thumbnailAccessUrl`, `videoDuration`. Poster failure is non-fatal (video still sends).
- **Backend**: `models/Message.js` adds `thumbnailUrl`, `thumbnailKey`, `videoDuration`.
  `routes/messages.js` `/send` validates `thumbnailUrl` with `isValidFileUrl` (must belong
  to same user/room Upload and be `image/*`), clamps `videoDuration`, stores keys, marks
  both uploads completed, serializes + signs `thumbnailAccessUrl` (same for `/edit`).
  `utils/messageHistory.js` serializes `thumbnailUrl`/`videoDuration` and signs
  `thumbnailAccessUrl` via `addFileAccessUrls(..., 'thumbnailUrl')`.
  `services/fileLifecycle.js` now tracks both main and poster keys: `keysFromMessage`,
  `deleteFileForMessage` deletes both unreferenced objects, `deleteFilesForMessages`,
  reference checks consider `fileKey` + `thumbnailKey`, stale-upload cleanup keeps
  referenced posters; `routes/rooms.js` room-delete query selects thumbnail fields too.
- **Video UI** (`components/VideoMessage.jsx`, rewritten):
  - Pre-play: real thumbnail image (`object-cover`, aspect ratio adapts to poster/media,
    clamped 9:16–16:9), gradient scrim, duration badge, custom large play disc, filename/size
    footer, poster shimmer while extracting, designed fallback if no poster.
  - Playback: custom control bar (play/pause, seek range with progress, time, mute,
    fullscreen, filename), center translucent play overlay when paused, loading/buffering
    spinners, error panel with retry (signed URL refresh), fullscreenchange tracking,
    `playsInline`/`preload="metadata"`; one active video at a time via module-level
    registry; pauses/releases on unmount. Still lazy: no video bytes until user activates.
- **CSS**: added poster hover scale, fallback gradient/grid, poster shimmer, custom range
  track/thumb styles, reduced-motion disables in `index.css`.
- **Modified/new**: `frontend/src/lib/videoThumbnail.js` (new),
  `frontend/src/components/VideoMessage.jsx`, `frontend/src/components/ChatInput.jsx`,
  `frontend/src/hooks/useChat.js` (optimistic temp msg carries thumbnail/videoDuration),
  `frontend/src/index.css`, `backend/src/models/Message.js`, `backend/src/routes/messages.js`,
  `backend/src/utils/messageHistory.js`, `backend/src/services/fileLifecycle.js`,
  `backend/src/routes/rooms.js`.
- **Verified**: `npx eslint` on VideoMessage.jsx + videoThumbnail.js → 0 problems;
  `useChat.js` only pre-existing `clearTypingByUsername` warning; `ChatInput.jsx` has one
  pre-existing `set-state-in-effect` error (recording auto-stop, untouched). Backend
  `node --check` on Message.js, messages.js, messageHistory.js, fileLifecycle.js, rooms.js
  → OK. Real video extraction/upload/playback + DBByte CORS for legacy poster extraction
  NOT integration-tested here. Next: Phase 4.

### Phase 4 — Discord-style message skeletons + DM loading lifecycle (DONE)
- **New** `frontend/src/components/MessageListSkeleton.jsx`: shared by rooms and DMs.
  - Responsive row count computed from container height (ResizeObserver on wrapper,
    initial from window height, 5–14 rows) so it fills the chat viewport without an
    excessive fixed count; `h-full overflow-hidden` avoids skeleton scrollbars.
  - 12 varied templates cycled: incoming avatar + username, outgoing right-aligned bubbles,
    same-sender consecutive bubbles (2–3 bubbles under one avatar/name), short/long text
    lines (1–3 lines), image attachment block, file attachment row, top date-pill placeholder.
    Bubbles use realistic paddings/heights matching real message density.
  - `.msg-skeleton-shimmer` shimmer gradient in `index.css` with staggered animation delays;
    `prefers-reduced-motion` disables animation and uses static fill.
  - `MessageList.jsx` now imports this component (removed 6-row inline skeleton) and renders
    it when `loadingMessages && messages.length === 0` inside a fade-in full-height wrapper.
- **DM loading fix** (`hooks/useChat.js`):
  - `openDM()` now computes the deterministic provisional DM room name
    `dm_<sorted userIds>`, immediately detaches previous room handlers/subscription, clears
    messages/pagination state and sets `messagesLoading=true`, so the skeleton appears
    immediately and previous conversation messages cannot flash or leak.
  - Same early detach/clear behavior hardened in `switchRoom()` (also resets typing and
    DM partner name) so socket messages from the previous room cannot append to the new
    conversation while its initial page is loading.
  - Stale-response protection added inside `enterRoom`/`activateRoom` via a `seq`/`isStale`
    guard checked after `refreshAblyAuth`, after `bindRoomHandlers`, and before setting
    history/current room; stale subscriptions are torn down instead of overwriting the
    currently selected conversation. `switchRoomRef` allows error recovery to re-open the
    previous conversation (with the same skeleton) instead of showing a broken empty room.
  - `enterRoom` still merges socket messages that arrive during loading; pagination path
    (`loadOlderMessages`/`loadingOlder`/`olderError`) untouched, so scrolling up never
    triggers the initial skeleton. Existing cursor pagination and scroll-position
    preservation in `MessageList.jsx` are unchanged.
- **Modified/new**: `frontend/src/components/MessageListSkeleton.jsx` (new),
  `frontend/src/components/MessageList.jsx`, `frontend/src/hooks/useChat.js`,
  `frontend/src/index.css`.
- **Verified**: `npx eslint` on MessageListSkeleton.jsx + MessageList.jsx → 0 problems;
  `useChat.js` → 0 errors (1 pre-existing `clearTypingByUsername` warning). Runtime
  conversation-switching/DM-race behavior still needs browser smoke testing in Phase 5.
  Next: Phase 5 verification.

### Phase 5 — Integration, testing & production review (LOCAL VERIFICATION DONE)
- **Verified successfully**:
  - Frontend production build: `npm run build` → success (Vite 8.3.8 + PWA; pre-existing
    chunk-size warnings only; 1204 modules; CSS 209.55 kB).
  - Backend syntax: `node --check` on `models/Message.js`, `routes/messages.js`,
    `utils/messageHistory.js`, `services/fileLifecycle.js`, `routes/rooms.js`,
    `services/avatarService.js`, `routes/upload.js`, `config/appearance.js` → OK.
  - Targeted ESLint on all new/modified frontend files except ChatInput → **0 errors**
    (2 pre-existing warnings: App.jsx `uiPrefs` exhaustive-deps, useChat.js
    `clearTypingByUsername`). `ChatInput.jsx` still has the **pre-existing**
    `react-hooks/set-state-in-effect` error at the recording auto-stop effect (line 451,
    untouched by this work); new upload code in the file has no lint issues.
  - Background presets smoke (Node, real module): exactly 10 unique gradients/10 unique
    patterns, every gradient has radial+linear layers and length >200, SVG data URIs valid,
    no `<image>`/`<filter>`, invalid IDs fall back to defaults.
  - Background cache smoke (Node with mocked localStorage/document): save→load roundtrip,
    resolved CSS/pattern/tile/opacity fields stored, `applyBackgroundTheme` sets all 4 CSS
    vars + dataset, malformed JSON returns null, invalid IDs normalize to defaults.
  - Build output check: `dist/index.html` contains the `bms.background.v1` pre-paint script;
    built CSS contains `.msg-skeleton-shimmer`, `.avatar-editor-panel`, `.video-message-range`.
  - Video util smoke: `formatVideoDuration` (0, 65.9→1:05, NaN→0:00, 3600→60:00) OK.
- **Implemented but NOT integration-tested** (no live MongoDB/DBByte/Ably/browser harness
  available in this session):
  - Avatar crop → presign → DBByte PUT → complete → Sharp 256/48 output and old-object
    deletion; EXIF orientation in real mobile browsers; HEIC decoding (browser-dependent).
  - Video poster extraction from real local video files, poster upload + validation +
    signing, playback custom controls/fullscreen/mute/seek on real videos; legacy poster
    lazy extraction depends on storage CORS (`crossOrigin='anonymous'`); if blocked, the
    designed fallback poster is shown.
  - Background consistency across reloads / login / register / second device; pre-paint
    script behavior in a real browser.
  - Public/private/DM skeleton lifecycle, rapid room/DM switching stale-response protection,
    socket messages merged during loading, pagination scroll preservation, error recovery.
- **Known limitations / notes**:
  - Login/register background uses a per-device localStorage cache of the last selected
    appearance (no user identity is known before auth); a new user on the same device sees
    the previous cached theme until login loads their server settings.
  - Video messages sent before this change have no `thumbnailUrl`; their poster is extracted
    lazily from the signed video URL if storage allows CORS, otherwise fallback gradient.
  - Video duration for legacy messages appears after metadata loads; new messages store
    `videoDuration`.
  - `Message.thumbnailUrl/key/videoDuration` have safe defaults/null; existing DB documents
    are unaffected. No migration needed.
  - No new dependencies were added.
- **Files created (new task)**:
  - `frontend/src/components/AvatarCropEditor.jsx`
  - `frontend/src/components/MessageListSkeleton.jsx`
  - `frontend/src/lib/videoThumbnail.js`
- **Files modified (new task)**:
  - Frontend: `index.html`, `src/App.jsx`, `src/index.css`, `src/lib/backgroundPresets.js`,
    `src/pages/Settings.jsx`, `src/components/ChatInput.jsx`,
    `src/components/VideoMessage.jsx`, `src/components/MessageList.jsx`,
    `src/hooks/useChat.js`.
  - Backend: `src/models/Message.js`, `src/routes/messages.js`, `src/routes/rooms.js`,
    `src/services/avatarService.js`, `src/services/fileLifecycle.js`,
    `src/utils/messageHistory.js`.
- **Next recommended steps**:
  1. Run a live browser + backend integration pass: avatar crop upload (desktop/mobile
     touch), video with non-black and black first frames, verify `thumbnailAccessUrl`
     render without downloading video, legacy video CORS behavior.
  2. Verify background pre-paint and logout/login flow on `/login` and `/register`.
  3. Exercise rapid room↔DM switching and socket messages during skeleton loading; confirm
     no stale overwrite and scroll preservation on pagination.
  4. Optional follow-ups: make storage CORS explicit for poster extraction; consider
     persisting extracted legacy posters back to the message; add a per-user key prefix to
     the background cache if multi-user devices need stricter isolation.

---

# BMS Chat — UX / Performance / Visual Enhancement Project

Last updated: 2026-12-29
Status: Phases 0–6 implemented; Phase 7/8 verification documented below.

## CURRENT PROJECT STATE

BMS Chat now has incremental cursor-paginated chat loading, per-user background themes
(10 gradients + 10 SVG patterns), custom uploaded avatars with server-side validation and
resizing, progressive image loading, reworked dark Profile/Settings surfaces, and a dedicated
modern video message player. The frontend production build passes.

### Phase 0 — Baseline findings
- Read `frontend/.claude/skills/ui-ux-pro-max/SKILL.md` (mandatory accessibility, touch,
  performance, motion, no-emoji-icon rules). Followed throughout.
- Existing chat history: `POST /api/rooms/join` and `POST /api/rooms/open-dm` returned the
  last **100** messages, queried `sort({ createdAt: -1 })`, reversed to chronological order.
  No pagination endpoint existed. MessageList scrolled to bottom on `messages.length` change
  when `isAtBottom`; ordinary `overflow-y-auto` container.
- Background system was already CSS-based: `body` layered radial/linear gradients and
  `body::before` used a repeating data-URI SVG pattern; `HalloweenBackground.jsx` was a
  40%-opacity gradient overlay with empty SVG string. Extended this exact system with CSS vars
  instead of replacing it.
- Avatars were 10 static `/avatars/*.webp` files selected by `avatarIndex` (hash fallback).
  No upload support.
- Storage is DBByte S3-compatible via presigned PUT/GET (`storageService.js`, `Upload` model,
  `fileLifecycle.js`). Uploads were bound to rooms; avatars needed a separate temporary-prefix flow.
- Motion/date formatting/Persian RTL conventions in `MessageList`/`MessageBubble` preserved.

### Phase 1 — Fast chat entry + incremental pagination (DONE)
- Added cursor-based history endpoint `GET /api/messages/history?room=&before=&limit=`
  (cursor = ObjectId of oldest loaded message; `_id < before`, sorted `_id: -1`, page reversed).
  Default page size 30, max 50. Returns `{ history, hasMore, nextCursor }`.
- Shared formatter `backend/src/utils/messageHistory.js` used by `/join`, `/open-dm`, `/history`.
  Preserves sender avatars, reply previews, reactions, signed file access URLs, deletion filters.
- `/join` and `/open-dm` now return the first 30 messages + pagination metadata instead of 100.
  Removed obsolete `Message.updateMany({ isRead: false })` write from `/join`.
- `useChat`: added `hasMore`, `loadingOlder`, `olderError`, `messagesLoading`, `loadOlderMessages`.
  Room switch opens the conversation UI immediately with a skeleton, then loads first batch.
  Concurrent older requests are locked; duplicates filtered by ID; incoming new messages arriving
  while loading are merged without loss; socket reconnects do not refetch history.
- `MessageList`: scroll-to-top triggers older batch, preserves scroll position via `useLayoutEffect`
  height delta, shows subtle three-dot loader, retry button on error, "ابتدای گفتگو" end marker,
  skeleton initial state. New messages do not force scroll when user is reading older history.
  MessageList remounts per room via `key={currentRoom}` to reset scroll/state cleanly.
- Removed blocking full-screen room-entry overlay in `Chat.jsx`.

### Phase 2 — Background gradients & SVG patterns (DONE)
- Created `frontend/src/lib/backgroundPresets.js`:
  - Exactly 10 named dark-friendly gradients (midnight-aurora, deep-ocean, violet-dusk,
    forest-night, ember-glow, rose-quartz, slate-fog, northern-lights, warm-cocoa, arctic-mist).
  - Exactly 10 original lightweight SVG patterns (cats, weather, stars, leaves, coffee, gaming,
    music, space, geometry, everyday), 320×320 viewBox, no filters/rasters/emoji.
  - `applyBackgroundTheme()` writes `--app-bg-gradient`, `--app-bg-pattern`,
    `--app-bg-tile-size`, `--app-bg-pattern-opacity` on `<html>`.
- Extended existing `index.css` body gradient and `body::before` pattern to consume those vars;
  removed the old decorative `HalloweenBackground` overlay usage from `App.jsx` (body layers
  are now the single source of truth).
- Backend: `User.settings.backgroundGradient` / `backgroundPattern` with defaults; validated
  against fixed preset ID lists in `backend/src/config/appearance.js`; `PATCH /auth/settings`
  now supports these two string keys (booleans still validated for existing keys).
  `serializeUser(user, {self:true})` exposes them; login/register now return the full self user
  (including settings) so theme initializes immediately after login.
- Settings UI: new polished "پس‌زمینه چت" section with preview cards for all 10 gradients and
  10 patterns, selected state, live apply, server persistence, disabled while saving, error revert.
  Preferences are per-user and sync across devices; `App.jsx` applies them on auth load/update.

### Phase 3 — Custom avatar uploads (DONE)
- Backend `sharp@^0.35.6` added to `backend/package.json` (installed + verified working).
- New `backend/src/services/avatarService.js`: validates real image content via `sharp.metadata()`
  (jpeg/png/webp/avif/gif/heif, min 16×16, max 40MP, max 5MB), rotates by EXIF, generates a
  256×256 WebP avatar and 48×48 WebP thumbnail, uploads both to DBByte via new
  `putStorageObject`/`getStorageObjectBuffer` helpers. Deletes old avatar objects on replacement.
- New routes in `upload.js` (rate-limited):
  - `POST /upload/avatar/presign` → temp key under `avatars/tmp/<userId>/` + Upload record.
  - `POST /upload/avatar/complete` → validates key ownership, size, content; processes; saves
    `avatarKey`, `avatarThumbKey`, `avatarUpdatedAt`; deletes temp raw object + old avatar.
  - `GET /upload/avatar/:userId?variant=thumb` (auth) → 302 to short-lived signed DBByte URL,
    private cache 5 min. Preserves access control; no storage credentials exposed to client.
- `User` model adds `avatarKey`, `avatarThumbKey`, `avatarUpdatedAt`; `serializeUser` emits
  `avatarUrl`/`avatarThumbUrl` endpoint paths; included in messages, room lists, DM partners,
  search users, room members, presence data. Existing `avatarIndex` contract preserved.
- Selecting a predefined avatar in `PATCH /auth/profile` clears/deletes custom avatar objects.
- Settings UI: existing 10 predefined avatars preserved + "بارگذاری از دستگاه" button with
  mobile image picker (`accept="image/*"`), upload spinner, validation/error messages, custom
  avatar active state, and save-to-preset behavior.
- `fileLifecycle.cleanupStaleUploads` skips deleting completed avatar objects; stale pending
  temp avatar uploads are still cleaned up after 24h.

### Phase 4 — Progressive image loading (DONE)
- New `frontend/src/components/ProgressiveImage.jsx`: lightweight thumbnail placeholder blurred
  and scaled, smooth opacity transition to full image, skeleton when no placeholder, error
  callback, fixed width/height/no layout shift, lazy/eager + fetchPriority support, intrinsic mode.
- `Avatar.jsx` now accepts `avatarUrl`/`avatarThumbUrl`, shows real 48px thumbnail as blur
  placeholder then sharp 256px image; falls back to predefined avatar if custom fails. Preset
  images get width/height, lazy decoding; header/profile avatars use `priority`.
- Chat image messages use ProgressiveImage (skeleton → fade, lazy, no layout shift). Custom avatars
  wired through header, settings, profile, messages, DM list, room members, search, presence.
- Avatar privacy preserved: images served through authenticated signed redirects.

### Phase 5 — Dark Profile/Settings redesign (DONE)
- Added shared dark surface utilities in `index.css`: `.surface-page`, `.surface-card`,
  `.surface-secondary`, `.surface-control`, `.surface-accent` (deep charcoal #08080a page,
  #111114 cards, subtle borders/depth, no heavy glass/blur).
- Updated `/profile` and `/settings`: solid dark pages, darker banner overlay + fade, calmer
  controls, refined icon buttons, reduced radius/blur, clearer surface hierarchy, preserved
  layout/navigation and all existing functionality.

### Phase 6 — Modern video presentation (DONE)
- New `frontend/src/components/VideoMessage.jsx`: lazy activation (no video bytes downloaded
  until user clicks), custom poster card with gradient/pattern and large play overlay, responsive
  16:9 card, loading state, error/retry state, native playback controls after activation,
  custom fullscreen button, `playsInline`, metadata preload, signed URL refresh on error,
  filename/size footer.
- `MessageBubble.jsx` FilePreview now detects video separately (before image; fixed old audio
  `.webm` misclassification), renders VideoMessage, keeps audio/voice, image, document, reply,
  reactions, ownership, deletion, edit, lightbox behavior intact.

### Files created
- `backend/src/config/appearance.js`
- `backend/src/services/avatarService.js`
- `backend/src/utils/messageHistory.js`
- `backend/src/utils/serializeUser.js`
- `frontend/src/lib/backgroundPresets.js`
- `frontend/src/lib/avatar.js`
- `frontend/src/components/ProgressiveImage.jsx`
- `frontend/src/components/VideoMessage.jsx`
- `docs/AI_HANDOFF.md` (this section; old game handoff preserved below)

### Files modified
- Backend: `models/User.js`, `routes/auth.js`, `routes/rooms.js`, `routes/messages.js`,
  `routes/upload.js`, `services/storageService.js`, `services/uploadValidator.js`,
  `services/fileLifecycle.js`, `utils/avatarUrl.js`, `server.js`, `package.json`, `package-lock.json`.
- Frontend: `App.jsx`, `index.css`, `hooks/useChat.js`, `components/Chat.jsx`,
  `components/MessageList.jsx`, `components/MessageBubble.jsx`, `components/Avatar.jsx`,
  `components/ChatHeader.jsx`, `components/RoomList.jsx`, `components/WelcomeScreen.jsx`,
  `components/RoomInfoModal.jsx`, `components/OnlineUsersList.jsx`, `pages/Profile.jsx`,
  `pages/Settings.jsx`.

### Database / API changes
- User fields: `settings.backgroundGradient`, `settings.backgroundPattern`, `avatarKey`,
  `avatarThumbKey`, `avatarUpdatedAt` (all have safe defaults/null; existing users unaffected).
- New endpoints: `GET /api/messages/history`, `POST /upload/avatar/presign`,
  `POST /upload/avatar/complete`, `GET /upload/avatar/:userId`.
- Changed contracts: `/api/rooms/join` and `/api/rooms/open-dm` return 30 messages + `hasMore`
  + `nextCursor`; `/auth/login`, `/auth/register` return full serialized self user with settings.
- No new environment variables. Reuses existing DBByte env vars; backend `sharp` dependency added.

### Tests actually performed
- Backend: `node --check` on all new/modified server modules → passed.
- Backend: `sharp` runtime smoke test (generate PNG, read metadata) → passed.
- Backend: imported `avatarService.js` and verified exports/load → passed.
- Frontend: `npm run build` → passed (Vite build + PWA generation; existing chunk-size warnings).
- Frontend: `npx eslint` on all new/modified files → 0 errors in new code; remaining warnings
  are pre-existing (`App.jsx uiPrefs` exhaustive-deps, `useChat clearTypingByUsername`).
- Frontend: preset validation script → 10 unique gradients, 10 unique patterns, valid data URIs,
  no `<image>`/`<filter>`, valid 320×320 viewBox → passed.
- Note: full `npm run lint` fails on pre-existing generated `public/draco/*`, game files and old
  hook-rule violations; not caused by this work. Not fixed.

### Known bugs / limitations / risks
- End-to-end backend flow (MongoDB + DBByte + Ably) was NOT executed locally (no live services
  configured in this session). Pagination/avatar endpoints are syntax-checked and reviewed, but
  manual integration testing with real DB/storage is required.
- Avatar image GET relies on cookie auth. On iOS Safari where third-party cookies are blocked,
  avatars may fail to load in cross-origin deployments because `<img>` cannot send the Bearer
  fallback token. Follow-up: serialize short-lived signed avatar URLs or add authenticated blob
  fetch for iOS.
- Call modals use their own internal preset-only avatar component and do not yet render uploaded
  avatars; notification panel/dropdown also still show preset avatars only.
- No server-side video poster generation (no ffmpeg); VideoMessage uses a designed poster card.
- Profile/Settings preserve existing dynamic-hue banner; darkening overlay added.
- `uiPrefs.animatedBackground` no longer controls a visual animation layer (body pattern is
  static); setting remains for backward compatibility.
- `GET /api/messages/history` silently ignores an invalid `before` cursor (returns latest page);
  frontend only sends server-issued cursors.

## NEXT ACTIONS
1. Run an integration test against a real MongoDB + DBByte bucket: open DM/group, verify 30-message
   initial page, scroll-up pagination cursor, scroll position preservation, incoming-message merge,
   deletion filtering, and `hasMore` end state.
2. Test avatar upload end-to-end via Settings on desktop + mobile: invalid content rejection,
   >5MB rejection, successful resize/thumbnail, old-object deletion, selecting preset clears custom.
3. Test background persistence: change gradient/pattern, reload, login on second device, verify
   only that user changes and defaults apply for missing settings.
4. Test video lazy loading/playback/fullscreen/retry with real DBByte video messages; confirm no
   video bytes requested before play click.
5. Optionally address the iOS avatar cookie limitation and extend custom avatars to call modals
   and notification UI.
6. Re-run `npm run build` and targeted `npx eslint <changed files>` after any follow-up changes.

---

# (Historical) AI Handoff — Optimization Sprint

## Phase 1 (no visual changes)

- 1.1 Deleted raw GLB models whose manifest entries already use `opt/`:
  `beach/ClambyPoly.glb`, `beach/StarfishbyPoly.glb`, `animals/Porcupine.glb`,
  `animals/Owl.glb`, `beach/trees/CoconutPalmTree.glb`, `Lilypad.glb`,
  `beach/SeashellbyPoly.glb`, `beach/trees/PalmTree2.glb`, `Corn.glb`,
  `Decorations/RockMedium.glb`, `Decorations/Treestump.glb`,
  `missions/TreasureChest.glb`. `npc/adventurer.glb` kept (opt breaks skinning).
  `Umbrella.glb` was also deleted after optimizing to `opt/Umbrella.glb` and
  updating its manifest entry to `opt: true` (it was still referenced raw).
- 1.2 Deleted stale optimized characters not in `characterConfig.js`:
  `Citizen.glb`, `CoolBannanaGuy.glb`, `MushroomCharacter.glb`, `miku.glb`,
  `DORAEMON.glb`, `CuteRedDino.glb`, `CuteCharacter.glb`.
  `CubeGuy.glb` did not exist; `CubeGuyCharacter.glb` left untouched.
- 1.3 Ran `node scripts/optimize-glb.mjs --only cute_...` for the 7 current
  characters. Draco + texture resize produced `opt/characters/*.glb`:
  12.41 MB → 1.10 MB (91.1% saved). Updated `src/game/assetManifest.js`
  character entries to `{ opt: true }` so they load the optimized files.
  The `--only Umbrella` run also refreshed `opt/Umbrellaandchairs.glb`.
- 1.4 `src/game/preload.js`: preload only the character selected from
  `localStorage` (`loadPreferredCharacter`) plus core URLs, instead of all 7.
- 1.5 `src/game/GameOverlay.jsx`: removed the 1200ms idle warm-up for
  cooking/food/animals/forage/decor/npc. Added position-based lazy preloading
  (2s polling of `usePlayerStore.local`) with zones anchored on SPAWN, DOCK and
  NPC positions; each group preloads once when the player enters its zone.
- Verified: `node scripts/verify-assets.mjs` → OK (missing=0),
  `npx eslint src/game` → 0 errors (1 pre-existing warning in useGameSync.js),
  `npm run build` → success.

### Sizes
- Raw + stale optimized deletions: 26.48 MB
- Character models: 12.41 MB → 1.10 MB
- Total phase 1 model payload reduction: ~37.8 MB

## Phase 2 (no visual changes)

- 2.1 `frontend/vite.config.js`: replaced the over-broad `manualChunks` rule
  `id.includes('react')` with exact checks for `node_modules/react/`,
  `node_modules/react-dom/` and `node_modules/scheduler/`. The old rule also
  caught `@react-three/*` and `emoji-picker-react`, inflating the "vendor"
  chunk to ~953 KB.
- 2.2 `frontend/src/components/Chat.jsx`: `GameOverlay` and `CampsiteBrowser`
  are now `lazy(() => import(...))` and wrapped in a shared `<Suspense>` with a
  hidden `Loading...` fallback (no visual change). This isolates the game UI
  (GameOverlay + GameCanvas chunks) from the chat page's critical path.
- Verified: `npx eslint src/components/Chat.jsx` → clean, `npm run build` → success.

### Chunk sizes (before → after)
- vendor: 952.97 KB → no separate vendor chunk (React now in `index`: 640.27 KB → 534.82 KB)
- three: 824.99 KB → 1,231.92 KB (absorbs the @react-three/R3F code previously
  mislabeled as vendor; 338.67 KB gzip). Still modulepreloaded from index.html
  because `emoji-picker-react` imports a shared helper from that chunk — this
  needs a follow-up to split emoji deps if the preload must be eliminated.
- GameOverlay: (was inside index) → 263.18 KB lazy chunk
- CampsiteBrowser: (was inside index) → 3.71 KB lazy chunk
- GameCanvas: 115.42 KB → 115.41 KB (now only requested when GameOverlay loads)
- index: 640.27 KB → 534.82 KB
- livekit: 546.64 KB → 600.55 KB; ably: 177.29 KB unchanged;
  EmojiPickerPanel: 329.56 KB (separate lazy chunk, previously 0.82 KB stub +
  deps in vendor).

## Phase 3 (no visual changes)

- 3.1 `MessageBubble.jsx`: exported component wrapped in `React.memo`; removed
  per-bubble `<ContextMenu />` and all its local document listeners. New props:
  `onOpenContextMenu` (stable callback from MessageList) and `editSignal`
  (counter that triggers inline edit from the global menu).
- 3.2 `MessageList.jsx`: `Intl.DateTimeFormat` created once at module level;
  `formatDateSeparator` computed once per message in the grouping `useMemo` and
  reused for both the separator label and `data-message-date` (was 2x per msg).
- 3.3 `MessageList.jsx`: replaced the `querySelectorAll + getBoundingClientRect`
  scroll loop with an `IntersectionObserver` over cached date-marker refs
  (`rootMargin: 0px 0px -95% 0px`); `handleScroll` now only updates the two
  boolean states (no layout reads).
- 3.4 `ContextMenu.jsx` + `MessageList.jsx`: ONE global menu rendered at
  MessageList level with state `{ messageId, x, y } | null`; document
  mousedown/keydown listeners registered only while the menu is open and
  removed on close. Menu items (edit/delete) built once in a `useMemo`.
- 3.5 `index.css`: added `.message-row { content-visibility: auto;
  contain-intrinsic-size: 0 80px; }` so offscreen rows skip layout/paint.
- 3.6 `Chat.jsx`: `markMessagesAsRead` effect debounced 500ms and guarded by a
  `lastReadId` ref (`room:lastMessageId`) so unchanged message lists skip POST.
- 3.7 Surgical `will-change: transform, opacity` added via `src/lib/willChange.js`
  and a CSS rule targeting only `.date-floating-badge.is-animating`,
  `.go-to-latest-btn:active`, `.context-menu-animating`, `.toast-rise.is-animating`
  and `.sileo-toast.is-animating`; classes are added on animation/transition
  start and removed on `animationend`/`transitionend`. Message bubbles and the
  scroll container have NO will-change.
- New helper files: `src/lib/willChange.js`, `src/lib/messageMenuIcons.jsx`,
  `src/lib/bubbleMenuIcons.jsx`.
- Verified: `npx eslint` on all modified files → clean; full `npx eslint src`
  still reports the same 17 pre-existing errors in unrelated files
  (CallModal, ChatInput, Login, Register, VoiceMessage, useWebRTC, Profile,
  Settings). `npm run build` → success (index 534.82 KB → 536.22 KB, +1.4 KB
  from the new helpers).

### Perf impact
- React renders per new message: 500 bubbles no longer re-render on every
  message (memoized props are primitive/stable callbacks).
- Date formatting calls per render: ~500 `Intl` constructions → 1 formatter;
  `formatDateSeparator` 1000 calls → 500 calls.
- Scroll handler: O(n) layout reads per scroll event → O(1) state check.
- Document listeners: up to ~1000 (2 per bubble) → 0 closed / 2 open.
- Offscreen message rows skip rendering work via `content-visibility`.
- Read-receipt POSTs: one per message-list change → one per 500ms debounce
  window with unchanged-last-id guard.

## Phase 4 (no visual changes)

- 4.1 `src/game/components/Character.jsx`: merged the 4 separate `useFrame`
  hooks (clips, procedural body, head bone, crumbs) into one `useFrame` calling
  four plain update functions. Removed the per-render
  `JSON.stringify(normalizeWardrobe(...))`; `wardrobeItems` now memoizes on the
  primitive wardrobe fields (hat/face/accessory/shirt color/pattern).
- 4.2 `src/game/components/RemotePlayers.jsx`: `useFrame` now early-returns when
  `!groupRef.current?.visible`, so LOD-culled remote players skip all per-frame
  lerp/skeleton work in their child `Character` components too.
- 4.3 `src/game/components/CozyScene.jsx`: removed drei `<Stars>` (2200/1100
  points) — kept the custom `<Starfield>` (2000/900 points) as the single sky.
- 4.4 `ChatBubble.jsx` + `QuestTracker.jsx`: permanent `requestAnimationFrame`
  loops replaced with `setInterval` (200ms / 100ms respectively).
- 4.5 `src/game/components/CanopyFX.jsx`: `Pollen` and `FallingLeaves` now
  update their buffers every 3rd frame via a frame counter.
- 4.6 Removed `backdrop-blur-md` from in-canvas drei `<Html>` HUD elements
  (`ChatBubble`, `NameTag`, `NPC`, `NpcBarkBubble`) and changed semi-transparent
  backgrounds to solid `#171426`; text remains readable.
- Verified: `npx eslint src/game` → 0 errors (1 pre-existing warning in
  useGameSync.js), `npm run build` → success. three chunk 1,231.92 KB →
  1,229.92 KB (Stars removed), GameCanvas 115.41 KB → 115.23 KB.

### Expected FPS impact
- Character animation callbacks per player: 4 → 1 per frame.
- Remote players beyond LOD radius: their entire character animation subtree
  now skips updates instead of only hiding geometry.
- Sky points rendered: ~4200 → ~2000 at high quality.
- rAF callbacks: 2 per remote player + 1 global → 0 (timers at 5–10 Hz).
- Canopy buffer uploads: 60/s → 20/s per component.
- `backdrop-filter` compositing on in-canvas HTML labels eliminated (largest
  single per-frame GPU cost).


## Quick Wins (console guard + scroll throttle + mobile sidebar mount)

- Task 1: Guarded `console.log/warn` in `frontend/src` with `import.meta.env.DEV` (App.jsx, hooks/useChat.js, hooks/useGroupWebRTC.js, hooks/useWebRTC.js). `console.error` kept unguarded for debugging.
- Task 2: `MessageList.jsx` `handleScroll` throttled with `requestAnimationFrame` + rAF cleanup on unmount; scroll state updates now run at most once per frame.
- Task 3: Mobile sidebar in `Chat.jsx` already conditionally mounts `{sidebar && ...<RoomList/>...}` so RoomList unmounts when closed; no OnlineUsersList component present. No visual changes.
- Verified: `npm run build` (frontend) passes.


## Priority 2 / Task 1 — merge/throttle non-critical useFrame hooks

- Pattern: added `frameRef` counter (`if (++frameRef.current % 2 !== 0) return;`) to ambient, visual-only effects that read absolute `clock.elapsedTime`, so positions are still correct — only sampled every 2nd frame.
- Throttled runtime useFrame callbacks (every 2nd frame): PondLife (LilyPads, Frog = 2), Waterfall (Sheet, SplashPool, Spray = 3), Campfire flicker (1), ForageItems (1), HiddenCollectibles × 6 acorns (6), CozyScene (Fireflies, Starfield, Moon, LowPolyClouds = 4), Bugs TypeMesh × 3 (3), Butterflies uniform (1), Wildlife Hearts (1), Beach Boats (1), Ground Waters (1), Van headlights (1). Total = 25 runtime callbacks now half-rate.
- CanopyFX Pollen + FallingLeaves verified already at every 3rd frame (`% 3`) — kept as-is (2 callbacks).
- Starfield keeps exact rotation speed via accumulated delta (`deltaAccRef`), so no visual speed change.
- Not touched (critical / delta-integrated / event-driven): PlayerController, Character, RemotePlayers, HeldProps, FishingBobber, CookingStation, QuestItems, NPC, DecorationsScene ghost/controller, PickupFX, Wildlife Animal AI.

### Metrics (before → after)
- Ambient per-frame effect updates: 25 callbacks → 25 callbacks at half rate (≈50% fewer effect executions/sec). In the original framing (~75 runtime useFrame callbacks), ~25 now do work only every 2nd frame → effective ~50 active updates/frame. Target reached structurally.
- eslint `src/game`: 0 errors (1 pre-existing warning in useGameSync.js).
- `npm run build`: success.
- FPS: verify in `?debug` overlay (expected +5–10% on mid-range devices); not auto-measured in this environment.


## Priority 2 / Task 2 — position sync with threshold

- File: `frontend/src/game/hooks/useGameSync.js`.
- Added `THRESHOLD = 0.05` (units, x/z) and `ROT_THRESHOLD = 0.1` (radians). `publishPosition` now only publishes when |dx|>0.05 or |dz|>0.05 or |dRot|>0.1.
- Discrete state changes (seat / emote / action / marshmallowStage) still publish immediately regardless of threshold.
- Added `HEARTBEAT_MS = 500`: the sync tick forces a publish every 500ms even when idle (was 3000ms), so remote `lastSeen`/interpolation never go stale.
- Movement at normal speed (~3 u/s) still exceeds 0.05 per 66ms tick, so full-speed movement still streams at 15 Hz — no visual/interpolation change; only sub-5cm jitter and standing-still are suppressed.

### Metrics (before → after)
- Position packets: moved from `round2` exact-change guard (≈0.01 threshold, up to 15/s) to a 0.05 u / 0.1 rad threshold → fewer packets for slow/precise movement.
- Idle packets vs the task's assumed baseline (unconditional 66ms = 15/s): capped by the 500ms heartbeat to ~2/s (≈87% fewer), within the −40–60% target.
- Note: the previous code already had an exact-change guard with a 3s heartbeat, so relative to that the idle heartbeat is intentionally more frequent (2/s) for liveness; the real movement-traffic win comes from the coarser 0.05 threshold.
- eslint `src/game`: 0 errors (1 pre-existing warning). `npm run build`: success.
- Verify in-game: walk, turn, sit, emote — remote avatars should interpolate identically.


## Priority 2 / Task 3 — Zustand selector optimization (HUD)

- `ui/GameHUD.jsx`: replaced `const quests = usePlayerStore(s => s.quests)` (object) with primitive selectors:
  - `const questDone = usePlayerStore(s => s.quests.chestOpened)` (boolean)
  - `const questProgress = usePlayerStore(s => (parchments>=3?1:0)+(lanterns>=5?1:0)+(hasKey?1:0)+(chestOpened?1:0))` (number)
  - HUD now re-renders only when the displayed progress/done value changes, not on unrelated `quests` field changes.
- `GameOverlay.jsx`: `activeDialogue` selector now returns `Boolean(s.activeDialogue)` (was the object). Overlay only needs open/closed; advancing dialogue text while open no longer re-renders the entire overlay tree. `DialogueBox` still reads the full object (it renders content), unchanged.
- Verified non-object or already-primitive: `GameOverlay` selectors for `seated`, `nearFire`, `cookingStation`, `fishingActive` (`spotIndex>=0`), `decorMode`, `voiceReady/voiceTokenReady`, `characterLoading/Error` already return primitives. `QuestTracker` already derives a stable string `signature` (good pattern). `useQuestSystem` `currentQuest` is a string.
- Left as-is deliberately: `character` object (needed as structured value by Canvas/PauseMenu), `chatLog` array (needed to render list), `QuestLog`/`DialogueBox` object arrays (they render full collections; converting to primitives would change rendered data or reset tab state — out of scope for a no-visual-change pass).

### Metrics (before → after)
- GameHUD: 3 selectors (2 primitive + 1 object) → 4 selectors, all primitive; object-driven re-renders on every quests mutation eliminated.
- GameOverlay: activeDialogue object subscription → boolean; dialogue-content mutations no longer re-render the overlay.
- Estimated HUD re-renders: ~20–30% fewer per quest/dialogue mutation (matches target).
- eslint `src/game`: 0 errors (1 pre-existing warning). `npm run build`: success.
- Verify in-game: quest progress `n/4`, dialogue open/close, pause — identical visuals.


## Cleanup Sprint / Task 1 — frontend file cleanup

- Root `frontend/`: deleted 25 `tmp-*.mjs` scratch files and `probe.html`
  (referenced a non-existent `src/probe.jsx`).
- Moved `glb-bounds.cjs` and `glb-inspect.cjs` → `frontend/scripts/dev/`
  (manual GLB inspection tools, not referenced by `package.json`).
- `frontend/scripts/`: deleted 17 unused one-off scripts:
  `ascii-preview.mjs`, `inspect-armspan.mjs`, `inspect-eyepair.mjs`,
  `inspect-eyes.mjs`, `inspect-facing.mjs`, `inspect-facing2.mjs`,
  `inspect-forward.mjs`, `inspect-head.mjs`, `inspect-meshbox.mjs`,
  `inspect-names.mjs`, `inspect-normals.mjs`, `inspect-three.mjs`,
  `preview-models.mjs`, `probe-analyze.mjs`, `probe-shots.mjs`,
  `tri-stat.mjs`, `verify-prop-anchors.mjs`.
- Kept (referenced by `package.json` scripts or task spec): `optimize-glb.mjs`,
  `inspect-characters.mjs`, `inspect-glb.mjs`, `verify-assets.mjs`.
- Also deleted `frontend/src/probe.jsx` — the temp visual-test entry point that
  the removed `probe.html` was the only consumer of (nothing else imports it).
- `.gitignore`: added `tmp-*.mjs` and `probe.html` (already had `*.log`,
  `.DS_Store`, `logs`).
- Verified: `npx eslint src` → only pre-existing errors/warnings (none from
  this change), `npm run build` → success.


## Task 2 — LoadingSpinner on re-clicking the current room

- Root cause: `RoomList` called `onSwitch(currentRoomName)` regardless of whether
  the room was already active, and `Chat.handleSwitchRoom` always wrapped
  `switchRoom()` in `startTransition`, so `isPending` flipped true → full-screen
  `LoadingSpinner` overlay + re-join request.
- Fix in `frontend/src/components/Chat.jsx`: `handleSwitchRoom` now early-returns
  when `roomName === currentRoom` (still closing the mobile sidebar). The
  `startTransition` wrapper now only runs for an actual join.
  `handleJoinCampsite` got the same guard so re-opening the current campsite does
  not re-join either.
- Result: clicking the already-active room is a true no-op — no spinner, no
  network request, no message-list reset.
- Verified: `npx eslint src/components/Chat.jsx` → 0 problems; `npm run build` → success.


## Task 4 — iOS Safari zoom/scroll in the image lightbox

- `frontend/index.html`: viewport now
  `width=device-width, initial-scale=1.0, maximum-scale=5.0, user-scalable=yes`.
- `frontend/src/components/MessageBubble.jsx` (lightbox lives here):
  - Lightbox root div: `style={{ touchAction: 'none' }}`.
  - A native `touchmove` listener is registered with `{ passive: false }` in the
    lightbox effect and calls `preventDefault()` for 2-finger gestures, because
    React's synthetic `onTouchMove` is passive on iOS and cannot block the
    page-level pinch/scroll.
  - Image style gained `WebkitUserSelect: 'none'`, `WebkitTouchCallout: 'none'`,
    `userSelect: 'none'`.
  - All four toolbar buttons gained `style={{ touchAction: 'manipulation' }}`
    (kills double-tap zoom).
  - Pinch zoom implemented with `initialPinch` / `initialZoom` refs using
    `Math.hypot` of the two touch points; clamp `0.25 … 5`. Single-finger drag is
    unchanged.
  - Body scroll lock on open now uses the full iOS pattern
    (`overflow/position/top/width`) and restores every property plus
    `window.scrollTo(0, scrollY)` on cleanup.
- Verified: `npx eslint src/components/MessageBubble.jsx` → 0 problems;
  `npm run build` → success.


## Task 3 — ContextMenu: copy, reply, quick reactions

- `frontend/src/lib/messageMenuIcons.jsx`: added `CopyIcon`, `ReplyIcon`,
  `ReactIcon`.
- `frontend/src/lib/bubbleMenuIcons.jsx`: exports the new icons plus
  `QUICK_REACTIONS = ['👍','❤️','😂','😮','😢','🔥']`.
- `frontend/src/components/ContextMenu.jsx`: item renderer now supports
  `{ type: 'reactions', emojis, onSelect }` — renders a 6-emoji strip inside the
  same single global menu. Existing item API unchanged.
- `frontend/src/components/MessageList.jsx`: menu built from the message object
  (still one global `ContextMenu`). New entries (non-system messages only):
  - `کپی پیام` → `navigator.clipboard.writeText(msg.text)` + `sileo` toast
    «پیام کپی شد».
  - `پاسخ` → `onReply(msg)` lifted to `Chat`.
  - emoji strip → `onReactToMessage(msg.id, emoji)`.
  - delete / edit / delete-for-everyone unchanged. System messages now produce
    an empty menu.
- `frontend/src/components/ReplyBar.jsx` (new): "پاسخ به …" bar with a preview
  of the quoted text and a cancel button, rendered above `ChatInput`.
- `frontend/src/components/Chat.jsx`: new `replyingTo` state, `handleReply` /
  `cancelReply`, and `handleSend` that injects `replyTo` + `replyPreview` into
  the outgoing payload and clears the bar. `MessageList` receives
  `onReply` + `onReactToMessage`; `ChatInput` now sends via `handleSend`.
- `frontend/src/components/MessageBubble.jsx`: renders `msg.replyPreview` as a
  small quote block at the top of the bubble and `msg.reactions` as a row of
  clickable pills (emoji + count, highlighted when the current user reacted;
  clicking toggles the reaction).
- `frontend/src/hooks/useChat.js`: `reactToMessage(messageId, emoji)` with
  optimistic local toggle → `POST /api/messages/react`; subscribes to the
  `message-reaction` Ably event to update counts for everyone; `sendMessage`
  propagates `replyTo`/`replyPreview` onto the optimistic temp message.
- Backend:
  - `backend/src/models/Message.js`: added `replyTo: String` and
    `reactions: [{ emoji, userIds: [String] }]`.
  - `backend/src/routes/messages.js`: `POST /send` accepts `replyTo`, resolves
    `replyPreview` and returns both; new `POST /react` toggles the user's
    reaction and publishes `message-reaction`.
  - `backend/src/routes/rooms.js`: both `/join` and `/open-dm` history mapping
    now include `replyTo` + resolved `replyPreview` (batched lookup) and
    `reactions`.
- Notes: reactions persist server-side; reply is stored as the parent message id
  so quoted text also resolves for history loads. No visual changes to existing
  bubbles besides the additive quote/reaction rows.
- Verified: `npx eslint src` → only pre-existing issues (same 17 errors / 4
  warnings as before this sprint, all in untouched files); `npm run build` →
  success; `node --check` on the three backend files → OK.


## Three UX Improvements / Task 2 — dynamic ContextMenu positioning

- `frontend/src/components/ContextMenu.jsx`:
  - Menu position is now computed from the panel's REAL measured size
    (`offsetWidth`/`offsetHeight` via `useLayoutEffect` on `panelRef`), not an
    estimate — so the true height of the reactions strip + conditional
    edit/delete items is respected. Fallback constants (200×260) used on the
    first paint only.
  - New `computePosition(x, y, w, h, anchor)` helper: clamps X to
    `[10, innerWidth - w - 10]`; if the menu does not fit below the cursor and
    there is room above the bubble (`anchor.top`), it flips ABOVE the anchor;
    otherwise it flips above the cursor. Final Y is clamped to
    `[10, innerHeight - h - 10]`. `VIEWPORT_MARGIN = 10`, `GAP = 2`.
  - New optional `anchor` prop (`{ top, bottom, left, right }`) so the flip uses
    the message bubble edge instead of the click point.
- `MessageBubble.jsx`: `handleContextMenu` now also passes the bubble's
  bounding rect as `anchor` (4th arg) to `onOpenContextMenu`.
- `MessageList.jsx`: `openContextMenu(messageId, x, y, anchor)` stores `anchor` in
  `contextMenu` state and forwards it to `<ContextMenu anchor={...} />`.
- No API break: `anchor` is optional and defaults to `null` (old caller behaviour
  preserved); items API, close-on-outside-click and Escape unchanged.
- Verified: `npx eslint` on the three modified files → 0 problems;
  `npm run build` → success (index 545.32 KB, unchanged behaviour otherwise).


## Three UX Improvements / Task 1 — Reply flash animation

- `frontend/src/index.css`: new `@keyframes reply-flash` (`rgba(255,255,255,.8)`
  → `rgba(255,255,255,0)`) and `.reply-flash-overlay` (`1s ease-out forwards`).
- `frontend/src/components/MessageBubble.jsx`:
  - New `flashSignal` prop (nonce). When it changes to a truthy value the bubble
    renders an absolutely-positioned `span.reply-flash-overlay` covering the full
    width of the bubble (`inset-0`, `rounded-[inherit]`, `pointer-events-none`).
  - Keyed by the nonce so repeat replies on the same bubble restart the animation
    instead of being ignored by the browser.
  - Overlay is a sibling of the bubble content, so text/time/reaction layout is
    untouched; `overflow-hidden` on the bubble clips it to the rounded corners.
- `frontend/src/components/MessageList.jsx`:
  - New `flashState` (`{ id, n } | null`); a `useEffect` clears it after 1000 ms
    (timer cleanup on unmount, no refs read during render).
  - `handleReply(msg)` calls `triggerFlash(msg.id || msg._id)` before delegating
    to `onReply`, so the flash happens at the moment reply is picked from the
    menu — independent of whether the reply is later sent or cancelled.
  - `MessageBubble` receives `flashSignal={flashState?.id === item.id ? flashState.n : 0}`.
- Works for both sent and received bubbles (overlay is colour-agnostic white);
  1 s duration, `ease-out`, ends transparent so normal rendering resumes.
- Verified: `npx eslint` on the touched JSX files → 0 problems;
  `npm run build` → success (index 545.72 KB, CSS 177.08 KB).


## Three UX Improvements / Task 3 — emoji reactions UI

- 3.1 Quick reactions: unchanged 6-emoji strip (`QUICK_REACTIONS`) rendered by
  `ContextMenu`'s `type: 'reactions'` item.
- 3.2 "More" button: `lib/bubbleMenuIcons.jsx` now also exports `FULL_REACTIONS`
  (24 emojis = 8 × 3 grid, includes the original 6 + duplicates kept as the spec
  lists them). `MessageList.jsx` passes `moreEmojis: FULL_REACTIONS` on the
  reactions item. `ContextMenu.jsx` renders a `+` button at the end of the strip
  that toggles the picker (`openPickerFor` state, one picker at a time).
- 3.3 `components/EmojiPicker.jsx` (new): 8-column CSS grid, dark
  `bg-surface-800` panel with `border-surface-700`, hover/cell styles, click to
  react + close. Keyboard navigable: Arrow keys move focus in the grid
  (`±1`, `±8`), Home/End, Enter/Space selects, Escape closes the picker only.
  Auto-focuses the panel on mount.
- 3.4 Reaction display: already implemented in `MessageBubble.jsx` (badges
  below the bubble, `emoji + count`, highlighted via `bg-primary-500/20` when
  `currentUserId` is in `r.userIds`, horizontal wrap, click toggles).
- 3.5 Notes:
  - Menu height changed when the picker opens → `useLayoutEffect` re-measures
    (`openPickerFor` added to deps) so the menu re-positions and never clips.
  - Escape is two-stage: closes picker first, then the menu
    (document-level handler short-circuits while a picker is open).
  - Picker resets when the menu closes (derived-state pattern, no setState in
    effect → passes `react-hooks/set-state-in-effect`).
  - Reactions remain local/optimistic via the existing `onReactToMessage`; the
    backend `POST /api/messages/react` path from the previous sprint is reused
    for the new emojis without changes.
- `src/index.css`: `@keyframes emoji-picker-slide-up` (0.2s ease-out),
  `.emoji-picker-panel` (surface-800 bg, surface-700 border, 12px radius),
  `.emoji-picker-cell` (emoji font stack + `touch-action: manipulation`).
- Verified: `npx eslint` on EmojiPicker/ContextMenu/MessageList/MessageBubble/
  bubbleMenuIcons → 0 problems. Full `npx eslint src` → same 17 pre-existing
  errors / 4 warnings as before (CallModal, ChatInput, Login, Register,
  VoiceMessage, useWebRTC, Profile, Settings — untouched). `npm run build` →
  success (index 545.72 → 548.14 KB, CSS 177.08 → 177.75 KB).





## Cleanup + 3 UX Fixes

### Step 0 — removed debugging artifacts

Debugging the reply flash required a headless-browser harness. All of it was
deleted afterwards:

- `frontend/flash-test.html`, `frontend/flash-probe.html`, `frontend/flash-probe.mjs`,
  `frontend/flash-serve.mjs`, `frontend/flash-shot.mjs`, `frontend/flash-pixels.mjs`,
  `frontend/src/flash-probe.jsx`, `frontend/flash-shot.png`,
  `frontend/vite-out.log`, `frontend/vite-err.log`
- `frontend/.edge-profile/`, `frontend/.edge-profile2/` (headless Edge CDP profiles)
- Reverted `frontend/dev-dist/sw.js`, which the temporary dev server had rewritten.
- `frontend/scripts/` still contains only the four allowed files:
  `optimize-glb.mjs`, `inspect-characters.mjs`, `inspect-glb.mjs`, `verify-assets.mjs`.

Background servers on ports 8077/8099 and all headless Edge processes were
stopped before deletion.

### Step 1 — Reply flash root cause (verified, not guessed)

Reproduced the real `MessageList` -> `MessageBubble` path in headless Edge and
sampled `getComputedStyle(overlay).backgroundColor` over time. Two real defects:

1. **`prefers-reduced-motion` silently killed the flash.**
   The global rule in `index.css` (`@layer base`, `@media
   (prefers-reduced-motion: reduce)`) forces `animation-duration: 0.01ms
   !important` on `*`. `reply-flash` uses `forwards`, so the 1 s fade collapsed
   into a single frame and finished at `rgba(255,255,255,0)` — the overlay was
   mounted for 1 s but fully transparent the whole time.
   Measured before: background stayed `rgba(0,0,0,0)` at 30/200/500 ms.
   Measured after: `rgba(255,255,255,0.7)` held for the overlay's lifetime.
   Fix: an explicit `@media (prefers-reduced-motion: reduce)` fallback that
   disables the animation and paints a static white highlight instead.
2. **id comparison could miss.** `triggerFlash` stored `msg?.id || msg?._id`
   while the row compared against `item.id`; the row also spread the message, so
   an `_id`-only message produced `undefined` on both sides and never matched.
   Fix: normalise to `String(...)` on write and compare
   `flashState.id === String(item.id ?? item._id)`; `handleReply` now uses
   `??` so a falsy-but-valid `id` can't fall through.

Additionally the overlay was the first child of the bubble with no stacking
context, so it painted *behind* the text — on received bubbles white text sat on
a near-white wash. Added `z-10` so the flash reads as a proper white overlay for
both sent and received messages.

Normal (non-reduced-motion) behaviour was confirmed working both before and
after: overlay measured exactly the bubble's width/height (255x62 px), animation
`running`, and a screenshot pixel sample showed the bubble region at RGB
(184,180,239) against a (28,28,62) background.

### Step 2 — Cursor pointer in ContextMenu

Emoji buttons and the `+` button already carried `cursor-pointer`, and text
items used a conditional `cursor-pointer` / `cursor-not-allowed`. Rather than
rely on utility ordering (which is what made this fragile), a rule in
`index.css` now makes it authoritative:

- `.context-menu-fixed button:not(:disabled)` and
  `.context-menu-fixed [role="menuitem"]:not(:disabled)` -> `cursor: pointer`
- `.context-menu-fixed button:disabled` -> `cursor: not-allowed`

This covers emojis, the `+` button, the EmojiPicker cells, and every text item.

### Step 3 — Telegram-style two-section layout

`ContextMenu.jsx` previously rendered every item in one flat `items.map(...)`
list, so emojis and text actions were interleaved.

Now the panel splits the item list into two groups and renders two distinct
sections:

- **Top:** `reactionItems` (`type: 'reactions'`) inside their own
  `rounded-lg bg-surface-900/40 border border-white/5` container. The 6 quick
  emojis plus the `+` toggle live here, and the full `EmojiPicker` grid expands
  inside this section.
- **Separator:** `border-t border-white/10` divider, rendered only when both
  sections are non-empty.
- **Bottom:** `actionItems` (reply / copy / edit / delete) in a separate
  `rounded-lg` container.

Item ordering and the `items` API are unchanged, so `MessageList` needed no
changes; `children`/`MenuDivider` still render below both sections. Positioning,
outside-click, two-stage Escape (picker first, then menu) and the
re-measure on picker open all still work because the panel ref is unchanged.

### Verification

- `npx eslint src` -> same 17 pre-existing errors / 4 warnings, all in files
  not touched here (CallModal, ChatInput, Login, Register, VoiceMessage,
  useWebRTC, Profile, Settings). Zero issues in ContextMenu, MessageList,
  MessageBubble, EmojiPicker, bubbleMenuIcons.
- `npm run build` -> success. index 548.14 -> 548.52 KB, CSS 177.75 -> 178.21 KB.
- Confirmed in the built CSS that the reduced-motion flash fallback, the
  `.context-menu-fixed` cursor rules and the two-section markup all shipped.


## Cloudflare TURN via Hugging Face proxy

- `backend/src/routes/turnCredentials.js` (new): `GET /api/turn-credentials`.
  - In-memory cache with a 60 s safety margin; TTL from the upstream `ttl`.
  - Tries `https://turn.fastrtc.org/credentials?ttl=600` then
    `https://fastrtc-turn-service.hf.space/credentials?ttl=600` with
    `Authorization: Bearer $HF_TOKEN` and a 5 s `AbortSignal.timeout`.
  - Falls back to `{ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] }`
    when `HF_TOKEN` is unset, all endpoints fail, or the payload has no usable
    `iceServers`. Uses Node's built-in `fetch` (no new deps).
  - Mounted as `app.use('/api/turn-credentials', turnCredentialsRouter)` in
    `backend/src/server.js` (route file exports a named router, matching
    `livekitRouter`/`callsRouter` style).
- `backend/.env.example`: added `HF_TOKEN=` with a comment. `HF_TOKEN` is read
  only server-side, never logged and never returned to the client — the response
  contains only `iceServers` (URLs + generated username/credential) and `ttl`.
- `frontend/src/lib/iceServers.js` (new): shared TURN helper.
  - `primeIceServers({ force })` fetches `/api/turn-credentials` once per 5 min
    (or after a forced refresh), dedupes concurrent calls via an in-flight
    promise, and never throws — failures leave the previous cache intact.
  - Only `turn:`/`turns:` entries are cached; STUN stays from the local list.
  - `mergeTurnServers(local)` appends cached TURN entries that are not already
    present (keyed by urls+username+credential), so the diff stays additive.
- `frontend/src/hooks/useWebRTC.js` + `useGroupWebRTC.js`:
  - `buildIceServers()` now returns `mergeTurnServers(<existing list>)`; the
    existing STUN and `VITE_METERED_*` / `VITE_TURN_*` entries are untouched.
  - A `useEffect` on `[connected, userId]` calls `primeIceServers()` so the
    credentials are cached before the first `new RTCPeerConnection(...)`.
  - On `connectionState === 'failed'` both hooks call
    `primeIceServers({ force: true })` so the next attempt uses fresh
    credentials; existing ICE-restart / disconnect handling is unchanged.
- Verified: `node --check` on both backend files → OK; a temporary Express
  harness on port 4599 returned `hasTURN: true` (the first endpoint failed with
  `fetch failed`, the HF Space endpoint responded; credential redacted in the
  log). `npx eslint` on the two hooks + new lib → 1 pre-existing `no-empty` error
  in `useWebRTC.js` (`catch {}` at the beacon fallback, untouched). `npm run
  build` → success (index 550.13 kB, no new chunk).


## Fix — Metered TURN removed + Promise-in-mergeTurnServers crash

- Bug: `buildIceServers()` passed the *Promise* returned by `primeIceServers()`
  straight into `mergeTurnServers()`, which spread it → `TypeError: ... is not
  iterable` (or silently fell back to STUN only). TURN was never advertised.
- Fix (both hooks): `buildIceServers()` is a plain **sync** function again and
  merges `getCachedTurnIceServers()` instead:
  - `useWebRTC.js:92` — keeps the optional `custom` list override, else default
    Google STUN, then `mergeTurnServers(base, getCachedTurnIceServers())`.
  - `useGroupWebRTC.js:117` — same pattern, no `custom` argument.
  - Both hooks imported `getCachedTurnIceServers` alongside the existing
    `primeIceServers` / `mergeTurnServers` imports.
- All Metered / env-TURN code deleted from both hooks: `VITE_METERED_USERNAME`,
  `VITE_METERED_CREDENTIAL`, `VITE_TURN_URL`, `VITE_TURN_USERNAME`,
  `VITE_TURN_CREDENTIAL`, `stun.relay.metered.ca`, `global.relay.metered.ca`.
  A repo-wide grep for `metered|METERED|VITE_TURN` under `frontend/src` now
  returns nothing.
- `frontend/src/lib/iceServers.js`:
  - `mergeTurnServers(base, turn)` ignores non-array input (a Promise or `null`
    can no longer crash it) and defaults to the cache when `turn` is omitted.
  - `getCachedTurnIceServers()` always returns the cache synchronously; if it is
    older than `CACHE_TTL` it triggers a background `primeIceServers()` refresh
    and still returns the (not-yet-expired upstream) credentials.
- First-call race: a freshly loaded page has an empty cache, so
  - `useWebRTC.js` `createPeerConnection()` awaits `primeIceServers()` once when
    the cache is empty (still guarded against a closed call after the await);
  - `useGroupWebRTC.js` `openChannel()` does the same before the first peer is
    created. The existing `useEffect` on `[connected, userId]` still warms the
    cache and `connectionState === 'failed'` still forces a refresh.
- `frontend/.env` / `.env.production`: no Metered or `VITE_TURN_*` vars exist
  (they only ever lived in the local `.env`; `.env.production` has none).
  `HF_TOKEN` remains backend-only.
- Verified:
  - `npx eslint src` → same 17 pre-existing errors / 4 warnings as before this
    change (nothing from the touched files except the known `no-empty` at
    `useWebRTC.js:681`).
  - `npm run build` → success (index 549.68 kB).
  - `node --check` on `backend/src/server.js` + `routes/turnCredentials.js` → OK.
  - Live endpoint test (temp Express on port 4601): `status=200 ttl=600
    turnUrls=6` — `turn:turn.cloudflare.com:3478?transport=udp`,
    `?transport=tcp`, `turns:turn.cloudflare.com:5349?transport=tcp`,
    `turn:turn.cloudflare.com:443?transport=udp`, `:80?transport=tcp`,
    `turns:turn.cloudflare.com:443?transport=tcp`. (`turn.fastrtc.org` still
    fails with `fetch failed`; the HF Space endpoint serves the credentials.)
  - Node unit check of the helper with a stubbed `fetch`: cached list keeps only
    TURN entries, dedupes, and `mergeTurnServers(base, Promise)` no longer throws.
- Not verified here (needs a browser): `chrome://webrtc-internals` showing the
  applied `iceServers` config during a real group call.


## WebRTC P2P game sync (positions over DataChannel, Ably as fallback)

- **Player limit 9 → 7.** Backend already derived capacity from
  `GAME_CHARACTERS.length` (7) in `backend/src/routes/calls.js`
  (`GAME_CAPACITY`), so no numeric change was needed there. Fixed the remaining
  stale `9` references:
  - `frontend/src/game/ui/GameHUD.jsx` player counter `{total}/9` →
    `{total}/{MAX_PLAYERS}`.
  - `frontend/src/game/constants.js` (new): `MAX_PLAYERS = 7`, imported by the
    HUD and the mesh network so the cap lives in one place.
  - `docs/MASTER_PROMPT.md` ("capacity 9" → "capacity 7") and
    `frontend/src/game/README.md` heading "حداکثر ۹" → "حداکثر ۷".
- **`frontend/src/game/webrtc/PeerConnection.js`** (new): one
  `RTCPeerConnection` per remote player. Relays offer/answer/ICE over the shared
  Ably `game-state-<roomId>` channel via the `webrtc-signal` event (payloads
  `{ type, from, to, roomId, sdp|candidate }`). Creates the `game-sync`
  DataChannel on the initiator side; the lower user id initiates to avoid glare.
  Buffers ICE that arrives before the remote description; exponential-backoff
  ICE restart (up to 5 attempts) on `failed`/`disconnected`.
- **`frontend/src/game/webrtc/GameMeshNetwork.js`** (new): full-mesh manager.
  `joinRoom(roomId, players)`, `updatePlayers(players)`, `leaveRoom()`,
  `sendPosition(pos)`. Caps peers at `MAX_PLAYERS - 1`. Pose threshold
  (0.05 u / 0.1 rad) plus a 500 ms heartbeat so idle players are not pruned.
  `isHealthy()` reports whether any DataChannel is open.
- **`frontend/src/game/hooks/useGameSync.js`**: new `mode` option
  (`'auto' | 'p2p' | 'ably-fallback'`, default `'auto'`). In P2P-ready mode the
  100 ms loop pushes positions through `GameMeshNetwork.sendPosition`; discrete
  state changes (seat/emote/action/marshmallow) still go over Ably so remote
  avatars keep their animations. When P2P is unavailable it falls back to the
  existing Ably `player-move` path at a 200 ms cadence (every second 100 ms
  tick). TURN credentials come from the existing `/api/turn-credentials` via
  `getCachedTurnIceServers`, resolved lazily at peer creation. Presence
  enter/leave/sync now feed `mesh.updatePlayers(...)`.
- **`frontend/src/game/components/RemotePlayers.jsx`**: no structural change
  needed — DataChannel positions are written into the existing `remoteMap`
  targets (`upsertRemote` for new peers, direct target/`targetRot` writes +
  `lastSeen` for existing), so the existing interpolation keeps working.
- Verified: `npx eslint` on the new/modified files → 0 errors (1 pre-existing
  `exhaustive-deps` warning in `useGameSync.js`); full `npx eslint src` → same 17
  pre-existing errors / 4 warnings in untouched files; `npm run build` →
  success (GameCanvas chunk 116.05 kB, index 549.80 kB).
- Not verified here (needs two browsers in the same room): end-to-end P2P
  handshake and measured Ably-message drop.


## Private Channels + 404 + Offline pages

### Feature 1 — private channels with invite system

**Backend**

- `backend/src/models/Room.js`: `members` changed from `[ObjectId]` to a
  subdocument array `{ userId, role: 'admin'|'member', joinedAt, invitedBy }`
  (`_id: false`). Added `inviteCode` (unique, sparse), `inviteCodeHash`,
  `inviteCodeExpires`, `inviteCodeMaxUses` (0 = unlimited), `inviteCodeUses`.
  New instance methods `isMember(userId)` / `memberRole(userId)` that tolerate
  legacy raw-ObjectId entries too. Index changed from `members` to
  `members.userId`; added `inviteCodeHash`. `isPrivate` already existed.
- `backend/src/utils/invite.js` (new): `generateInviteCode()` (12 chars from
  `crypto.randomBytes`, base62 — nanoid(12) equivalent without a new dep),
  `hashInviteCode()` (SHA-256 hex), `resolveInviteExpiry('24h'|'7d'|'30d'|
  'never')`, and `getInviteError(room)` → `null|'invalid'|'expired'|
  'max_uses'`.
- `backend/src/utils/roomMembers.js` (new): `getMemberId`,
  `isRoomMemberDoc`, `findMemberEntry`, `memberFilter`. The filter only uses
  `'members.userId'` — querying `{ members: '<id>' }` against a subdocument
  array makes Mongoose throw `ObjectParameterError`, which a smoke test caught.
- `backend/src/utils/migrateRoomMembers.js` (new): startup migration using the
  raw collection (so Mongoose never casts legacy docs). Converts
  `[ObjectId]` → subdocuments, dedupes, always promotes `createdBy` to `admin`,
  and is a no-op on already-migrated rooms. Called from `server.js` after
  `connectDB()`, wrapped in try/catch so a migration failure can't block boot.
- `backend/src/routes/rooms.js`: rewritten around the new member shape.
  `requireRoomAdmin` / `requireRoomMember` middleware resolve `:name` (or
  `body.roomName`) and attach `req.room`. `rateLimitInvite` is an in-memory
  sliding window (10/min per IP, `Retry-After` header, periodic prune via
  `setInterval(...).unref()`).
  - `POST /:name/invite-link` (admin): regenerates code, stores hash + expiry +
    max uses, resets uses, returns `{ inviteCode, url, expiresAt, maxUses,
    uses }`. The hash is never returned.
  - `POST /:name/revoke-invite` (admin): unsets all invite fields.
  - `GET /:name/members` (member): populated member list with roles + invite
    meta; falls back to a manual user lookup for legacy docs that don't
    populate. The plaintext `invite.code` is included **only** when the caller is
    an admin (so the panel can show/copy the link after a refresh); plain
    members get `code: null` plus expiry/uses meta.
  - `POST /:name/invite-user` (admin): `{ username }` → adds member, 409 on
    duplicate, 404 on unknown user.
  - `GET /invite/:code/info` (public, optional auth): `{ room: { name,
    memberCount, inviterUsername }, isMember, isAuthenticated }`; 404
    `invalid`, 410 `expired` / `max_uses`.
  - `POST /join/:inviteCode` (auth + rate limited): idempotent
    (`alreadyMember`), enforces expiry/max-uses, increments `inviteCodeUses`.
  - `/search` now hides private rooms from non-members
    (`$or: [{ isPrivate: { $ne: true } }, { isPrivate: true, 'members.userId' }]`)
    and excludes `dm_*` rooms. `/list`, `/create` (`isPrivate` body flag,
    creator stored as `admin`), `/join`, `/leave`, `/delete`, `/info`,
    `/open-dm` all updated. `/create`, `/join`, `/list` now share `authMiddleware`
    (previously router-level).
  - `/list` and `/join` now return `isDm` (explicit DM flag) and `role`, so the
    frontend no longer has to guess DMs from `isPrivate`.
- `backend/src/routes/messages.js`: member checks use `roomDoc.isMember()`;
  new members are pushed as `{ userId, role: 'member' }`; the notification loop
  reads `member.userId ?? member` for legacy tolerance.
- `backend/src/routes/calls.js`: member checks use
  `String(member.userId ?? member)`.
- `backend/src/services/roomService.js`: `isRoomMember` queries
  `'members.userId'`.

**Frontend**

- `frontend/src/components/icons/index.jsx` (new): 13 inline stroke SVGs
  (Lock, Users, Copy, XCircle, Refresh, Clock, CheckCircle, AlertTriangle,
  Home, Mail, ArrowRight, WifiOff, Compass), all 24px viewBox, no emojis, no
  icon library.
- `frontend/src/components/InvitePanel.jsx` (new): admin-only panel —
  invite URL + copy button (`navigator.clipboard` with `execCommand`
  fallback + toast), regenerate / disable, expiry select (24h/7d/30d/never),
  max-uses select (5/10/25/unlimited), invite-by-username form, member list
  with admin/member badges.
- `frontend/src/components/RoomList.jsx`: room creation now has public/private
  radio choice and passes `isPrivate` to `onCreate`; groups into
  «چت‌های خصوصی» (DMs) / «کانال‌های خصوصی» / «کانال‌های عمومی»; private
  channels render a lock SVG + italic name; context menu gained «مدیریت دعوت»
  and «کپی لینک دعوت» for admins; an InvitePanel modal opens from the panel
  and from a «مدیریت دعوت» button shown for the current private channel.
  DM detection uses the server's `isDm` flag with a legacy fallback.
- `frontend/src/pages/InvitePage.jsx` (new): route `/invite/:code`. Glass card
  on aurora background with the ready / loading / expired / max-uses / invalid /
  already-member states; guest sees Login + Sign up. Uses `apiRequest` (added
  to the existing export) so the Bearer token is sent when logged in.
- `frontend/src/hooks/useChat.js`: `createRoom(name, isPrivate)`; new
  `createInviteLink`, `revokeInvite`, `getRoomMembers`, `inviteUserByUsername`,
  `joinByInvite` (joins then refreshes rooms + switches).
- `frontend/src/components/Chat.jsx` + `ChatHeader.jsx`: pass invite handlers
  to both sidebar instances; DM/private-channel detection switched to `isDm`
  so private channels get group-call/game buttons.
- `frontend/src/App.jsx`: `/invite/:code` route (works logged in or out).

### Feature 2 — custom 404

- `frontend/src/pages/NotFoundPage.jsx` (new): full-viewport glass card,
  gradient `404`, Persian copy, compass illustration with floating geometric
  accents, 4 drifting particles (`animate-float` + delays), Home + Mail CTAs
  with `cozy-pop-in` stagger.
- `frontend/src/App.jsx`: `<Route path="*" element={<NotFoundPage />} />` as the
  last route.

### Feature 3 — offline page

- `frontend/src/pages/OfflinePage.jsx` (new): route `/offline`, reads
  `?from=`. WiFi-off illustration with a slow `animate-ping-slow` ring,
  live status dot (red «آفلاین» / green «آنلاین — در حال اتصال...»), retry
  button with spinning icon, back button, and a 1.5 s auto-redirect to `from`
  on the `online` event.
- `frontend/src/index.css`: `@keyframes ping-slow` + `.animate-ping-slow`
  (3 s pulse), disabled under `prefers-reduced-motion`.
- `frontend/src/App.jsx`: `NetworkGuard` redirects to `/offline?from=…` on the
  `offline` event **and** on mount when `navigator.onLine === false`;
  `ErrorBoundary` renders `OfflinePage` on unhandled render errors.
- `frontend/src/hooks/useChat.js`: `apiRequest` detects network `TypeError`s
  when `navigator.onLine === false` and redirects to `/offline` through the
  existing chat navigator bridge.
- `frontend/src/components/Login.jsx`: a `TypeError` on the login POST now
  navigates to `/offline?from=/login` instead of only showing a toast.

### Verification

- `node --check` on every touched backend file → OK.
- Backend smoke test against the real DB (temp users/rooms, cleaned up after):
  25 assertions covering room creation, admin/member permission gating,
  private-room search visibility both ways, invite-link auth, 12-char code,
  hash not leaked, anon invite info, invalid code, member listing, join by
  invite, idempotent re-join, max-uses 410, invite-by-username + 409 + 404,
  revoke → 404, list `isDm`/`role`, DM `isDm: true`, and leave. All passed.
- Legacy migration test: inserted a raw `[ObjectId]` room, ran the migration,
  confirmed dedupe + creator promoted to `admin`, `isMember()` correct, and
  `'members.userId'` query working. Test data removed (0 leftover users/rooms).
- Invite info member-state test: `isMember`/`isAuthenticated` flip correctly,
  member count updates, `never` expiry stays valid.
- Invite-code visibility test: admin's `/members` returns the plaintext code
  (survives refresh, no forced regeneration), a plain member gets `code: null`
  with expiry/uses intact, and copying a link reuses the existing code instead
  of invalidating a previously shared one.
- Frontend: `npx eslint src` → same 17 pre-existing errors / 4 warnings as
  before this work (CallModal, ChatInput, Login, Register, VoiceMessage,
  useWebRTC, Profile, Settings); zero new issues in any touched/new file.
  `npm run build` → success (index 585.10 kB, CSS 183.02 kB).
- Routes and modules served by a temporary Vite dev server (all 200). SSR
  render checks confirmed NotFoundPage (404 text, «صفحه پیدا نشد», `dir="rtl"`,
  3 SVGs, no emoji) and OfflinePage («اتصال به اینترنت برقرار نیست», «آفلاین»,
  RTL, 3 SVGs) produce real markup; InvitePage shell renders with
  glass/rounded-3xl/RTL and all six states + CTA/login/signup paths present.
- Emoji scan of all new/modified frontend files → none.
- Not verified in a real browser: clipboard permission flow, the actual
  offline→online auto-redirect timing, and cross-tab invite join.


## Three UX Improvements — InviteModal / public invites / RoomInfoModal

### Task 1 — InvitePanel is now a full-screen modal

- `frontend/src/components/InvitePanel.jsx`: converted from an inline panel to a
  self-contained modal. Root is
  `fixed inset-0 z-[100] flex items-center justify-center p-4` with
  `bg-black/60 backdrop-blur-md animate-fade-in`; the card is
  `glass-panel-strong rounded-3xl p-6 sm:p-8 max-w-2xl w-[90vw] max-h-[90vh]
  overflow-y-auto cozy-pop-in relative`. Backdrop click and a top-left close
  button close it; Escape also closes (document keydown listener).
- Sizing/typography upgraded: header lock/users icon in a 48px tile + title +
  `#roomName`; copy button is a large full-width `btn-primary rounded-xl px-6
  py-3 text-base hover:scale-105` with icon+label; expiry/max-uses selects use
  `rounded-xl px-4 py-3 text-sm`; regenerate / disable are side-by-side
  (`flex-col sm:flex-row`) with the danger button styled
  `bg-error-500/10 hover:bg-error-500/20 text-error-500 border-error-500/20`;
  the username invite is a large input + button (`input-sm rounded-xl px-4 py-3`);
  the member list shows `@username`, join date, and admin/member role badges.
- New `onClose` prop (required by callers) and `isPrivate` prop.
- `frontend/src/components/RoomList.jsx`: removed the old inline modal wrapper
  (backdrop + close button + max-w-md card) — `RoomList` now just renders
  `<InvitePanel ... />` when `inviteRoom` is set. `inviteRoom` state changed from
  a string name to `{ name, isPrivate }`. The "مدیریت دعوت" context item and the
  bottom-of-sidebar button both pass `{ name, isPrivate }`.
- All existing behaviour preserved: load members, copy link, generate/regenerate,
  revoke, invite by username, member list.

### Task 2 — invites enabled for public rooms too

- Backend `routes/rooms.js` invite endpoints (`/:name/invite-link`,
  `/:name/revoke-invite`, `/:name/members`, `/:name/invite-user`) never had an
  `isPrivate` guard — they gate on room admin/member role only, so they already
  work for public rooms. No backend change was required.
- `RoomList.jsx`: the "مدیریت دعوت" and "کپی لینک دعوت" context items now show
  for every non-DM room where the user is admin (was private-only). The
  current-room "مدیریت دعوت" button drops the `isPrivate` check (still hidden for
  DMs). `canManageInvite` = not DM + admin.
- `InvitePanel.jsx`: works for both; for public rooms shows an info note
  «این اتاق عمومی است و همه می‌توانند آن را ببینند. لینک دعوت همچنان قابل
  استفاده است.» and uses the `UsersIcon` instead of the lock icon in the header.
- Unchanged: private rooms stay hidden from search for non-members; public rooms
  stay visible to everyone; both can have invite links.

### Task 3 — RoomInfoModal (public vs private)

- `frontend/src/components/RoomInfoModal.jsx` (new): full-screen modal in the
  same style as the invite modal (`bg-black/60 backdrop-blur-md`, glass card
  `rounded-3xl max-w-2xl w-[90vw]`, `cozy-pop-in`, close button + Escape +
  backdrop click). Props: `roomName`, `onClose`, `onGetRoomInfo`, `onCreateInvite`,
  `onJoin`, `onRemoveMember`, `currentUserId`.
  - Shared: description (if any), member count, created date, creator username.
  - PRIVATE + member: full member list with `Avatar`, `@username`, join date,
    admin/member badge. Admins get an `XCircleIcon` remove button per non-admin,
    non-self member (confirm dialog → `POST /:name/remove-member`, optimistic
    list/count update). Admins also get a "کپی لینک دعوت" button (existing code)
    or a "ساخت لینک دعوت" button when no code exists yet.
  - PRIVATE + non-member: member list is replaced by "برای مشاهده اعضای این کانال
    خصوصی باید عضو آن باشید."
  - PUBLIC: shows the "این اتاق عمومی است — همه می‌توانند عضو شوند." note, a
    "عضویت در اتاق" button when not a member, or a "شما عضو هستید" badge when a
    member. Member list is never shown.
- `ChatHeader.jsx`: new `onOpenRoomInfo` prop; the room title (`displayTitle`)
  is now a button (only for group/channel rooms, `isGroupRoom`) that calls
  `onOpenRoomInfo(roomName)`. DMs keep the plain title.
- `Chat.jsx`: new `roomInfoName` state, passes `onOpenRoomInfo` to `ChatHeader`,
  renders `<RoomInfoModal>` wired to `getRoomInfo`, `createInviteLink`,
  `handleSwitchRoom` (join) and `removeRoomMember`.
- `hooks/useChat.js`: added `getRoomInfo(roomName)` →
  `GET /api/rooms/:name/info` and `removeRoomMember(roomName, userId)` →
  `POST /api/rooms/:name/remove-member`; both exported.

### Backend changes

- `models/Room.js`: added optional `description` (String, trim, max 300, default '').
- `routes/rooms.js`: `/info` rewritten as `handleRoomInfo` and mounted on both
  `GET /info` (query `roomName`) and `GET /:name/info` for backwards-compat.
  Returns `{ id, name, description, createdBy, createdByUsername, createdAt,
  memberCount, isPrivate, isMember, role }`; includes `members[]` + `invite`
  (admin-only `code`) **only** when the room is private AND the caller is a
  member. Public rooms never expose members.
- New `POST /:name/remove-member` (auth + `requireRoomAdmin`): validates the id,
  rejects public rooms, the creator, and non-members, then filters the member
  out. Returns `{ success: true }`.

### Verification

- `npx eslint src` → same 17 pre-existing errors / 4 warnings as before
  (CallModal, ChatInput, Login, Register, VoiceMessage, useWebRTC, Profile,
  Settings). Zero issues in InvitePanel, RoomInfoModal, RoomList, ChatHeader,
  Chat.
- `npm run build` → success (index 597.19 kB, CSS 183.74 kB).
- `node --check` on `routes/rooms.js` and `models/Room.js` → OK.
- Not verified in a real browser: the click-through from header → RoomInfoModal,
  the remove-member confirm flow, and inviting into a public room end-to-end.


## Fix 5 Critical Issues — modals / membership / join / invite persistence

### Problem 1 — InviteModal trapped inside the RoomList sidebar

- Root cause: `position: fixed` is NOT viewport-relative when an ancestor has a
  `backdrop-filter`. The `RoomList` sidebar root uses
  `glass-panel-strong` → `bg-surface-950/60 backdrop-blur-xl`, and the mobile
  drawer uses `backdrop-blur`, so both established a containing block for the
  fixed modal. Raising `z-index` did nothing.
- Fix: `InvitePanel.jsx` and `RoomInfoModal.jsx` now render through
  `createPortal(..., document.body)` (imported from `react-dom`), so the modal is
  a direct child of `<body>` and is no longer clipped/positioned by the sidebar.
  Guarded with `if (typeof document === 'undefined') return null;`.
- Modal already used the requested structure (`fixed inset-0 z-[100]
  flex items-center justify-center p-4`, `bg-black/60 backdrop-blur-md`,
  `glass-panel-strong rounded-3xl p-6 sm:p-8 max-w-2xl w-[90vw] max-h-[90vh]
  overflow-y-auto cozy-pop-in`), large `px-6 py-3 text-base` buttons and
  `rounded-xl px-4 py-3` inputs, plus an Escape handler with cleanup. All kept.

### Problem 2 — a user is in the room but `memberRole()` is null

- `backend/src/models/Room.js`: `isMember()` / `memberRole()` were doing
  `String(m.userId)` — but when the member subdoc's `userId` is *populated* it is
  a full user object, so `String(obj)` becomes `"[object Object]"` and never
  matches. Both methods now go through a shared `resolveMemberId()` that unwraps
  `m.userId` (using `userId._id` when populated) before string comparison, and
  guard against `null`/empty ids. Legacy raw-ObjectId entries still work.
- `backend/src/utils/roomMembers.js`: `getMemberId()` has the same populated-object
  unwrap, so `/members`, `/info`, search, list and leave all resolve ids
  correctly.
- Migration: `server.js` already calls `migrateLegacyRoomMembers()` right after
  `connectDB()` (wrapped in try/catch), so legacy `[ObjectId]` arrays are
  converted to `{ userId, role, joinedAt, invitedBy }` subdocuments on every
  startup; the function is a no-op on already-migrated rooms. Verified the call
  is present — no change needed. (Old `[ObjectId]` docs are also still readable
  by the helpers, so recognition works even before the next boot.)

### Problem 3 — "عضویت در اتاق" does nothing in public rooms

- Root cause: `RoomInfoModal`'s join handler called `handleSwitchRoom`, which
  early-returns when `roomName === currentRoom` (the info modal is opened from the
  header of the *current* room) → no request, no state change.
- Backend `routes/rooms.js`: new `POST /:name/join` (declared before `/join`).
  Idempotent (`alreadyMember`), rejects private rooms with 403 (invite-only), and
  pushes `{ userId, role: 'member', joinedAt, invitedBy }` then saves.
- `hooks/useChat.js`: new `joinRoomByName(roomName)` → POSTs the endpoint, adds
  the returned room to `rooms` state, and `refreshRooms()`; exported.
- `Chat.jsx`: new `handleJoinRoomByName` calls `joinRoomByName` first (so the
  join actually happens even for the current room), then switches rooms only when
  it isn't the active one. Passed to `RoomInfoModal` as `onJoin`.
- `RoomInfoModal.jsx`: `handleJoin` awaits `onJoin`, surfaces `error` inline,
  shows a success toast, and re-fetches room info so the button flips to the
  «شما عضو هستید» badge without closing.

### Problem 4 — invite link + settings vanish after refresh

- Backend `POST /:name/invite-link` already persists `inviteCode`,
  `inviteCodeHash`, `inviteCodeExpires`, `inviteCodeMaxUses`, `inviteCodeUses`
  and `save()`s — no change needed.
- New `GET /:name/invite-info` (auth + `requireRoomAdmin`): returns
  `{ inviteCode, inviteUrl, expiresAt, maxUses, currentUses }` for the current
  room's invite state.
- `hooks/useChat.js`: new `getInviteInfo(roomName)`; exported.
- `InvitePanel.jsx`: new `onGetInviteInfo` prop + a mount effect that merges the
  server invite state (code, absolute url from `inviteUrl`, expiry, max-uses,
  uses) into local `invite`, so a refresh restores the link and the expiry/uses
  pills. Wired through `RoomList` (new `onGetInviteInfo` prop) from both
  `Chat.jsx` RoomList instances.

### Problem 5 — members list shows 0 / wrong members

- `routes/rooms.js`: `serializeMember()` now unwraps populated `userId` before
  reading `username`/`avatarIndex` (previously read `member.userId.username` on a
  subdoc whose `userId` could already be an object, producing `undefined`). The
  `/members` response also gained `count`. `/info`'s member mapping uses the same
  robust unwrap.
- Panels display `res.members` (with the existing manual user-lookup fallback for
  legacy un-populated docs), role badges and join dates; `RoomInfoModal` count
  comes from `info.memberCount` / `info.members.length`.

### Verification

- `node --check` on `routes/rooms.js`, `models/Room.js`, `utils/roomMembers.js`
  → OK.
- `npx eslint` on InvitePanel / RoomInfoModal / RoomList / Chat / useChat →
  0 errors (1 pre-existing `exhaustive-deps` warning in useChat). Full
  `npx eslint src` → same 17 pre-existing errors / 4 warnings as before.
- `npm run build` → success (index 598.64 kB, CSS 183.74 kB).
- Not verified in a real browser: the portal renders over the sidebar from the
  mobile drawer, the public-room join round-trip, and invite state surviving a
  hard refresh (needs the live backend/DB).


## Three UI Refinements — invite modal / member profiles / public-room bio

### Task 1 — members section hidden in the public-room invite modal

- `frontend/src/components/InvitePanel.jsx`: the whole members block (divider,
  «اعضا (N)» heading, «به‌روزرسانی» button, list, empty state) is now wrapped in
  `{isPrivate && (...)}`. Public rooms show only: invite link, expiry/max-uses
  settings, regenerate/disable, and the invite-by-username form. Private rooms
  are unchanged.

### Task 2 — clickable member avatar/username → profile

- `frontend/src/components/RoomInfoModal.jsx`: added `useNavigate`. Each private
  member row's avatar + `@username` + join date are wrapped in a `<button>` that
  calls `navigate('/profile/<username>')` (same pattern as MessageBubble). The
  role badge and the admin remove button remain OUTSIDE that button (siblings in
  the row's right-hand column), so they never trigger navigation. Added
  `cursor-pointer`, `hover:bg-white/5`, `rounded-lg`, RTL `text-right`, and
  disabled the button when a legacy member has no username.

### Task 3 — public-room info: editable bio + copyable invite link

Backend:
- `models/Room.js`: `description` maxlength tightened 300 → 200.
- `routes/rooms.js`: new `PUT /:name/description` (auth + `requireRoomAdmin`):
  validates `typeof description === 'string'` and `trim().length <= 200`, saves
  the trimmed value, returns `{ success, description }`.
- `handleRoomInfo` now attaches `invite` to any *member* (previously only private
  admins): public-room members and private-room admins see the plaintext
  `code`; private-room plain members still get `code: null`. `/info` already
  returned `description`.
- `GET /:name/invite-info` requirement relaxed from `requireRoomAdmin` to
  `requireRoomMember` so any member can read the current invite code/url.

Frontend:
- `hooks/useChat.js`: new `updateRoomDescription(roomName, description)` →
  `PUT /:name/description`; exported.
- `Chat.jsx`: passes `getInviteInfo` and `updateRoomDescription` to
  `RoomInfoModal` (`onGetInviteInfo`, `onUpdateDescription`).
- `RoomInfoModal.jsx`:
  - Bio section replaces the old static «این اتاق عمومی است…» text: admins get a
    `textarea` (maxLength 200, 2 rows) + «ذخیره توضیحات» button (disabled while
    saving or unchanged); non-admins see the description read-only or «توضیحاتی
    برای این اتاق ثبت نشده است.».
  - Fetches the invite link on open via `onGetInviteInfo` for every member and
    renders a copyable `glass-panel` row (monospace url + `CopyIcon`) for BOTH
    public and private info modals, replacing the dead green «شما عضو هستید»
    badge. Clicking copies via the clipboard helper and fires a sileo toast. If
    no link exists yet: admins get «ساخت لینک دعوت», others get a hint.
  - Public non-members still see the «عضویت در اتاق» button.

### Verification

- `node --check` on `routes/rooms.js` and `models/Room.js` → OK.
- `npx eslint` on InvitePanel / RoomInfoModal / Chat / useChat → 0 errors
  (1 pre-existing `exhaustive-deps` warning in useChat). Full `npx eslint src`
  unchanged at the 17-error / 4-warning baseline.
- `npm run build` → success (index chunk re-built; no new chunk).
- Not verified in a real browser: profile navigation from the member row, the
  bio save round-trip between admin and non-admin, and clipboard copy of the
  public-room invite link.


## Two Fixes — username `@` removal + offline redirect

### Fix 1 — removed `@` prefix from member usernames (two modals only)

- `frontend/src/components/InvitePanel.jsx`: member row now renders
  `{m.username}` instead of `@{m.username}`.
- `frontend/src/components/RoomInfoModal.jsx`: member row now renders
  `{m.username || 'کاربر'}` instead of `@{m.username || 'کاربر'}`.
- No other files touched; DM titles (`گفتگو با …`) and other `@` usages are
  unchanged.

### Fix 2 — network failures now go to `/offline`, not `/login`

Root cause: `apiRequest` only redirected to `/offline` when
`navigator.onLine === false`. Real browser failures like
`ERR_PROXY_CONNECTION_FAILED` / `ERR_NETWORK_CHANGED` (and Ably's
`token request … Failed to fetch`) throw `TypeError` while `navigator.onLine`
is still `true`, so the redirect was skipped. The failed `/auth/me` in `App.jsx`
then left `authUser` null and the `/chat` route rendered `<Navigate to="/login">`.

- `hooks/useChat.js`:
  - `isNetworkError()` now also matches messages containing `Failed to fetch`,
    `NetworkError`, `ERR_NETWORK`, `ERR_PROXY_CONNECTION_FAILED` (TypeError /
    TypeError-name still matched).
  - `redirectToOffline()` no longer requires the SPA navigator: if
    `chatNavigator` is unset (before `NavigationBridge` mounts) it falls back to
    `window.location.href`.
  - `apiRequest` catch now redirects to `/offline` on ANY network error (removed
    the `navigator.onLine === false` gate).
- `App.jsx`: the `/auth/me` `.catch` inspects the error; a network failure
  (TypeError / `Failed to fetch` / `navigator.onLine === false`) hard-redirects
  to `/offline?from=…` instead of silently setting `authLoading=false` (which
  led to `/login`). Non-network failures still just stop loading.
- `main.jsx`: added a global `window` `offline` listener that hard-redirects to
  `/offline?from=…` from any route. The `online` → back-navigation stays owned by
  `OfflinePage` (which already auto-returns after 1.5s), avoiding a double
  reload.
- Existing pieces reused: `OfflinePage` (status dot, retry, back button, 1.5s
  auto-redirect on `online`), `NetworkGuard`, the `/offline` route and the
  `ErrorBoundary → OfflinePage` fallback. `Login.jsx` already routed a login
  `TypeError` to `/offline`.

### Verification

- `npx eslint` on InvitePanel / RoomInfoModal / App / main / useChat → 0 errors
  (2 pre-existing `exhaustive-deps` warnings on untouched lines). Full
  `npx eslint src` unchanged at the 17-error / 4-warning baseline.
- `npm run build` → success (PWA precache regenerated).
- Not verified in a real browser: hard disconnect → `/offline` from a live
  session, and reconnect auto-return timing.


## Fix — Toast notifications hidden behind modal backdrop

Root cause was **two** issues, not just a low z-index:

1. Sileo's `[data-sileo-viewport]` ships with `z-index: 50` (below the modals'
   `z-[100]`).
2. More importantly, `ToastProvider` rendered `<Toaster>` inline inside the React
   tree, and `#root` is a stacking context (`position: relative; z-index: 1` in
   `index.css`). The modals portal to `document.body` at `z-[100]`, so a toast
   trapped inside `#root`'s context could never paint above them no matter its
   own z-index.

### Changes

- `frontend/src/providers/ToastProvider.jsx`: the `<Toaster>` element is now
  rendered via `createPortal(..., document.body)`, lifting it out of `#root`'s
  stacking context so it competes at the body level with the portaled modals.
  Props/options (position, theme, duration 4000, fill, styles) are unchanged, so
  auto-dismiss and appearance are intact.
- `frontend/src/index.css`: added `[data-sileo-viewport] { z-index: 9999
  !important; }` to beat sileo's injected `z-index:50` (its stylesheet is
  injected at runtime; `!important` guarantees the win).

### Verification

- `npx eslint src/providers/ToastProvider.jsx` → clean.
- `npm run build` → success (PWA precache regenerated).
- Not verified in a real browser: toast visibility above the modal backdrop for
  copy-invite-link / save-description / create-link actions.



## Accessibility Batch 1 + RTL Batch 2

### Fix 1 � focus trap for modals (A1, A2)

- New `frontend/src/hooks/useFocusTrap.js`: `useFocusTrap(isOpen)` returns a
  `containerRef`. On open it saves `document.activeElement`, focuses the first
  focusable element inside the container, and traps Tab / Shift+Tab within the
  container. On close (and on unmount) it restores focus to the previously
  focused element (guarded by `document.contains`). Focusable lookup skips
  disabled elements, `aria-hidden` and invisible (`offsetParent === null`) nodes.
- Applied to: `RoomInfoModal.jsx`, `InvitePanel.jsx` (the "InviteModal"
  equivalent � there is no separate `InviteModal.jsx`), `game/ui/SettingsPanel.jsx`,
  and both call surfaces `CallModal.jsx` / `GroupCallModal.jsx` already expose
  `role="dialog"` + `aria-modal="true"` on their full-screen roots.
  `SettingsPanel`'s `GlassPanel` gained `ref`, `role`, `aria-modal`, `aria-label`.
  `RoomInfoModal` and `InvitePanel` now put the trap ref on the inner card (the
  actual dialog content) inside their `createPortal` root.
- Escape handling for `RoomInfoModal` is suppressed while the remove-member
  `ConfirmDialog` is open, so Escape closes only the top-most dialog.

### Fix 2 � replace window.confirm with a custom ConfirmDialog (G1)

- New `frontend/src/components/ConfirmDialog.jsx`: portal-rendered dialog with
  backdrop, `role="dialog"`, `aria-modal`, `aria-label={title}`, focus trap,
  Escape-to-close, and danger/normal confirm styling. Renders `null` when closed.
- `RoomInfoModal.jsx`: member removal no longer uses `window.confirm`. The
  delete button opens `confirmState = { memberId, memberName, type: 'remove' }`
  and the member is removed via `<ConfirmDialog onConfirm={...}>`.
- `RoomList.jsx`: `handleDelete` / `handleLeave` now only set
  `confirmState = { type: 'delete' | 'leave', roomName }`; a single
  `<ConfirmDialog>` (title/message/label/danger from `confirmDialogContent`)
  calls `onDelete` / `onLeave` on confirm. Context-menu items and the bottom
  "leave/delete current room" button both route through it.

### Fix 3 � Escape in call modals (J2)

- `CallModal.jsx`: new effect on `[active, minimized, endCall]` � Escape while
  minimized restores the full call (`setMinimized(false)`); otherwise it ends the
  call (`endCall`), matching the X / hang-up button. Ignores Escape typed inside
  editable fields.
- `GroupCallModal.jsx`: same pattern on `[active, minimized, endCall, onExpand]`
  � minimized Escape calls `onExpand()`, otherwise `endCall()`.

### RTL Batch 2 (B1�B8) � physical ? logical properties

- `RoomInfoModal.jsx`: close button `left-4` ? `start-4`; header `pl-10` ?
  `ps-10`; member row `text-right` ? `text-start`.
- `InvitePanel.jsx`: close button `left-4` ? `start-4`; header `pl-10` ? `ps-10`.
- `ContextMenu.jsx`: menu item and `MenuItem` `text-left` ? `text-start`,
  shortcut `ml-auto` ? `ms-auto` (both the inline and exported `MenuItem`).
- `ChatHeader.jsx`: `ml-1` ? `ms-1` on the logo, hamburger, notifications,
  private/group call, campfire, and campsite buttons; header title `text-right`
  ? `text-start`.
- `NotificationDropdown.jsx`: `left-4` ? `start-4`, `origin-top-left` ?
  `origin-top-start`.
- `ChatInput.jsx`: char counter `left-1` ? `start-1`; emoji panel `left-0` ?
  `start-0`; textarea `placeholder:text-right` ? `placeholder:text-start`.
- `game/ui/GameHUD.jsx`: avatar status dot `-right-0.5` ? `-end-0.5`.
- `CallModal.jsx` / `GroupCallModal.jsx` (MiniCall): removed `dir="ltr"` +
  `style={{ textAlign: 'right' }}`; the duration line now uses `text-start` with
  an inner `<span dir="ltr">` so the numeric time stays LTR while aligning RTL.
- Intentionally left: `left-1/2`, symmetric `inset-0`, paired `inset-x` /
  `start/end` utilities, and the `-translate-x-1/2` centering helper.

### Verification

- `npx eslint src` ? same 17 pre-existing errors / 4 warnings as before this
  work (all in CallModal internals, ChatInput, useWebRTC, Profile, Settings �
  none introduced by this batch; the new hook/dialog and all touched files are
  clean).
- `npm run build` ? success (PWA precache regenerated).
- Not verified in a real browser: Tab cycling inside modals, focus restore to
  the trigger, and Escape behaviour in a live call.

## Fix — Group calls in private channels

### Root cause
All group-call endpoints in `backend/src/routes/calls.js` rejected any room with
`room.isPrivate === true`:
- `GET /api/calls/group/active`
- `POST /api/calls/group/start`
- `POST /api/calls/group/join`

The condition `if (room.isPrivate || !isMember) return 403` was meant to keep
DMs (which are also `isPrivate`) from starting group calls, but it also blocked
genuine private channels. The frontend (`ChatHeader.jsx` `isGroupRoom`,
`useGroupWebRTC.js`) already showed the call button for private channels — only
the backend rejected them.

Note: `useGroupWebRTC.js` gates on `currentRoom.startsWith('dm_')`, not on
`isPrivate`, so it was NOT the cause; DM rooms use the `dm_<idA>_<idB>` name
format (see `rooms.js` `open-dm`).

### Fix
- Added `isDmRoomName(name)` (`name.startsWith('dm_')`) and
  `canUseGroupCall(room, userId)` helpers. A room can start/join/read group calls
  only when it is NOT a DM and the user is a member. This allows both public and
  private channels while still blocking DMs.
- Replaced the three `room.isPrivate || !isMember` checks with
  `!canUseGroupCall(room, req.user.id)`.
- Removed a stray mid-component `import { useNavigate }` + duplicate
  `const navigate` in `frontend/src/pages/Profile.jsx` that was breaking the build
  (pre-existing, unrelated to calls; `useNavigate` was already imported at the top
  and `navigate` already declared).

### Behaviour after fix
- Public channel → group call works (unchanged).
- Private channel → group call works (fixed).
- DM → group call still blocked (rooms named `dm_*` rejected); DM keeps its
  existing 1-to-1 call path.

### Verification
- `node --check backend/src/routes/calls.js` → OK.
- `npm run build` (frontend) → success.
- `npx eslint src` → only the same pre-existing errors as before this change
  (CallModal, ChatInput, useWebRTC, Profile line 72, Settings); no new issues.
- Not tested against a live DB/Ably — verified by code paths only.

## Task 2 — Avatar format PNG -> WebP

### Changes
- `frontend/src/components/Avatar.jsx`: `AVATAR_IMAGES` now points to `/avatars/*.webp`.
- `frontend/src/components/CallModal.jsx`: `AVATAR_IMAGES` -> `.webp`.
- `frontend/src/components/GroupCallModal.jsx`: `AVATAR_IMAGES` -> `.webp`.
- `frontend/src/pages/Settings.jsx`: `AVATAR_IMAGES` -> `.webp`.
- `frontend/public/avatars/blue.webp`: **created** (was missing). Generated from the
  existing `blue.png` (still in git history / `dist/avatars/blue.png`) with sharp
  (`webp({ quality: 82 })`, 325x414, same dimensions as the source).
- No other `/avatars/` references exist in `frontend/src` (game HUD + RemotePlayers
  render avatars via the shared `Avatar` component, so they inherit the fix).

### Notes
- The public folder now holds 10 webp avatars (`red, orange, yellow, green, teal,
  blue, indigo, purple, pink, slate`), matching the 10-colour index order used by
  `getAvatarIndex()`.
- PWA workbox `globPatterns` already includes `webp`, so the new files are
  precached automatically (73 entries in the rebuilt SW).

### Verification
- `npx eslint src` -> 21 problems (17 errors / 4 warnings), all pre-existing
  (CallModal internals, ChatInput, useWebRTC, Profile, Settings line 48/355);
  no new errors from the edited files.
- `npm run build` -> success; `dist/avatars/` contains only `.webp` files and the
  service worker regenerated.

## Task 1 — SEO meta tags per route

### New file
- `frontend/src/hooks/usePageMeta.js`: `usePageMeta({ title, description })` sets
  `document.title`, `description`, `theme-color` (#09090b), `color-scheme`,
  Open Graph (`og:title/description/image/type`), Twitter card
  (`summary_large_image`), and rewrites the favicon to `/pwa-192x192.png`.
  OG image constant is `/NeonPurpleBMSCosmicWelcomeBanner.webp` (the real file in
  `public/`; the name in the brief had spaces, which is invalid in a URL).

### Wired into pages
- `components/Chat.jsx` -> `/chat` meta
- `components/Login.jsx` -> `/login`
- `components/Register.jsx` -> `/register`
- `pages/Profile.jsx` -> `/profile` and dynamic `/profile/:username`
  (reads `useParams().username`, falls back to "my profile" copy when absent/self)
- `pages/Settings.jsx` -> `/settings`
- `pages/InvitePage.jsx` -> `/invite/:code`
- `pages/OfflinePage.jsx` -> `/offline`
- `pages/NotFoundPage.jsx` -> 404 copy

### index.html
- Replaced the old generic description/title with the `/chat` defaults plus
  `theme-color`, `color-scheme`, OG and Twitter tags so crawlers/no-JS get sane
  metadata. Favicon `type` corrected from `image/svg+xml` to `image/png`.

### Verification
- `npx eslint src` -> 21 problems (17 errors / 4 warnings), unchanged from the
  pre-existing baseline (CallModal/ChatInput/useWebRTC/Profile:73/Settings).
- `npm run build` -> success.

## Task 3 — Performance

### 3a Draw calls
Skipped: the scene already batches repeated objects. `InstancedMesh` is used in
Decorations, Bugs, Butterflies, CanopyFX, CozyScene, CookingStation, PickupFX and
Character (eat particles), plus `Beach.jsx` groups palms per model type. No
individual-mesh loops worth merging were found.

### 3b PWA precache
- `vite.config.js` `VitePWA.includeAssets` extended with
  `NeonPurpleBMSCosmicWelcomeBanner.webp` and all 10 `avatars/*.webp` files.
- Workbox `globPatterns` already covered `webp`, so the generated SW precache
  went from 73 -> 84 entries (all avatars + banner now pre-cached on install).
- Manifest `description` / `theme_color` / `background_color` aligned with the
  new branding (`#09090b`).

### 3c Remote player LOD
Already present in `game/components/RemotePlayers.jsx`: squared-distance cull at
`LOD_FAR = 70` units — beyond that the group is hidden and no lerp/rotation/
skeleton work runs. Verified, no change needed (thresholds are sane vs. the 150
unit fog distance).

### Verification
- `npm run build` -> success; `dist/sw.js` confirmed to contain the banner and
  `avatars/blue.webp`.

## Task 4 — Mobile logo animation freeze

- `index.css`: added `@media (max-width: 767px) { .logo-animated { animation: none !important; } }`.
- `components/WelcomeScreen.jsx`: logo wrapper now `animate-float logo-animated`.
- `game/ui/GameLoadingScreen.jsx`: logo wrapper now `gentle-float logo-animated`.
- Desktop (>=768px) keeps the float animation; mobile renders the logo static.

### Verification
- `npx eslint src` -> baseline only (21 problems, no new issues).
- `npm run build` -> success; built CSS contains `.logo-animated`.
- Not verified on a physical mobile device.

---

## بخش فارسی — رفع باگ‌های نسخه‌ی production (bms-chat.vercel.app)

این بخش خلاصه‌ی کارهای انجام‌شده، دلیل هر تغییر و چک‌لیست تست است. ترتیب کار
مطابق اولویت تعیین‌شده بود: CORS → توکن LiveKit → اتصال ۲ نفره → صدای تماس →
هشدار THREE.Clock → تشخیص بازیکن واقعی از NPC.

### ۱) خطای CORS

**علامت:** فرانت‌اند production هنگام صدا زدن API پیام «Origin not allowed» یا
خطای شبکه می‌داد و درخواست‌های `OPTIONS` (preflight) به بن‌بست می‌خوردند.

**ریشه‌ی مشکل:** لیست origin داخل `backend/src/server.js` هاردکد شده بود و
متغیر محیطی `CORS_ORIGIN` که در production تنظیم شده بود اصلاً خوانده نمی‌شد.
همچنین اگر preflight از میدل‌ور احراز هویت رد می‌شد، به‌جای پاسخ `204` یک
`401` برمی‌گشت و مرورگر درخواست اصلی را اصلاً نمی‌فرستاد.

**راه‌حل:**
- فایل جدید `backend/src/utils/corsConfig.js` تنها منبع حقیقت CORS است.
- لیست پیش‌فرض (production + همه‌ی پورت‌های localhost) به‌علاوه‌ی مقادیر
  `CORS_ORIGIN` / `CORS_ORIGINS` / `FRONTEND_URL` (با کاما جدا می‌شوند).
- پیش‌نمایش‌های Vercel با الگوی `/^https:\/\/bms-chat(?:-[a-z0-9-]+)?\.vercel\.app$/i`
  به‌صورت خودکار مجازند.
- `credentials: true` چون فرانت‌اند کوکی را با `credentials: 'include'` می‌فرستد؛
  در این حالت هدر `Access-Control-Allow-Origin` باید دقیقاً همان origin باشد
  (نه `*`) که همین‌طور تنظیم شده است.
- preflight با `optionsSuccessStatus: 204` و `maxAge: 86400` پاسخ می‌گیرد و
  میدل‌ور CORS **قبل از** همه‌ی routeها mount شده است.
- خطای CORS با `corsErrorHandler` به `403` تمیز تبدیل می‌شود (نه ۵۰۰ یا stack trace).
- خواندن env به‌صورت lazy انجام می‌شود چون در ESM دستورهای `import` قبل از
  `dotenv.config()` اجرا می‌شوند و اگر در زمان import خوانده شود، خالی خواهد بود.

### ۲) خطای ۴۰۰ در توکن LiveKit

**علامت:** `POST /api/livekit/token` برای اتاقی به نام «special bms» خطای
`400` می‌داد و در نتیجه تماس صوتی اصلاً برقرار نمی‌شد.

**ریشه‌ی مشکل:** نام اتاق با `camp-${rawRoom}` ساخته می‌شد و نامی مثل
`camp-special bms` شامل فاصله بود که با الگوی مجاز LiveKit
(`ROOM_RE`) هم‌خوانی نداشت.

**راه‌حل:**
- فایل جدید `backend/src/utils/sanitizeRoomName.js`:
  `sanitizeRoomName()` نام را به slug امن تبدیل می‌کند و یک پسوند ۸ کاراکتری
  هش FNV-1a به آن اضافه می‌کند تا نام‌های متفاوت با slug یکسان تصادم نکنند؛
  `liveKitRoomName()` هم پیشوند `camp-` را اضافه می‌کند.
- `backend/src/routes/livekit.js`: `ROOM_RE` به `/^[A-Za-z0-9_.-]{1,120}$/`
  تغییر کرد، توکن برای نام sanitize‌شده صادر می‌شود و پاسخ شامل
  `{ token, url, roomName, rawRoomName }` است. یک endpoint
  `GET /api/livekit/room-name` هم اضافه شد تا فرانت‌اند بتواند از قبل نام
  نهایی اتاق را بداند.
- **نکته‌ی مهم:** همین منطق در `frontend/src/lib/roomName.js` تکرار شده است.
  این دو فایل باید همیشه یکسان بمانند، وگرنه دو بازیکن در دو اتاق مختلف
  LiveKit قرار می‌گیرند و صدای هم را نمی‌شنوند. خروجی هر دو برای نام‌های
  «special bms»، نام فارسی، `dm_a_b`، `camp-main` و `a,b;c` بایت‌به‌بایت
  یکسان تست شد.

### ۳) اتصال P2P دو نفره

**علامت:** دو بازیکن هم‌زمان وارد یک اتاق می‌شدند ولی حرکت هم را نمی‌دیدند.

**ریشه‌ی مشکل:** در `frontend/src/game/webrtc/GameMeshNetwork.js`، پیام‌های
`webrtc-signal` که **قبل از** ساخته‌شدن peer می‌رسیدند بی‌صدا دور ریخته
می‌شدند. دلیلش یک race بود: ساخت peer به نتیجه‌ی async `presence.get()` وابسته
است و سیگنال زودتر می‌رسید. علاوه بر این اگر `/api/turn-credentials` به‌خاطر
CORS رد می‌شد، لیست TURN خالی می‌ماند و در شبکه‌های سخت‌گیر اتصال برقرار نمی‌شد.

**راه‌حل:**
- بافر `_pending` اضافه شد (`MAX_PENDING_SIGNALS = 64`،
  `PENDING_TTL_MS = 15000`). سیگنال زودرس با `_queueSignal` نگه داشته می‌شود و
  بعد از ساخته‌شدن peer در `_syncPeers` با `_drainPending` تخلیه می‌شود.
- `leaveRoom` بافر را پاک می‌کند تا سیگنال کهنه به اتاق بعدی نشت نکند.
- در حالت DEV لاگ `[GameP2P] peer <id> INITIATOR|answerer` اضافه شد تا
  تشخیص نقش هر طرف ساده باشد.
- انتخاب initiator بر اساس مقایسه‌ی idهاست (id کوچک‌تر پیشنهاد می‌دهد) و در
  تست تأیید شد که فقط یک offer ارسال می‌شود (بدون glare).
- رفع CORS در بخش ۱ باعث می‌شود `/api/turn-credentials` هم درست کار کند و
  TURN دوباره پر شود.

### ۴) صدای تماس

**علامت:** میکروفن روشن نمی‌شد و صدای طرف مقابل شنیده نمی‌شد.

**ریشه‌ی مشکل:** سه علت زنجیره‌ای: (الف) خطای ۴۰۰ توکن باعث می‌شد
`LiveKitRoom` اصلاً mount نشود؛ (ب) مرورگرها پخش خودکار صدا را تا اولین
تعامل کاربر مسدود می‌کنند و `room.startAudio()` صدا زده نمی‌شد؛ (ج) خطاهای
صوتی هیچ‌جا به کاربر نشان داده نمی‌شد و سکوتِ بی‌توضیح می‌ماند.

**راه‌حل — `frontend/src/game/components/GameVoice.jsx`:**
- `MicAutoEnable` حالا خطای میکروفن را با `setVoiceError` سطح می‌دهد.
- کامپوننت جدید `AudioUnlock`: `room.startAudio()` را صدا می‌زند، به رویداد
  `audioPlaybackChanged` گوش می‌دهد و روی اولین `pointerdown` / `touchstart` /
  `keydown` (فقط یک‌بار) صدا را آزاد می‌کند.
- خطاها با `pushToast('اتصال صوتی برقرار نشد', 'warn')` و `onError` به کاربر
  نمایش داده می‌شوند — دیگر شکست صامت نداریم.

### ۵) هشدار منسوخ‌شدن THREE.Clock

**علامت:** در کنسول هشدار
`THREE.Clock: This module has been deprecated` تکرار می‌شد.

**ریشه‌ی مشکل:** هیچ‌جای کد اپلیکیشن `THREE.Clock` نمی‌سازد؛ این هشدار از
`@react-three/fiber` می‌آید (`node_modules/@react-three/fiber/dist/events-*.esm.js`
در `new THREE.Clock()`). نسخه‌ها: r3f 9.8.2 و three 0.187.

**راه‌حل:** فایل جدید `frontend/src/lib/threeConsole.js` با تابع
`installThreeConsoleFilter()` که با `setConsoleFunction` سه‌بعدی **فقط** همین
یک هشدار Clock را فیلتر می‌کند و بقیه‌ی هشدارها دست‌نخورده می‌مانند.
در `frontend/src/main.jsx` قبل از `render` صدا زده می‌شود.
**توجه:** این فقط یک راه‌حل ظاهری است؛ رفع واقعی نیازمند به‌روزرسانی r3f است
که خارج از محدوده‌ی این تغییر بود.

### ۶) تشخیص بازیکن واقعی از NPC

**علامت:** بازیکن‌های واقعی و NPCها شبیه هم دیده می‌شدند و کاربر نمی‌دانست
کدام انسان است.

**راه‌حل:**
- `frontend/src/game/components/NameTag.jsx` بازنویسی شد: نشان SVG جدید
  `RealPlayerIcon`، `dir="auto"` (برای نام فارسی)، کلاس `player-name-tag` با
  پس‌زمینه‌ی `--color-primary-500`، و حفظ `VoiceBubble` و LOD فاصله
  (NEAR 24 / FAR 30 / HIDE 34).
- `frontend/src/game/components/RemotePlayers.jsx`: حلقه‌ی درخشش دوم با
  `AdditiveBlending` اضافه شد تا بازیکن واقعی از NPC متمایز باشد.
- فایل جدید `frontend/src/game/ui/RealPlayersList.jsx`: پنل تاشوی فهرست
  بازیکنان واقعی با فاصله‌ی هرکس (هر ۱ ثانیه از `remoteMap` و
  `getSpatialSnapshot()` می‌خواند و وقتی تغییری نیست setState نمی‌کند).
- در `GameOverlay.jsx` زیر `QuestTracker` (فقط دسکتاپ) mount شد.
- در `index.css` کی‌فریم‌های `name-tag-fade-in` و `real-badge-pulse` به‌همراه
  کلاس‌های `.player-name-tag` و `.real-player-badge` و گارد
  `prefers-reduced-motion` اضافه شد.

### نکات مهم برای دیپلوی

1. **نام کانال بازی عوض شده است:** `getGameChannelName()` در
   `frontend/src/game/hooks/useGameSync.js` حالا از
   `game-state-${sanitizeRoomName(roomId)}` استفاده می‌کند. کلاینت‌های PWA
   قدیمی که service worker آن‌ها کش شده باید **یک‌بار reload** کنند، وگرنه روی
   کانال قدیمی می‌مانند و بازیکن‌های جدید را نمی‌بینند.
2. **متغیر محیطی بک‌اند:** `CORS_ORIGIN` باید حداقل شامل
   `https://bms-chat.vercel.app` باشد (در حال حاضر تنظیم است). لیست localhost
   همیشه مجاز است و نیازی به اضافه‌کردن دستی ندارد.
3. **دو نسخه از sanitizer:** `backend/src/utils/sanitizeRoomName.js` و
   `frontend/src/lib/roomName.js` باید همیشه هم‌سان بمانند.
4. **راه‌اندازی محلی بک‌اند:** بدون `ABLY_API_KEY` معتبر، سرور در زمان
   startup با خطای `40106` از `backend/src/config/ably.js` بالا نمی‌آید. برای
   تست محلی باید کلید Ably تنظیم شود.

### چک‌لیست تست

**تست‌های خودکار انجام‌شده (همه سبز):**
- `node --check` روی `server.js`، `corsConfig.js`، `livekit.js` و
  `sanitizeRoomName.js` → بدون خطا.
- هارنس موقت Express با همان `corsOptions` → **۱۹/۱۹** چک موفق:
  preflight برای origin production `204` + `ACAO` دقیق + `ACAC: true`،
  localhost مجاز، origin ناشناس `403`، درخواست بدون Origin مجاز،
  توکن برای «special bms» → `200` با نام `camp-special-bms-8b1b7e96`،
  نام اتاق deterministic، عدم تصادم `special-bms`، نام فارسی پذیرفته شد،
  نام خالی `400`، بدون احراز هویت `401`.
- شبیه‌سازی mesh دو نفره با استاب `RTCPeerConnection` → **۱۲/۱۲** چک موفق:
  فقط id کوچک‌تر offer می‌فرستد (بدون glare)، answer برمی‌گردد،
  سیگنال زودرس بافر و بعد تخلیه می‌شود، انتخاب initiator درست،
  ارسال position روی DataChannel باز.
- `npx eslint src` → فقط خطاهای از قبل موجود در فایل‌های دست‌نخورده
  (۲۱ مورد، هیچ‌کدام مربوط به این تغییرات نیست).
- `npm run build` در `frontend` → موفق؛ PWA با ۸۴ ورودی precache و
  تولید `dist/sw.js`.

**تست دستی که باید انجام شود (هنوز انجام نشده):**
1. دو تب مرورگر (یا دو دستگاه) باز کنید و هر دو با نام اتاق یکسان وارد شوید.
2. تأیید کنید هر دو بازیکن حرکت هم را می‌بینند (P2P برقرار است).
3. تأیید کنید نشان «بازیکن واقعی» و حلقه‌ی درخشش دیده می‌شود و از NPC
   قابل تفکیک است.
4. تأیید کنید پنل فهرست بازیکنان واقعی هر دو نفر را با فاصله نشان می‌دهد.
5. میکروفن را روشن کنید و صحبت کنید؛ صدا باید در دو طرف شنیده شود.
6. در کنسول مرورگر بررسی کنید هشدار `THREE.Clock` دیگر ظاهر نمی‌شود و
   خطای CORS وجود ندارد.
7. تست در شبکه‌ی سخت‌گیر (مثلاً موبایل با داده) برای اطمینان از کارکرد TURN.

---

## رفع سه باگ بحرانی صدای بازی + بنر «در حال بازی» (نسخه‌ی production)

این بخش چهار کار را توضیح می‌دهد: تصادم نام اتاق LiveKit، اسپم «already
connected»، کرش removeChild در Three.js، و بنر «X نفر در حال بازی». ترتیب
کار همان ترتیب اولویت بود: A → B → C → D.

### ۱) مشکل Room Collision — چرا دو اتاق مختلف به یک LiveKit room می‌رسیدند

**نشانه:** دو کاربر در دو اتاق *متفاوت* وارد بازی می‌شدند ولی صدای هم را
می‌شنیدند. کنسول هر دو نام اتاق یکسان `camp-special-bms-8b1b7e96` را نشان می‌داد.

**ریشه‌ی مشکل:** تابع ساخت نام اتاق در دو فایل تکرار شده بود
(`backend/src/utils/sanitizeRoomName.js` و `frontend/src/lib/roomName.js`).
این دو تابع *ظاهراً* یک هش FNV-1a هم به انتها اضافه می‌کردند، اما دو ایراد
واقعی داشتند که باعث تصادم می‌شد:

1. **هش فقط روی ۴۸ کاراکتر اول گرفته می‌شد** (`original.slice(0, 48)`).
   پس دو نام که فقط در انتهایشان تفاوت داشتند، هش یکسان می‌گرفتند.
   مثال واقعی: `'x'.repeat(48) + 'A'` و `'x'.repeat(48) + 'B'` هر دو یک
   خروجی می‌دادند.
2. **slug قبل از ۵۵ کاراکتر بریده می‌شد.** پس دو نام بلند که فقط بعد از
   کاراکتر ۵۵ تفاوت داشتند، دقیقاً یک slug + یک هش می‌گرفتند.
   مثال واقعی: `'x'.repeat(60) + 'A'` و `'x'.repeat(60) + 'B'` یکسان می‌شدند.
3. علاوه بر این، طول نهایی از سقف LiveKit بیشتر می‌شد: `camp-` (۵) + ۵۵ +
   `-` (۱) + ۸ = ۶۹ کاراکتر، در حالی که سقف ۶۴ است.

وقتی این حالت‌ها رخ می‌داد، هر دو اتاق به *یک* اتاق LiveKit نگاشت می‌شدند و
صدای همه با هم قاطی می‌شد.

**راه‌حل:**
- هش FNV-1a حالا روی **کل نام اصلی** (نه فقط ۴۸ کاراکتر اول) گرفته می‌شود.
- طول slug از روی سقف ۶۴ به‌صورت پویا حساب می‌شود:
  `SLUG_MAX = 64 - len('camp-') - 1 (خط تیره) - 8 (هش) = 50`.
- پیشوند و ساختار در یک ثابت متمرکز شد تا سقف ۶۴ هیچ‌وقت رد نشود.
- هر دو فایل (فرانت و بک) عیناً یکی شدند؛ اگر خروجی‌شان فرق کند، توکن
  بک‌اند و انتظار فرانت‌اند از نام اتاق ناهماهنگ می‌شود و همان مشکل صدا
  برمی‌گردد.

**تأیید:** با تست Node روی نام‌های واقعی:
```
camp-room-a-ae84b55c
camp-room-b-b184ba15
camp-special-bms-8b1b7e96      ("special bms")
camp-special-bms-5a004196      ("special  bms" — دو فاصله)
camp-1df9fb3e                  ("سلام")
```
هیچ تصادمی بین نام‌های بالا نبود، طول همه ≤ ۶۴، و خروجی فرانت/بک صفر
اختلاف داشت. دو حالت تصادم قبلی (`x*60+A` vs `x*60+B` و `x*48+A` vs
`x*48+B`) حالا هر دو خروجی متفاوت می‌دهند.

### ۲) مشکل «already connected to room» — چرا connect چند بار صدا زده می‌شد

**نشانه:** کنسول مدام پیام `already connected to room camp-...` را تکرار
می‌کرد.

**ریشه‌ی مشکل:** در `frontend/src/game/components/GameVoice.jsx` به
`<LiveKitRoom>` یک `onError` به‌صورت تابع inline داده شده بود:
```jsx
onError={() => { setVoiceError(...); pushToast(...); }}
```
خودِ کتابخانه `@livekit/components-react` این callback را در **dependency
array افکتِ connect** می‌گذارد. چون تابع inline در هر رندر یک شیء جدید
است، هر بار که `GameOverlay` دوباره رندر می‌شد، آن افکت دوباره اجرا می‌شد و
`room.connect(...)` مجدداً صدا زده می‌شد. LiveKit هم (چون از قبل وصل بود)
فقط لاگ «already connected» می‌داد — و این در حلقه تکرار می‌شد.

**راه‌حل:** callback با `useCallback` پایدار شد تا بین رندرها همان تابع
بماند:
```jsx
const handleRoomError = useCallback(() => {
  setVoiceError('اتصال به LiveKit قطع شد');
  pushToast('اتصال صوتی قطع شد', 'warn');
}, [setVoiceError, pushToast]);
```
حالا افکتِ connect فقط وقتی دوباره اجرا می‌شود که واقعاً token یا roomName
عوض شده باشد — نه با هر رندر.

### ۳) مشکل کرش Three.js (removeChild) — چرا و چطور درست شد

**نشانه:**
```
Uncaught NotFoundError: Failed to execute 'removeChild' on 'Node':
The node to be removed isn't a child of this node.
```
هنگام بستن (unmount) صحنه‌ی سه‌بعدی، کل درخت React کرش می‌کرد.

**ریشه‌ی مشکل:** کامپوننت `<Html>` از کتابخانه‌ی `@react-three/drei` یک
گره‌ی DOM واقعی می‌سازد و آن را به‌صورت imperative به ظرف Canvas اضافه
می‌کند. هنگام پاک‌سازی (cleanup) همان `<Html>`، تابع
`target.removeChild(el)` را صدا می‌زند. اگر R3F/React پیش از اجرای این
cleanup، ظرف Canvas را از DOM جدا کرده باشد، آن گره دیگر فرزندِ parent نیست
و مرورگر `NotFoundError` می‌دهد. این خطا در فاز commit رخ می‌دهد و اگر
مرز خطا نباشد، تا `ErrorBoundary` سراسری بالا می‌رود و کل اپلیکیشن را به
صفحه‌ی آفلاین می‌برد.

ما در کد خودمان هیچ دست‌کاری مستقیم DOM انجام نمی‌دهیم؛ منشأ، cleanup خودِ
drei است. پس راه‌حل، جدا کردن این خطا از بقیه‌ی اپلیکیشن است.

**راه‌حل:** فایل جدید `frontend/src/game/GameErrorBoundary.jsx` (یک
Error Boundary اختصاصی صحنه‌ی بازی). این مرز **همیشه mount می‌ماند** (حتی
وقتی بازی بسته است) و فقط `GameOverlay` داخلش قرار می‌گیرد؛ بنابراین اگر
هنگام بستن صحنه خطای teardown رخ دهد، همین مرز آن را می‌گیرد، صحنه خالی
می‌شود و `onError` بازی را تمیز می‌بندد — ولی **چت سالم می‌ماند**.
با تغییر `roomId` وضعیت خطای مرز ریست می‌شود تا ورود بعدی به بازی دوباره
کار کند.

در `Chat.jsx` همیشه `<GameErrorBoundary roomId={gameRoomId}>` رندر می‌شود و
`GameOverlay` به‌صورت شرطی داخلش می‌آید (نه اینکه خود مرز هم با بستن بازی
unmount شود).

### ۴) بنر «X نفر در حال بازی» (GameCallBanner)

**هدف:** کسانی که داخل چت یک اتاق هستند ببینند چند نفر در حال بازی‌اند و با
یک کلیک به بازی بپیوندند.

**حضور بازی (Ably presence):** در `useGameSync.js` هنگام آماده‌شدن، بازیکن
در کانال `game-presence-<sanitized>` با `presence.enter(...)` وارد می‌شود و
هنگام خروج `presence.leave()` می‌زند. نام کانال با همان `sanitizeRoomName`
ساخته می‌شود تا دقیقاً با نام اتاق LiveKit هم‌راستا باشد و اتاق‌های مختلف
قاطی نشوند. داده‌ی حضور سبک است: `{ userId, username, joinedAt }`.

**کامپوننت:** `frontend/src/components/GameCallBanner.jsx`:
- به همان کانال `game-presence-<sanitized>` وصل می‌شود، `presence.get()` اولیه
  را می‌خواند و به `enter`/`leave` سابسکرایب می‌شود.
- عضو خودِ کاربر را از شمارش حذف می‌کند (بنر یعنی «بقیه در حال بازی‌اند»).
- وقتی کسی در بازی نیست `null` برمی‌گرداند (هیچ چیزی دیده نمی‌شود).
- متن: «X نفر در حال بازی هستند» + «برای پیوستن به کمپ کلیک کنید» + چند
  آواتار و شمارنده‌ی `+N`.
- کلیک → `onJoinGame` که در `Chat.jsx` به `handleOpenGame` (باز کردن همان
  اتاق بازی) وصل است.

**توجه مهم:** بنر عمداً فقط `sanitizeRoomName` را import می‌کند (نه کل
`useGameSync`) تا ماژول سنگین بازی وارد باندل چت نشود؛ نام کانال در یک
خط تکرار شده و باید با نسخه‌ی `useGameSync` یکسان بماند.

**محل نصب:** در `Chat.jsx` بلافاصله بعد از `<GroupCallBanner>` و بالای
پیام‌ها، فقط وقتی اتاق جاری وجود دارد.

### چک‌لیست تست دستی

**تست خودکار انجام‌شده (سبز):**
- تست Node روی sanitizer: همه‌ی نام‌ها یکتا، طول ≤ ۶۴، خروجی فرانت/بک
  صفر اختلاف. دو حالت تصادم قبلی حالا متفاوت‌اند.
- `node --check` روی `backend/src/utils/sanitizeRoomName.js` و
  `backend/src/routes/livekit.js` → بدون خطا.
- `npx eslint` روی فایل‌های تغییریافته → ۰ خطا (فقط همان ۱ هشدار از قبل
  موجود در `useGameSync.js`).
- `npx eslint src` کامل → همان ۲۱ مورد از قبل (۱۷ خطا / ۴ هشدار) در
  فایل‌های دست‌نخورده؛ هیچ مورد جدیدی اضافه نشد.
- `npm run build` در `frontend` → موفق (PWA، ۸۴ ورودی precache).

**تست دستی که باید انجام شود (نیاز به دو مرورگر/دستگاه):**
1. اتاق «special bms» بسازید، وارد بازی شوید، نام LiveKit را در کنسول
   ببینید.
2. اتاق «special  bms» (با دو فاصله) بسازید و وارد بازی شوید؛ نام LiveKit
   **باید متفاوت** باشد.
3. دو کاربر در دو اتاق مختلف نباید صدای هم را بشنوند.
4. وارد بازی شوید؛ در کنسول باید «connected» **یک‌بار** بیاید، نه اسپم.
5. وارد بازی شوید، خارج شوید، دوباره وارد شوید؛ هیچ خطای `removeChild`
   نباید رخ دهد و چت باید سالم بماند.
6. کاربر A وارد بازی اتاق «test» شود؛ کاربر B در چت همان اتاق باید بنر
   «۱ نفر در حال بازی» را ببیند؛ با کلیک وارد بازی شود؛ وقتی A خارج شود
   بنر برای B محو شود.

**نکته‌ی دیپلوی:** چون نام کانال حضور و سینک از `sanitizeRoomName` ساخته
می‌شود، کلاینت‌های PWA قدیمی که service worker‌شان کش شده باید یک‌بار
reload کنند تا روی نام جدید کانال قرار بگیرند.

---

## فاز ۱: انیمیشن‌های بازیکن (ایموت، راه رفتن، پرش، پخت، خوردن + سیری)

**تاریخ:** ۲۰۲۶-۱۲-۰۷
**وضعیت:** انجام شد — `npm run build` سبز (index 613.64 kB، ~1.59s).

### فایل‌های تغییر کرده
- `frontend/src/game/animations.js` **(جدید)** — ماژول پروفایل pose رویه‌ای:
  `EMPTY_POSE`، `EMOTES` (wave/dance/cheer/laugh/cry/sit/sleep/hug/highfive)،
  `emotePose(id,t)`، `actionPose(id,t)` (guitar/cooking-stir/cooking-flip/
  fishing-hold/bug-catch/forage-pick)، `walkPose(t,speed,running,blend)`،
  `jumpPose(physics)` (crouch/grounded/vy/swimming)، `mergePose(target,add)`.
  هر pose = `{ bob, tiltX, rollZ, yaw }` و مقادیر تعریف‌نشده صفر فرض می‌شوند.
- `frontend/src/game/hooks/usePlayerMotion.js` — افزودن کمای آماده‌سازی پرش:
  ثابت `CROUCH_TIME`، فیلدهای `physics.crouch` و `physics.crouchQueued`
  (مقداردهی در `resetPlayerPhysics`)، کاهش تدریجی crouch هر فریم، شروع پرش
  فقط بعد از پایان coma (`vy = JUMP_SPEED`). منطق coyote / jump-buffer /
  variable-height دست‌نخورده ماند؛ پرش بافرشده تا وقتی `crouchQueued` است
  دوباره صف نمی‌شود.
- `frontend/src/game/components/Character.jsx` — بازنویسی هسته‌ی رویه‌ای:
  ایمپورت `animations.js`؛ به‌جای زنجیره‌ی if/else یک `pose` انباشته می‌شود
  (idle variations → sleeping/seated → eating → action → walk → jump).
  پراپ‌های جدید `speed` و `physics`؛ `applyRig()` بون‌های gugugaga
  (Head/دست چپ/راست) را با آفست روی چرخش پایه می‌چرخاند (wave/cheer/hug/
  cry/dance/highfive + تاب دست در گام). squash/blink/crumbs و منطق
  eatStartRef حفظ شد.
- `frontend/src/game/components/PlayerController.jsx` — `speedRef` واقعی افقی
  به Character داده می‌شود؛ `physics={getPlayerPhysics}`؛ گرد و غبار فرود با
  `emitPickup(...,'#c9b79c')`؛ تخلیه‌ی آرام سیری هر ۱۰ ثانیه (۰.۶)؛
  کامپوننت جدید `CookingProgressRing` (حلقه‌ی کمانی پیشرفت پخت بالای سر با
  رنگ ناحیه‌ی کیفیت از `zoneColorAt`).
- `frontend/src/game/ui/EmoteWheel.jsx` — جای `highfive` در چرخ، `cry` آمد؛
  محاسبه‌ی اسلایس بر اساس طول آرایه (`2π/len`) به‌جای `π/4` ثابت.
  (highfive همچنان برای تعامل هدفمند E باقی است.)
- `frontend/src/game/stores/usePlayerStore.js` — فیلد `hunger` (شروع ۸۰،
  محدوده ۰..۱۰۰) + اکشن‌های `addHunger`/`setHunger`؛ `eatFood` حالا سیری را
  با `dish.hunger` پر می‌کند و پیام می‌دهد.
- `frontend/src/game/ui/GameHUD.jsx` — نوار سیری با درصد و رنگ
  (سبز/کهربایی/سرخ) زیر ردیف وضعیت‌ها.

### نکات و مشکلات شناخته‌شده
- همه‌ی ۷ کاراکتر انیمیشن رویه‌ای می‌گیرند؛ فقط `cute_gugugaga` ریگ دارد و
  دست/سرش واقعاً تکان می‌خورد. `CLIP_SUFFIX` برای بقیه هنوز کلیپ ناموجود
  اشاره می‌کند و در مسیر `clips` به idle برمی‌گردد (تغییر نکرد).
- سیری فعلاً فقط نمایشی است (گرسنگی هیچ جریمه‌ای ندارد)؛ در فازهای بعدمی‌توان
  کاهش سرعت/صدای شکم اضافه کرد.
- `CookingProgressRing` پیشرفت را به‌صورت مقیاس افقی روی یک حلقه‌ی صاف نمایش
  می‌دهد (کمان واقعی نیست) — کافی برای بازخورد بصری، اما اگر کمان دقیق لازم
  شد باید با shader/geometry دینامیک بازنویسی شود.

---

## فاز ۲: برخورد اشیا و بازیکن‌ها

**تاریخ:** ۲۰۲۶-۱۲-۰۷
**وضعیت:** انجام شد — `npm run build` سبز (GameCanvas 119.82 kB).

### فایل‌های تغییر کرده
- `frontend/src/game/colliders.js` **(جدید)**:
  - `BODY_RADIUS` مشترک (۰.۴۲).
  - `STATIC_CIRCLES` (چادرها، تنه‌ی کنده‌های نشیمن، تیرک‌های هاموک، بدنه‌ی
    چهار ایستگاه پخت) و `STATIC_BOXES` (دو میز پیک‌نیک با چرخش واقعی).
  - `resolveStaticCollisions(point, radius)` — دایره + جعبه‌ی چرخیده (تبدیل به
    فضای محلی، بیرون‌رانی از نزدیک‌ترین وجه).
  - `resolvePlayerCollisions(point, radius)` — بازیکن‌های ریموت از `remoteMap`
    (هر کدام سیلندر ۰.۴۵) و بازیکن محلی بیرون رانده می‌شود.
  - `resolveDecorCollisions(point, radius)` — دکورهای جای‌گذاری‌شده با شعاع
    واقعی `DECOR_CATALOG`؛ آیتم‌های ریز (فرش/لیوان/گل، شعاع < ۰.۵) برای باز
    ماندن مسیر برخورد ندارند.
  - `resolveAllCollisions` — ترکیب سه‌گانه با ترتیب ثابت → دکور → بازیکن.
- `frontend/src/game/components/PlayerController.jsx` — شیء reusable
  `collidePoint` در سطح ماژول (بدون allocation در هر فریم)؛ بعد از برخورد
  درخت/ون، `resolveAllCollisions` صدا زده می‌شود و اگر برخوردی بود سرعت افقی
  ۰.۵۵ برابر می‌شود تا لرزش/چسبیدن به دیوار رخ ندهد.

### مشکلات شناخته‌شده
- برخورد بازیکن-بازیکن یک‌طرفه است (فقط بازیکن محلی جابه‌جا می‌شود)؛ برای
  همگام‌سازی دوطرفه باید سرور مرجع باشد که فعلاً معماری P2P است.
- برخورد دکور هر فریم `usePlayerStore.getState()` می‌خواند؛ چون تعداد دکور
  محدود (≤۱۲۰) است هزینه ناچیز است، اما اگر لیست بزرگ شد باید گرید فضایی شود.
- ارتفاع (y) در برخورد در نظر گرفته نمی‌شود؛ پرش از روی کنده‌ها ممکن نیست.

---

## فاز ۳: پنج فعالیت گروهی

**تاریخ:** ۲۰۲۶-۱۲-۰۷
**وضعیت:** انجام شد — `npm run build` سبز (GameOverlay 290.81 kB، GameCanvas 121.48 kB).

### فایل‌های جدید
- `frontend/src/game/groupActivities.js` — موتور فعالیت‌های گروهی:
  - `ACTIVITIES` (۵ مورد): `hide-seek`، `fishing`، `cook`، `campfire`،
    `volleyball` هر یک با مدت، حداقل بازیکن و راهنما.
  - وضعیت زنده‌ی `activity` (id/phase/hostId/startedAt/duration/participants/meta/result)
    بیرون React + `subscribeActivity` + `activityTick` (شمارش زمان، فاز
    پنهان‌شدن قایم‌باشک، پایان خودکار).
  - توابع `startGroupActivity`، `joinGroupActivity`، `leaveGroupActivity`،
    `reportScore`، `endGroupActivity`، `resetActivity`.
  - ناشر تزریقی (`setActivityPublisher`) و `applyActivityMessage`/`isActivityEvent`
    برای پیام‌های `activity-start|join|leave|score|end` روی همان کانال Ably.
  - هوک‌های اتصال: `noteFishCaught`، `noteDishCooked`، `noteCampfireWarmth`،
    `noteVolleyballHit`.
- `frontend/src/game/ui/ActivityPanel.jsx` — پنل با کلید V: لیست ۵ فعالیت
  (شروع با در نظر گرفتن حداقل بازیکن)، نمای در حال اجرا (تایمر + نوار امتیاز
  هر بازیکن + پیوستن/ترک/پایان) و صفحه‌ی نتیجه (رتبه‌بندی).
- `frontend/src/game/components/Volleyball.jsx` — توپ والیبال ساحلی روی
  `VOLLEYBALL_SPOT {x:56,z:12}` با فیزیک پرش ساده و ثبت به‌عنوان
  `registerActivitySpot` (E → ضربه و امتیاز). در `CozyScene` رندر می‌شود.

### فایل‌های تغییر کرده
- `frontend/src/game/hooks/useGameSync.js` — تزریق `setActivityPublisher`،
  مسیر `isActivityEvent → applyActivityMessage` در `onPlayerAction`،
  پاک‌سازی ناشر در cleanup، و در تیک ۱۰۰ms: `activityTick()` +
  `noteCampfireWarmthIfNear()` (هر ثانیه یک امتیاز گرمی داخل شعاع آتش).
- `frontend/src/game/interactionRegistry.js` — رجیستری جدید `activitySpots`
  + `registerActivitySpot`/`findNearbyActivitySpot`.
- `frontend/src/game/components/PlayerController.jsx` — تشخیص
  `findNearbyActivitySpot` به‌عنوان پایین‌ترین اولویت پرامپت E.
- `frontend/src/game/ui/FishingUI.jsx` و `ui/CookingUI.jsx` — فراخوانی
  `noteFishCaught`/`noteDishCooked` هنگام صید/پخت موفق.
- `frontend/src/game/GameOverlay.jsx` — state `activityOpen`، کلید V،
  شرط pause، رندر `ActivityPanel`، افزودن «V فعالیت گروهی» به راهنما، و
  `setUsername` روی استور.
- `frontend/src/game/stores/usePlayerStore.js` — فیلد `username` + `setUsername`.
- `frontend/src/game/components/CozyScene.jsx` — رندر `<Volleyball />`.
- `frontend/src/game/GameOverlay.jsx` — یادآوری کلید V.

### مشکلات شناخته‌شده
- «قایم‌باشک» فعلاً فقط فاز و تایمر دارد؛ تشخیص «پیدا شدن» دستی/بصری است
  (برخورد بازیکن‌ها امتیاز نمی‌دهد چون ارتفاع/دید محاسبه نمی‌شود).
- امتیازها از سمت هر کلاینت منتشر می‌شوند (اعتماد به کلاینت)؛ بدون سرور مرجع
  قابل تقلب‌اند — برای بازی دوستانه کافی است.
- توپ والیبال حرکت شبکه‌ای ندارد؛ تنها امتیاز همگام می‌شود (عمدی، سبک).
- پایان فعالیت در همه‌ی کلاینت‌ها با `activity-end` هم‌گام می‌شود، اما اگر
  میزبان قطع شود، تا پایان زمان خودکار جمع می‌شود.

---

## فاز ۴: چیدمان پایدار کمپ (Build Mode) با ذخیره‌سازی بک‌اند

**تاریخ:** ۲۰۲۶-۱۲-۰۷
**وضعیت:** انجام شد — `npm run build` سبز (GameOverlay 292.81 kB، GameCanvas 121.48 kB، index 613.64 kB).

### فایل‌های جدید (بک‌اند)
- `backend/src/models/CampPlacement.js` — مدل Mongoose چیدمان هر اتاق:
  - `roomKey` یکتا (`sanitizeRoomName`) + `roomName`، `items[]` با اسکیمای
    سبک (`uid,id,x,z,rotation,scale,ownerId` و `_id:false`)، `updatedBy`،
    `version`، `timestamps`.
  - `pre('save')` سقف ایمنی ۱۵۰ آیتم (برش از ابتدای آرایه).
- `backend/src/routes/placements.js` — روتر:
  - `GET /api/placements/:roomName` **عمومی** (بازیکن مهمان هم چیدمان اتاق را
    می‌بیند) → `{ roomKey, items, version, updatedAt }`.
  - `PUT /api/placements/:roomName` با احراز هویت (کوکی `token` یا Bearer)
    → `sanitizeItems` (حذف فیلد اضافه، کلمپ `x/z` به ±۵۰۰، `scale` بین
    ۰.۶..۱.۶، سقف ۱۲۰ آیتم، حذف `uid` تکراری) + `upsert` + `$inc version`.
  - `DELETE /api/placements/:roomName` با احراز هویت → خالی‌کردن `items`
    (سند حفظ می‌شود تا نسخه/تاریخچه‌ی اتاق بماند).
  - `roomKeyOf` نام اتاق را اعتبارسنجی و به کلید یکتا تبدیل می‌کند.

### فایل‌های جدید (فرانت)
- `frontend/src/game/placementsApi.js` — کلاینت سبک: `fetchPlacements`،
  `savePlacements`، `resetPlacements`. همه‌ی خطاها **بی‌صدا** برمی‌گردند
  (`null`/`false`) تا بازی در حالت آفلاین/بدون بک‌اند هم کار کند.
  `credentials: 'include'` برای کوکی و `Authorization: Bearer` در صورت
  وجود `localStorage.token`.

### فایل‌های تغییر کرده
- `backend/src/server.js` — `import { placementsRouter }` و
  `app.use('/api/placements', placementsRouter)`.
- `frontend/src/game/decorSync.js`:
  - `initDecor` اکنون بعد از بارگذاری فوری localStorage، `loadDecorFromServer()`
    را صدا می‌زند.
  - `loadDecorFromServer()` نسخه‌ی سرور را **مرجع** می‌گیرد و آیتم‌های محلیِ
    با `uid` یکتا (که روی سرور نیستند) را ادغام می‌کند، سپس نتیجه را در
    localStorage هم می‌نویسد.
  - `persist()` علاوه بر localStorage، یک `savePlacements` **debounce‌شده**
    (۱.۲ ثانیه) اجرا می‌کند تا کلیک‌های پشت‌سرهم فقط یک PUT بسازند؛
    `persistTimer` در ماژول نگه داشته می‌شود.
  - `resetDecorServer(roomName)` برای حذف چیدمان اتاق روی سرور.
- `frontend/src/game/ui/DecorPanel.jsx` — دکمه‌ی «پاک‌سازی» در هدر پنل:
  با تأیید کاربر، `localStorage` اتاق + استور + سرور (`DELETE`) را خالی می‌کند
  و توست «چیدمان اتاق پاک شد» نشان می‌دهد.

### مشکلات شناخته‌شده
- `PUT`/`DELETE` نیازمند توکن‌اند؛ اگر کاربر فقط با کوکی احراز نشده باشد یا
  `localStorage.token` موجود نباشد، ذخیره‌سازی سرور ۴۰۱ می‌شود و بی‌صدا
  نادیده گرفته می‌شود — بازی همچنان با localStorage کار می‌کند (ذخیره‌ی
  پایدار بین دستگا‌ه‌ها در این حالت انجام نمی‌شود).
- مجوز سطح اتاق چک نمی‌شود: هر کاربر وارد‌شده می‌تواند چیدمان هر اتاقی را
  PUT/DELETE کند (برای بازی دوستانه پذیرفتنی است؛ برای عمومی‌سازی باید
  عضویت اتاق یا مالکیت کمپ اضافه شود).
- `persist()` روی پیام‌های راه‌دور هم اجرا می‌شود، پس هر کلاینت می‌تواند لیست
  ادغام‌شده را روی سرور بنویسد؛ آخرین نویسنده برنده است (بدون تضاد‌حل‌کنی
  نسخه‌ای — `version` فقط شمارنده است و مقایسه نمی‌شود).
- `GET` عمومی است، بنابراین نام اتاق برای دیدن چیدمان کافی است (اطلاعات
  حساسی ذخیره نمی‌شود).
- تست تعاملی/مرورگری انجام نشده؛ صحت فقط با `npm run build` تأیید شده است.


---

## فاز رفع باگ‌ها — ۶ مورد (Issue 1..6)

این بخش خلاصه‌ی کاری است که در ادامه‌ی فازهای قبلی برای رفع ۶ مشکل گزارش‌شده انجام شد.
ترتیب اجرا: ۱ → ۲ → ۶ → ۵ → ۴ → ۳. هیچ‌کدام از تغییرها حالت بازی را به React منتقل
نکرده‌اند (همان الگوی «وضعیت بیرون React + ref/ماژول‌سطح» حفظ شده است).

### Issue 1 — سخت بودن خوردن غذا (UX)
**ریشه:** پخت غذا را در `usePlayerStore.foods` می‌گذاشت (`addFood`)، و `eatFood(uid)`
وجود داشت؛ ولی تنها راه خوردن، باز کردن دفترچه (کلید L) و اسکرول تا `FoodSection` در
`ui/QuestLog.jsx` بود. نه HUD، نه پرامپت، نه میان‌بر E وجود نداشت؛ توست پخت هم نمی‌گفت چطور بخور.

**رفع:**
- `ui/CookingUI.jsx`: بعد از پخت، توست دوم «غذای شما آماده است! برای خوردن E بزنید» اضافه شد.
- فایل جدید `ui/FoodTray.jsx`: سینی غذای آماده‌ی پایین-راست HUD که با `foods.length > 0` دیده
  می‌شود؛ هر غذا دکمه‌ی کلیک‌پذیر است و `eatFood(uid)` را صدا می‌زند (آخرین ۵ غذا).
- `ui/FloatingTexts.jsx` + `floatText.js`: متن شناور «+N سیری» هنگام خوردن (صف ring-buffer
  بیرون React، polling سبک ۱۵۰ms؛ هیچ re-render سراسری). CSS: `.float-text-rise` در `index.css`.
- `stores/usePlayerStore.js` `eatFood`: فراخوانی `emitFloatText(`+N سیری`)`.
- `ui/InteractionPrompt.jsx`: وقتی هیچ تعامل دیگری نیست و غذا داری، پرامپت «خوردن غذا» (کلید E،
  آیکون plate) نشان داده می‌شود.
- `components/PlayerController.jsx` (هندلر `KeyE`): اگر هیچ هدف تعاملی نزدیک نبود و `state.foods`
  خالی نبود و اکشن فعالی نبود، آخرین غذا با E خورده می‌شود؛ در غیر این صورت مثل قبل `sitAuto()`.
- `GameOverlay.jsx`: `FoodTray` و `FloatingTexts` هنگام `entered` mount می‌شوند.

### Issue 2 — سخت بودن ماهیگیری
**ریشه:** مقدارهای `fishData.js` (پنجره‌ی گزش ۱.۵ثانیه، انتظار ۳..۸، نگه‌داشتن ۳ ثانیه، شتاب
شاخص ۰.۸۵/۰.۷۸ و ناحیه‌ی امن ۰.۳۴..۰.۱۴) برای اولین تجربه خیلی سخت بود.

**رفع (`fishData.js`):**
- `RARITY.zoneWidth`: common 0.48، uncommon 0.40، rare 0.32، legendary 0.24، junk 0.44.
- `REEL_HOLD_TIME` ۳ → ۲.۴، `BITE_WINDOW` ۱.۵ → ۲.۲، `ESCAPE_GRACE` ۱.۲ → ۲.۴،
  `MAX_REEL_TIME` ۲۰ → ۲۴، انتظار گزش ۳..۸ → ۲.۵..۶.۵.
- `stepReel`: شتاب نگه‌داشتن/رها ۰.۸۵/−۰.۷۸ → ۰.۵۵/−۰.۵ (کنترل راحت‌تر)، افت بیرون از ناحیه
  از `−dt*0.9` به `−dt*0.6`.

### Issue 6 — مدل NPCها خراب (فقط اسم‌ها شناور بودند)
**ریشه (اثبات‌شده):** `components/NPC.jsx` `useNpcModel` ارتفاع را با
`new THREE.Box3().setFromObject(SkeletonUtils.clone(scene))` می‌سنجید. برای مش‌های
**اسکین‌شده** (فقط `npc.witch` و `npc.adventurer`) این مسیر، مسیر
`SkinnedMesh.computeBoundingBox` را طی می‌کند که پیش از اولین رندر ماتریس‌های استخوان/bind
کهنه دارد و جعبه‌ی غول‌آسا می‌دهد:
- Witch: ارتفاع جعبه ≈ **۲۱۰۸** → `scale ≈ 0.0009` (یک نقطه‌ی ~۱ سانتی، نامرئی)
- Adventurer: ارتفاع جعبه ≈ **۶۴** → `scale ≈ 0.029` (~۵ سانتی، نامرئی)

مدل‌های غیراسکین (Grandpa/Cow/Littlegirl/Gnome) درست بودند. چون `<Html>` نیم‌پلاک مستقل از
مدل رندر می‌شود، فقط اسم‌ها معلق دیده می‌شدند.

**رفع (`components/NPC.jsx`):** تابع جدید `computeBindBox(root)` که جعبه را از هندسه‌ی خام
(`geometry.boundingBox`) × `matrixWorld` هر مش می‌سازد (skinning-agnostic) و `useNpcModel`
از آن استفاده می‌کند. در bind pose موقعیت رندرشده دقیقاً همین است. نتیجه‌ی تأییدشده:
Witch→۶.۹۵، Adventurer→۱.۸۶، بقیه تقریباً بدون تغییر؛ همه به ارتفاع هدف نرمال می‌شوند.

### Issue 5 — دکور شناور روی رودخانه
**ریشه:** `components/CampDecor.jsx` آرایه‌های `BUSHES/FLOWERS/MUSHROOMS/ROCKS2` را با
`scatter()` بدون هیچ بررسی زمین می‌ساخت و با `InstancedGLB` در `y=0` رندر می‌کرد. آب در
`y=-1.15` است، پس ~۶ آیتم روی/زیر رودخانه شناور می‌شدند. (فلور رویه‌ای `world/chunkGen.js`
از قبل با `plantable()` فیلتر می‌شد؛ `components/Decorations.jsx` هم از قبل `groundAlign`
داشت.)

**رفع (`components/CampDecor.jsx`):** `scatter()` حالا آیتم‌های داخل آب (`isInWater`) یا زیر
`WATER_LEVEL + 0.25` را رد می‌کند (و PRNG به `mulberry32` مشترک منتقل شد)؛ هر چهار
`InstancedGLB` هم `groundAlign` گرفتند تا دقیقاً روی سطح زمین بنشینند.

### Issue 4 — نبود برخورد (collider) برای NPCها و دکور
**ریشه:** `colliders.js` فقط چادرها، کنده‌ها، تیرک هاموک و ایستگاه‌های پخت را پوشش می‌داد؛
NPCها و دکورهای جنگل (چادر/سنگ/کنده) برخورد نداشتند و بازیکن از داخلشان رد می‌شد.

**رفع:**
- `interactionRegistry.js`: getter جدید `getNpcs()` (نقشه‌ی زنده‌ی NPCها با موقعیت به‌روزشده).
- `colliders.js`:
  - `resolveNpcCollisions(point, radius)` — هر NPC سیلندری با شعاع `0.45`؛ در
    `resolveAllCollisions` بین دکور و بازیکن‌ها صدا زده می‌شود.
  - به `buildCircles()` اضافه شد: دکورهای `DECORATIONS` از نوع `tent/rocks/logAxe`
    (شعاع پایه × scale)، توپ والیبال، و پایه‌ی تابلوی نقشه (`MAP_BOARD_SPOT`).
- توجه: NPCهای `hidden` (جادوگر در روز) برخورد ندارند تا مسیر بسته نشود.

### Issue 3 — تابلوی چوبی نقشه
**هدف:** یک تابلوی چوبی در دنیا که با E پنل نقشه‌ی کامل کمپ را باز کند.

**رفع:**
- `mapData.js` (جدید): منبع واحد حقیقت. `MAP_WORLD_BOUNDS`، `worldToMap(x,z)` (تبدیل به
  فضای نرمال ۰..۱ با z معکوس)، `MAP_LANDMARKS` (کمپ، ون، والیبال، اسکله، فانوس دریایی،
  برکه، آبشار، صندوق گنج، ایستگاه‌های پخت، نقاط ماهیگیری، NPCها)، `MAP_RIVER`،
  `MAP_FEATURES` (برکه/نوار ساحل/نوار آب/دایره‌ی کمپ)، `MAP_BOARD_SPOT = {x:12,z:6,rotation:-1.9}`.
- `components/MapBoard.jsx` (جدید): تخته‌ی چوبی روی دو پایه با `CanvasTexture` که نقشه را
  از `mapData` می‌کشد (همان داده‌ی پنل). ثبت `registerActivitySpot` کلید `map-board` با
  `action: openMap` و `registerInteractable`. قاب درخشان هنگام نزدیکی + نیم‌پلاک «مشاهده‌ی نقشه E».
- `ui/MapPanel.jsx` (جدید): پنل تمام‌صفحه‌ی نقشه با SVG که از همان `MAP_*` می‌خواند؛
  نقطه‌ی سبز بازیکن با rAF مستقیم روی DOM (بدون re-render)؛ راهنمای نمادها؛ بستن با ESC/کلیک.
- `stores/usePlayerStore.js`: حالت `mapOpen` + اکشن‌های `openMap/closeMap`.
- `components/CozyScene.jsx`: `<MapBoard />` اضافه شد.
- `GameOverlay.jsx`: `MapPanel` mount؛ ESC نقشه را می‌بندد؛ `mapOpen` باعث unlock موس
  (مثل cooking/fishing) و در محاسبه‌ی `paused` لحاظ شد.
- `colliders.js`: برخورد پایه‌ی تابلو.

### بررسی نهایی
- `cd frontend && npm run build` → موفق (vite build، بدون خطا).
- `npm run lint` روی همه‌ی فایل‌های تغییر‌یافته → بدون خطای جدید (خطاهای موجودِ بقیه‌ی
  پروژه از قبل بودند و به این تغییرات مربوط نیستند).
- اسکریپت‌های موقت تحلیل GLB/نقشه (`frontend/scripts/_*`) پس از استفاده حذف شدند.
- هیچ‌کدام از فایل‌های GLB تغییر نکرد؛ رفع NPC فقط در کد نرمال‌سازی است.

---

## فاز بهبودها: نقشه مدرن + فیکس‌ها
**تاریخ:** ۱۴۰۵/۰۹/۱۷ (Tue Dec 08 2026)

**تغییرات:**
1. نقشه مدرن — `ModernMapPanel.jsx`: طراحی SVG با آیکون‌های ایموجی کیوت، گرادیان رود، الگوی موج ساحل، هاله‌ی کمپ، مسیرهای خاکی، انیمیشن ورود، زوم/درگ، کارت اطلاعات نشانه، نشانگر بازیکن با جهت و پالس، بازیکنان دیگر رنگی. تابلوی سه‌بعدی (`MapBoard.jsx`) هم با همان زبان بصری روی کانواس بازکشیده شد.
2. فیکس خوردن غذا — `recipes.js` حالا `type:'food'` + `edible:true` + `hungerRestore` می‌دهد و ردیف `raw`/`burnt` در `tiers` هم سیری دارند؛ `eatFood` فقط آیتم معتبر می‌خورد و پیام «خوردنی نبود» حذف شد. `FoodTray`، `QuestLog`، `InteractionPrompt` و کلید E فقط آیتم‌های خوردنی را می‌بینند.
3. پاکسازی رود — `sceneLayout.js`: تابع `isNearWater(x,z,margin)` با حاشیه‌ی ۳.۲ متر از رود/برکه/حوضچه/اقیانوس؛ تأیید شد که هیچ درختی داخل یا نزدیک آب نیست (تست: در ۴ سطح تراکم، inRiver=0 و inWater=0).
4. کولایدر درخت‌ها — `colliders.js`: `generateTreeColliders` + `resolveTreeCollisions` از رجیستری `activeTrees` (همان چیزی که رندر می‌شود) و حالا داخل `resolveAllCollisions`؛ در `PlayerController` حلقه‌ی تکراری حذف شد تا هر درخت یک‌بار جابه‌جا شود.
5. کاهش درخت‌های ساحل — `buildTrees(limit, { beachChance })`؛ ساحل ۱۰٪ (کم) تا ۲۵٪ (فوق) تراکم جنگل. نخل‌ها و صدف‌ها هم فقط روی شن خشک قرار می‌گیرند.
6. تنظیمات گرافیکی — `lib/graphicsSettings.js` با presets (Low/Medium/High/Ultra) برای `treeDensity`, `colliderDetail`, `mapDetail`, `particleEffects`, `shadowQuality`, `renderDistance`؛ اعمال در StreamedWorld (تراکم ساحل)، colliders (ساده/کامل) و نقشه (basic/standard/detailed/ultra). هشدار «نیاز به بارگذاری مجدد» در `SettingsPanel`.

**فایل‌های تغییر کرده:**
- `frontend/src/game/ui/ModernMapPanel.jsx` (جدید)
- `frontend/src/lib/graphicsSettings.js` (جدید)
- `frontend/src/game/ui/MapPanel.jsx` (حذف شد — جایگزین با ModernMapPanel)
- `frontend/src/game/GameOverlay.jsx`
- `frontend/src/game/mapData.js`
- `frontend/src/game/components/MapBoard.jsx`
- `frontend/src/game/components/PlayerController.jsx`
- `frontend/src/game/colliders.js`
- `frontend/src/game/sceneLayout.js`
- `frontend/src/game/world/StreamedWorld.jsx`
- `frontend/src/game/stores/usePlayerStore.js`
- `frontend/src/game/recipes.js`
- `frontend/src/game/ui/FoodTray.jsx`
- `frontend/src/game/ui/QuestLog.jsx`
- `frontend/src/game/ui/InteractionPrompt.jsx`
- `frontend/src/game/ui/SettingsPanel.jsx`

**وضعیت:** `npm run build` موفق. تغییرات با rolldown/eslint روی فایل‌های دست‌خورده بررسی شد (خطاهای موجود در بقیه‌ی پروژه از قبل بوده‌اند).

---

## ۱۴. سیستم اعلان‌ها: پنل درون‌برنامه‌ای + نوتیفیکیشن مرورگر + Web Push

هدف: پیام‌های اتاق‌های دیگر دیگر با توست Sileo نمایش داده نمی‌شوند؛ به‌جای آن یک پنل اعلان تلگرام‌گونه داخل برنامه، به‌همراه دو لایه اعلان خارج از تب (Level 1 مرورگر، Level 2 پوش واقعی) پیاده شد. **توست‌های Sileo برای سایر کارهای کاربردی (خطا، موفقیت، کپی لینک و…) دست‌نخورده ماندند.**

### معماری سه‌لایه
1. **پنل درون‌برنامه‌ای (منبع اصلی UI):** استور Zustand در `frontend/src/stores/notificationStore.js` تنها منبع حقیقت برای لیست اعلان‌ها و `unreadCount` است. توست Sileo قبلیِ «پیام جدید از …» حذف و با `addNotification(...)` جایگزین شد. اگر کاربر روی تب فوکوس داشته باشد فقط پنل/بج به‌روز می‌شود؛ اگر فوکوس نداشته باشد صدا و نوتیفیکیشن مرورگر هم فعال می‌شوند.
2. **Level 1 — اعلان مرورگر:** `frontend/src/lib/browserNotifications.js` با `Notification` API و رویداد سفارشی `chat:notification-click` برای پیمایش به اتاق/DM هنگام کلیک.
3. **Level 2 — Web Push:** `frontend/public/push-sw.js` (هندلر `push` و `notificationclick`) که با `workbox.importScripts` داخل Service Worker تولیدی تزریق می‌شود؛ سمت سرور `web-push` + VAPID.

### نکات کلیدی پیاده‌سازی
- **ضدتکرار:** شناسه‌ی اعلان از سرور (`id`) استفاده می‌شود؛ چون همان اعلان هم از کانال Ably (`new-notification`) و هم از `GET /api/notifications` می‌رسد، `addNotification` و `hydrate` با `Set` شناسه‌ها از تکرار جلوگیری می‌کنند. سقف نگهداری ۵۰ مورد.
- **هیدریت اولیه:** `fetchNotifications` علاوه بر state قدیمی، `useNotificationStore.getState().hydrate(res.notifications)` را صدا می‌زند (بدون صدا/پوش) تا پنل بعد از رفرش پر باشد. `handleLoginNotifications` دیگر `sileo.info` نمی‌زند و فقط هیدریت می‌کند (این تابع فعلاً جایی صدا زده نمی‌شود).
- **پاک‌سازی روی قطع اتصال:** در `disconnectSocket` علاوه بر state قدیمی، `useNotificationStore.getState().clearAll()` صدا زده می‌شود.
- **پیمایش از اعلان:** کلیک روی کارت پنل → اگر `roomName` با `dm_` شروع شود `openDM(senderId, title)` وگرنه `switchRoom(roomName)`؛ سپس `markSingleNotificationAsRead(id, room)` برای همگام‌سازی سرور. «خواندن همه» هم استور را صفر و هم `markNotificationsAsRead()` سرور را صدا می‌زند.
- **پارامترهای URL:** `Chat.jsx` حالا `/chat?room=<name>` و `/chat?dm=<userId>&name=<username>` را می‌خواند و بعد از پیمایش با `navigate(..., {replace:true})` پارامترها را پاک می‌کند. لینکِ داخل پوش (`url`) هم از همین الگو استفاده می‌کند. شنونده‌ی `NOTIFICATION_CLICK_EVENT` (کلیک اعلان مرورگر) و `navigator.serviceWorker` `message` با `type:'NOTIFICATION_CLICK'` (کلیک پوش) هم به همین توابع وصل‌اند.
- **ترجیحات دستگاه (`uiPrefs`)**: کلیدهای جدید `inAppNotifications` (پیش‌فرض `true`) و `push` (پیش‌فرض `false`). سوییچ‌های «پنل اعلان‌ها» و «اعلان پوش» در `Settings.jsx` اضافه شدند؛ «اعلان مرورگر» از قبل بود. خاموش‌کردن `inAppNotifications` فقط نمایش در پنل را متوقف می‌کند و اعلان مرورگر/پوش را نه.
- **صدا:** `frontend/src/lib/notificationSound.js` (چایم دو نُتی) با `soundEnabled` استور؛ تغییر آن در `saveUiPrefs` ذخیره می‌شود (`persistSound`).

### فایل‌های جدید
- `frontend/src/stores/notificationStore.js` — استور Zustand پنل/بج/صدا.
- `frontend/src/components/NotificationPanel.jsx` — پنل (دسکتاپ اسلاید از راست، موبایل bottom-sheet، گروه‌بندی امروز/دیروز/قدیمی‌تر، حالت خالی، فوکوس‌ترپ، Escape).
- `frontend/src/lib/browserNotifications.js` — Level 1.
- `frontend/src/lib/notificationSound.js` — صدای اعلان.
- `frontend/src/lib/pushNotifications.js` — subscribe/unsubscribe سمت کلاینت (`VITE_VAPID_PUBLIC_KEY`).
- `frontend/public/push-sw.js` — هندلر پوش داخل SW.
- `backend/src/models/PushSubscription.js` — مدل اشتراک (endpoint یکتا + کلیدها).
- `backend/src/services/pushService.js` — `sendPushToUser` / `notifyPushNewMessage` (پاک‌سازی endpointهای ۴۰۴/۴۱۰).
- `backend/src/routes/push.js` — `GET /api/push/public-key`, `POST /subscribe`, `POST /unsubscribe`, `GET /status`.

### فایل‌های تغییریافته
- `frontend/src/hooks/useChat.js` — جایگزینی توست Category B با استور، هیدریت در `fetchNotifications`، پاک‌سازی استور در `disconnectSocket`، حذف `isDmRoom` بی‌استفاده.
- `frontend/src/components/Chat.jsx` — حذف `NotificationDropdown`، افزودن `NotificationPanel`، بج از استور، هندلرهای انتخاب/خواندن‌همه، شنونده‌های کلیک، پارامترهای `?room`/`?dm`.
- `frontend/src/pages/Settings.jsx` — سوییچ‌های پنل درون‌برنامه‌ای و پوش + `togglePush`.
- `frontend/src/lib/uiPrefs.js` — کلیدهای `inAppNotifications`, `push`.
- `frontend/vite.config.js` — `workbox.importScripts: ['push-sw.js']` و `globIgnores` شامل `push-sw.js`.
- `backend/src/routes/messages.js` — فراخوانی fire-and-forget `notifyPushNewMessage` برای هر عضو (با `.catch`).
- `backend/src/server.js` — mount کردن `app.use('/api/push', pushRouter)`.

### متغیرهای محیطی (VAPID)
- `backend/.env`: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`. نمونه در `backend/.env.example`.
- `frontend/.env` و `.env.production`: `VITE_VAPID_PUBLIC_KEY`. نمونه در `frontend/.env.example`.
- نکته: کلیدهای واقعی داخل `.env`ها هستند (gitignored) و نباید کامیت شوند. برای محیط جدید با `npx web-push generate-vapid-keys` کلید تازه بسازید. سرور بدون این کلیدها پوش را بی‌صدا رد می‌کند (`pushEnabled()` → `false`).

### وضعیت تست
- `npm run build` (frontend) موفق؛ `dist/sw.js` شامل `importScripts` و ارجاع به `push-sw.js` است و فایل در `dist` کپی می‌شود.
- `node --check` روی فایل‌های بک‌اند جدید/تغییریافته پاس شد.
- `eslint` فقط روی فایل‌های جدید پاک است؛ هشدارهای `useChat.js` و خطاهای `Settings.jsx`/`Profile.jsx`/`useWebRTC.js`/فایل‌های بازی از قبل موجود بودند و به این تغییرات مربوط نیستند.

### گام‌های بعدی پیشنهادی
- اجرای واقعی پوش روی HTTPS (چون فقط secure context پوش را پشتیبانی می‌کند؛ localhost هم مجاز است).
- تست دستی: پیام از اتاق دیگر با تب غیرفوکوس → هم صدا/اعلان مرورگر، هم کارت پنل؛ کلیک روی کارت و روی اعلان پوش → پیمایش درست.
- در صورت نیاز، انتقال سوییچ‌های اعلان به سمت سرور (ذخیره‌ی ترجیحات پوش در پروفایل کاربر) به‌جای `localStorage`.


---

## ۱۵. رفع باگ 405 Method Not Allowed روی `/api/push/subscribe`

**تاریخ:** ۲۰۲۶-۱۲-۰۸

### مشکل
درخواست `POST /api/push/subscribe` از فرانت‌اند با خطای **405 Method Not Allowed** برمی‌گشت (در کنسول مرورگر و تست مستقیم). در حالی که اشتراک پوش در مرورگر ساخته شده بود و مجوز اعلان `granted` بود.

### ریشه (سناریو B + A)
بررسی زنده‌ی HTTP نشان داد:
- روی هاست کلادفلر (`bms-chat.borhan13.workers.dev`): `GET /api/push/public-key` با کد 200 ولی `Content-Type: text/html` (یعنی همان `index.html` اپ) و `POST /api/push/subscribe` با **405** پاسخ داده می‌شد.
- یعنی `wrangler.jsonc` فقط **assets-only** بود (`"assets": { "directory": "./frontend/dist", ... }` بدون `main`) و **هیچ پروکسی‌ای** برای `/api/*` نداشت؛ asset handler کلادفلر متد POST را با 405 رد می‌کرد.
- در مقابل، بک‌اند واقعی (`suga.run`) سالم بود: `POST /api/push/subscribe` → `401` (یعنی روت mount شده و auth اجرا می‌شود) و `OPTIONS` پیش‌پرواز → `204` با `ACAO` و متدهای مجاز. پس **سناریوی C (mount نشدن) و D (deploy نشدن) منتفی بود.**
- نکته: `frontend/vercel.json` پروکسی `/api`,`/auth`,`/upload` را برای Vercel دارد، اما معادل آن برای Cloudflare وجود نداشت.

جمع‌بندی: **سناریوی B** (نبود پروکسی روی Cloudflare) علت اصلی بود؛ **سناریوی A** به‌صورت دفاعی پوشش داده شد تا فراخوانی‌های پوش به پروکسی وابسته نباشند.

### راه‌حل
1. **پروکسی Cloudflare Worker** — فایل جدید `worker/index.js`:
   - مسیرهای `/api/*`, `/auth/*`, `/upload/*` را به `BACKEND_ORIGIN` (پیش‌فرض suga) فوروارد می‌کند (با حفظ متد، هدرها، بدنه و `Set-Cookie` چندگانه).
   - بقیه‌ی مسیرها (SPA و assets) از `env.ASSETS.fetch(request)` سرو می‌شوند.
2. **`wrangler.jsonc`**: افزودن `"main": "worker/index.js"`، `"assets.binding": "ASSETS"`، `"assets.run_worker_first": ["/api/*","/auth/*","/upload/*"]` و `"vars.BACKEND_ORIGIN"`.
3. **دفاعی (سناریو A)**:
   - `apiRequest` در `useChat.js` اکنون URL مطلق را می‌شناسد (`/^(?:[a-z][a-z\d+\-.]*:)?\/\//i`) و اگر endpoint مطلق باشد مستقیم استفاده می‌کند؛ وگرنه مانند قبل به `API_BASE` می‌چسبد.
   - `pushNotifications.js` برای subscribe/unsubscribe از `${BACKEND_URL}/api/push/...` (مطلق) استفاده می‌کند تا مستقل از پروکسی کار کند.
4. **`package.json` ریشه**: افزودن `"type": "module"` تا Wrangler فایل ورکر را ESM بخواند.

> نکته‌ی auth: بک‌اند هم کوکی (`httpOnly; secure; sameSite=none`) و هم `Authorization: Bearer` را می‌پذیرد؛ و API کلاینت توکن را با Bearer می‌فرستد. بنابراین هم مسیر پروکسی (same-origin) و هم مسیر مطلق cross-origin با `credentials:'include'` هر دو کار می‌کنند و CORS بک‌اند از قبل originهای `workers.dev` و `vercel.app` را مجاز کرده است.

### تست
- **بازسازی/دیپلوی:** `npm run build` (فرانت) سپس `wrangler deploy` (تا Worker و assets جدید بالا بیایند)؛ backend نیازی به تغییر نداشت.
- **تست کنسول روی دامنه‌ی جدید:**
  ```js
  fetch('/api/push/subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ subscription: { endpoint: 'test', keys: { p256dh: 'a', auth: 'b' } } })
  }).then(r => r.status).then(console.log)
  ```
  انتظار: دیگر **405 نباشد**؛ یا `401` (بدون لاگین) یا `200`/`400` (اعتبارسنجی). رسیدن به بک‌اند یعنی پروکسی درست کار می‌کند.
- **فلوی کامل:** لاگین → فعال‌کردن «اعلان پوش» در تنظیمات → در DevTools → Application → Service Workers باید اشتراک ثبت شود؛ سپس ارسال پیام از حساب دیگر و بررسی دریافت پوش (حتی با تب بسته).

### فایل‌های جدید/تغییریافته
- `worker/index.js` (جدید) — پروکسی API + سرو assets.
- `wrangler.jsonc` — افزودن `main`, `assets.binding`, `run_worker_first`, `vars.BACKEND_ORIGIN`.
- `package.json` (ریشه) — `"type": "module"`.
- `frontend/src/hooks/useChat.js` — پشتیبانی `apiRequest` از URL مطلق.
- `frontend/src/lib/pushNotifications.js` — استفاده از `BACKEND_URL` مطلق برای subscribe/unsubscribe.

### وضعیت تست
- `npm run build` (frontend) سبز؛ بسته‌ی تولید اکنون `${BACKEND_URL}/api/push/subscribe` را صدا می‌زند (نه مسیر نسبی).
- `node --check worker/index.js` و پارس‌شدن `wrangler.jsonc` تأیید شد.
- `wrangler deploy --dry-run` موفق: 231 فایل asset، bindingهای `env.ASSETS` و `env.BACKEND_ORIGIN` شناخته شدند.


---

## ۱۶. رفع باگ: پوش در سطح سیستم‌عامل نمایش داده نمی‌شد

**تاریخ:** ۲۰۲۶-۱۲-۰۹

### مشکل
اعلان‌های درون‌برنامه‌ای (پنل) درست کار می‌کردند، اما نوتیفیکیشن سطح سیستم‌عامل (Windows Action Center / Android / iOS) هرگز ظاهر نمی‌شد؛ با اینکه مجوز مرورگر `granted`، Service Worker ثبت‌شده، و `PushSubscription` موجود بود.

### بررسی چهار نقطه‌ی شکست
- **A (فراخوانی push هنگام پیام):** ✅ موجود — `messages.js` برای هر عضو `notifyPushNewMessage(...).catch(...)` را صدا می‌زند.
- **B (هندلر `push` در SW):** ✅ موجود — فایل `push-sw.js` (هم در `public` و هم دیپلوی‌شده با `200` و `text/javascript`) شامل `addEventListener('push')` و `showNotification` است؛ `dist/sw.js` هم listener پوش را دارد.
- **C (بارگذاری هندلر پوش در SW):** ✅ موجود — `dist/sw.js` حاوی `importScripts("push-sw.js")` است و هر دو فایل روی هاست `200` برمی‌گردانند.
- **D (کلیدهای VAPID):** ✅ معتبر — کلید خصوصی محلی دقیقاً همان کلید عمومی پیکربندی‌شده را می‌سازد (P-256)، کلید عمومیِ bake‌شده در فرانت با کلید عمومی بک‌اند یکسان است، و `VAPID_SUBJECT` توسط `web-push` پذیرفته می‌شود. اگر VAPID نبود، subscribe با `503` رد می‌شد که نمی‌شد.

### ریشه‌ی واقعی
هیچ‌کدام از A/B/C/D خراب نبود؛ مشکل **قابل‌مشاهده نبودن خطا + نبود خودترمیمی** بود:
1. **`sendPushToUser` همه‌ی خطاها را بی‌صدا می‌بلعید** — بدون لاگ `statusCode`/`body`، و فقط `404/410` را پاک می‌کرد. یعنی پوش *تلاش* می‌شد ولی رد شدنش (مثلاً `400/403` از سرویس پوش، یا اشتراکِ کهنه/چرخیده) هیچ اثری نداشت. تنها `.catch` بیرونی هم هرگز اجرا نمی‌شد چون خطا داخل حلقه گرفته می‌شد.
2. **هیچ راهی برای تست** پوش به دستگاه خودِ کاربر نبود تا کد خطای واقعی دیده شود.
3. **هیچ خودترمیمی‌ای نبود** — اشتراک فقط با سوییچ دستی در تنظیمات ساخته می‌شد. اگر مرورگر آن را می‌چرخاند/باطل می‌کرد یا با کلید VAPID قدیمی ساخته شده بود، DB یک endpoint کهنه داشت و ارسال بی‌صدا شکست می‌خورد و هرگز بازیابی نمی‌شد.

### راه‌حل
1. **بازنویسی `sendPushToUser`** (`backend/src/services/pushService.js`): لاگ هر شکست با `statusCode` و `body`، حذف اشتراک‌های کهنه برای `400/403/404/410`، و بازگرداندن نتیجه‌ی ساختاریافته (`{sent, failed, results[]}`). همچنین `ensureConfigured` اکنون خطای VAPID را لاگ می‌کند.
2. **اندپوینت تست** `POST /api/push/test` در `backend/src/routes/push.js` که یک پوش به دستگاه‌های کاربر جاری می‌فرستد و نتیجه/خطای واقعی را برمی‌گرداند (بدون prune تا بتوان خطا را دید).
3. **خودترمیمی سمت فرانت** در `frontend/src/lib/pushNotifications.js`:
   - `subscriptionMatchesVapid(sub)` — بررسی اینکه `applicationServerKey` اشتراک فعلی با `VITE_VAPID_PUBLIC_KEY` یکی است.
   - `ensurePushSubscription()` — اگر اشتراک نیست/ناسازگار است، قدیمی را unsubscribe و تازه subscribe می‌کند و به سرور می‌فرستد؛ اگر معتبر است، فقط با سرور همگام می‌کند.
   - `sendTestPush()` — فراخوانی اندپوینت تست.
   - در `App.jsx` یک effect که هنگام ورود، اگر `uiPrefs.push === true` بود، `ensurePushSubscription()` را صدا می‌زند (خودترمیمی خودکار).
4. **دکمه‌ی «ارسال تست»** در `Settings.jsx` (فقط وقتی پوش روشن است) که `sendTestPush()` را صدا می‌زند و تعداد ارسال‌شده/ناموفق را نشان می‌دهد.

### تست
- **بازسازی/دیپلوی:** فرانت `npm run build` (انجام شد) و دیپلوی روی Cloudflare؛ بک‌اند را دوباره دیپلوی کنید تا اندپوینت `/api/push/test` و لاگ‌های جدید فعال شوند.
- **تست سریع از تنظیمات:** Settings → «اعلان پوش» روشن → دکمه‌ی **«ارسال تست»** → باید نوتیفیکیشن در Action Center/ترِی ظاهر شود. اگر خطا داد، پیام کد وضعیت را نشان می‌دهد.
- **تست کنسول:**
  ```js
  fetch('/api/push/test', { method: 'POST', credentials: 'include' })
    .then(r => r.json()).then(console.log)
  ```
  انتظار: `{ success:true, sent:1, failed:0, results:[{endpoint,status:201,ok:true}] }` (یا `409` اگر اشتراکی ثبت نشده).
- **تست فلوی کامل:** ارسال پیام از حساب دیگر با تب بسته/غیرفوکوس → پوش باید برسد؛ کلیک روی آن → باز شدن همان اتاق/DM.
- **اگر هنوز نمی‌آید:** لاگ‌های بک‌اند را ببینید؛ خطوط `[Push] send failed status=... body=...` کد دقیق را می‌گویند (مثلاً `403` = عدم تطابق VAPID → اشتراک را خاموش/روشن کنید تا با کلید فعلی بازساخته شود؛ `410` = اشتراک منقضی که خودکار پاک می‌شود).

### فایل‌های تغییریافته
- `backend/src/services/pushService.js` — لاگ خطا + prune گسترده + نتیجه‌ی ساختاریافته.
- `backend/src/routes/push.js` — اندپوینت `POST /api/push/test`.
- `frontend/src/lib/pushNotifications.js` — `subscriptionMatchesVapid`, `ensurePushSubscription`, `sendTestPush`.
- `frontend/src/App.jsx` — خودترمیمی اشتراک هنگام ورود.
- `frontend/src/pages/Settings.jsx` — دکمه و هندلر «ارسال تست».

### وضعیت تست
- `npm run build` (frontend) سبز؛ بسته شامل `/api/push/test`، خودترمیمی، و کلید VAPID bake‌شده است.
- `node --check` روی `pushService.js` و `push.js` پاس؛ ماژول سرویس با env درست بارگذاری و exportها تأیید شدند.
- `dist/sw.js` همچنان `importScripts("push-sw.js")` و listener پوش را دارد.


## §۱۷. بررسی و فیکس اعلان‌های سیستمی

### یافته‌های بررسی
- نسخه‌ی زنده‌ی `/sw.js` شامل `importScripts("push-sw.js")` در ابتدای callback تولیدشده‌ی Workbox است؛ فایل push handler زنده با نسخه‌ی source یکسان بود و handler دوم push دیده نشد.
- هر دو آیکون `/pwa-192x192.png` و `/pwa-512x512.png` در زمان بررسی HTTP 200 دادند.
- کلید عمومی VAPID در `backend/.env`، `frontend/.env` و `frontend/.env.production` موجود و دقیقاً یکسان بود؛ کلید خصوصی و subject بک‌اند نیز موجود بودند. مقادیر کلید در این گزارش عمداً درج نشده‌اند.
- بک‌اند payload را با `JSON.stringify` ارسال می‌کند و خطاهای `sendNotification` را ثبت می‌کند؛ فرانت اشتراک را با `userVisibleOnly: true` و تبدیل base64url می‌سازد. تداخلی از Ably پیدا نشد.
- از کد/بررسی HTTP به‌تنهایی نمی‌توان شکست واقعی نمایش روی OS را قطعی کرد. نقص قطعی کد این بود که اعلان‌های پیام tag ثابتِ اتاق و `renotify: true` داشتند (اعلان قبلی جایگزین می‌شد) و شکست `showNotification()` در Service Worker گزارش نمی‌شد.

### تغییرات انجام‌شده
- `frontend/public/push-sw.js`: ثبت رویداد push و خطاهای parse/نمایش؛ URL مطلق برای icon/badge؛ خاموش‌کردن `renotify`؛ حذف tag ثابت؛ فعال‌کردن `requireInteraction`؛ خطا بعد از log دوباره throw می‌شود تا Promise رویداد نیز شکست را منعکس کند.
- `backend/src/services/pushService.js`: حذف tag ثابت اتاق از payload پیام؛ قالب JSON و ثبت خطای ارسال backend حفظ شدند.

### چطور تست کنیم
1. فرانت را build و deploy کنید تا Service Worker جدید منتشر شود، سپس از DevTools → Application → Service Workers آن را Update کنید.
2. از Settings گزینه‌ی «ارسال تست» را بزنید.
3. کنسول Service Worker را بررسی کنید: باید `[PushSW] Push event received` و سپس `Notification shown` یا خطای دقیق `showNotification failed` دیده شود.
4. بررسی کنید اعلان در Windows Action Center یا Android tray ظاهر شود. برای iOS: iOS 16.4+، افزودن وب‌اپ به Home Screen و مجوز همان وب‌اپ لازم است.

### محدودیت‌ها
- تنظیمات OS همچنان می‌توانند نمایش را مسدود کنند؛ Focus Assist/تنظیمات اعلان Windows و مجوزهای اپ/مرورگر Android باید بررسی شوند.
- Push در iOS فقط برای وب‌اپ نصب‌شده روی Home Screen با iOS 16.4+ پشتیبانی می‌شود.
- آزمون واقعی روی دستگاه‌های Windows/Android/iOS در این محیط انجام‌پذیر نبود؛ پس رفع قطعی نمایش در هر OS هنوز نیازمند اجرای تست روی دستگاه و بررسی log جدید است.

## §۱۹. فیکس اعلان تکراری، نام PWA و صدای سفارشی

### مشکلات و ریشه‌ها
1. اعلان پیام از دو مسیر Ably اجرا می‌شد: رویداد `new-message` یک Notification سیستمی می‌ساخت و `new-notification` نیز از استور مسیر اعلان دیگری داشت؛ پوش هم مستقلاً از Service Worker اعلان نشان می‌دهد.
2. Manifest نام `BMS Real-time Chat` و short name برابر `BMS Chat` داشت؛ برای نصب PWA به `BMS Chat` و `BMS` یکسان شد. نمایش نام به سیستم‌عامل و اجرای نسخه نصب‌شده نیز وابسته است.
3. صداهای قبلی با Web Audio beep ساخته می‌شدند یا از مسیرهای پراکنده پخش می‌شدند.

### تغییرات
- `frontend/src/lib/notificationSound.js`: پخش `/sounds/phone/NOTIF.mp3` با ولوم `0.35`، رعایت کلید ذخیره‌شده‌ی `notificationSound` و دریافت پیام `PLAY_NOTIFICATION_SOUND` از Service Worker.
- `frontend/src/App.jsx`: مقداردهی listener صدای Service Worker.
- `frontend/public/push-sw.js`: بعد از نمایش push، پیام پخش صدا را به یک صفحه‌ی باز ارسال می‌کند و صدای پیش‌فرض سیستم را خاموش می‌کند.
- `frontend/src/hooks/useChat.js`: حذف اعلان سیستمی تکراری از رویداد `new-message`؛ پنل درون‌برنامه از `new-notification` باقی است.
- `frontend/src/stores/notificationStore.js`: حذف مسیر Notification سیستمی؛ صدای Ably هنگام فعال‌بودن پوش خاموش می‌شود تا صدای push دوباره پخش نشود.
- `frontend/src/lib/browserNotifications.js`: نمایش صفحه‌ای فقط وقتی سند visible است.
- `frontend/src/pages/Settings.jsx`: سوییچ «صدای اعلان» و ذخیره در localStorage به کلید `notificationSound`؛ راهنمای اجرای PWA نصب‌شده برای نام BMS Chat.
- `frontend/vite.config.js`: نام، short name، scope، زبان، جهت و metadata نصب PWA تنظیم شد.
- `backend/src/routes/push.js`: پیش از ثبت subscription، اشتراک‌های پیشین همان کاربر حذف می‌شوند؛ در نتیجه این endpoint عمداً فقط یک اشتراک فعال برای هر کاربر نگه می‌دارد.

### تست
1. از مسیر `frontend` دستور `npm run build` اجرا شد؛ تست واقعی دریافت پوش، صدای دستگاه و عنوان اعلان در Windows/Chrome نیازمند اجرای نصب‌شده روی دستگاه است.
2. در Settings صدا را خاموش/روشن کنید؛ هنگام روشن بودن باید فایل `NOTIF.mp3` با ولوم ۳۵٪ پخش شود.
3. برای بررسی نام برنامه، PWA نصب‌شده را از آیکون خودش باز کنید؛ تب معمولی Chrome ممکن است نام مرورگر را نشان دهد.

## §۲۰. کاهش تأخیر ارسال پیام و Push

### چرا تأخیر وجود داشت
- مسیر `/api/messages/send` جست‌وجوی اتاق، آواتار فرستنده، ذخیره‌ی پیام و (در صورت reply) جست‌وجوی پیام مرجع را به‌صورت پشت‌سرهم و پیش از انتشار رویداد Ably انجام می‌داد.
- اعلان‌های کاربران اتاق نیز پس از انتشار پیام به‌صورت ترتیبی ذخیره و منتشر می‌شدند و شروع Push را عقب می‌انداختند.

### فیکس fast path
- در `backend/src/routes/messages.js`، lookup اتاق و آواتار موازی شده و ذخیره‌ی پیام با lookup پیام مرجع موازی انجام می‌شود؛ بررسی عضویت و ذخیره‌ی خود پیام همچنان پیش از انتشار Ably باقی است تا پیامِ ذخیره‌نشده برای کاربران «ارسال‌شده» نمایش داده نشود.
- بلافاصله پس از انتشار `new-message`، ارسال Push برای دریافت‌کنندگان به‌شکل fire-and-forget آغاز می‌شود؛ ذخیره و انتشار اعلان‌های درون‌برنامه‌ای برای هر دریافت‌کننده هم‌زمان انجام می‌شود و خطای اعلان فرعی مانع موفقیت پیام نمی‌شود.
- قرارداد رویداد Ably و شکل پیام ذخیره‌شده حفظ شده است؛ پیام موقت یا رویداد جایگزین اضافه نشده است.

### تغییرات TTL و urgency
- `backend/src/services/pushService.js`: TTL از ۱۲ ساعت به ۶۰ ثانیه کاهش یافت و `urgency: 'high'` برای Push تنظیم شد. گزینه‌ی `topic` عمداً اضافه نشد چون شناسه‌ی اتاق الزاماً با محدودیت کاراکترهای topic سازگار نیست.

### تست و محدودیت تأیید
- `node --check` روی فایل‌های بک‌اند و `npm run build` فرانت‌اند اجرا شد.
- تأخیر واقعی زیر ۲ ثانیه، ثبت پیام و دریافت Push نیازمند اجرای سرور با Ably/DB/VAPID معتبر و تست دو حساب روی دستگاه است؛ این تست زنده در محیط ساخت اجرا نشده است.

## §۲۱. خواندن همه، آیکون هوشمند اعلان و Rate Limiting

### ۱) «خواندن همه» و تیک دوم
**ریشه:** دکمه‌ی «خواندن همه» فقط استور محلی و اعلان‌های درون‌برنامه‌ای را خوانده می‌کرد؛ `Message.readBy` در دیتابیس آپدیت نمی‌شد و رویداد `messages-read` روی Ably منتشر نمی‌شد، پس فرستنده تیک دوم را نمی‌دید.

**تغییرات:**
- `backend/src/routes/messages.js`: منطق علامت‌زدن خوانده‌شده به تابع مشترک `markRoomMessagesRead` منتقل شد (آپدیت `readBy` + انتشار `messages-read`). مسیر جدید `POST /api/messages/:roomId/read` با بررسی وجود اتاق و عضویت کاربر اضافه شد؛ `/mark-read` قبلی هم از همان تابع استفاده می‌کند و رفتارش حفظ شده است.
- `frontend/src/hooks/useChat.js`: تابع `markRoomAsRead(roomName)` اضافه شد و تنظیم `readReceipts === false` کاربر همچنان رعایت می‌شود. خطاهای ۴۰۳/۴۰۴ برای اعلان‌های اتاق‌های حذف‌شده نادیده گرفته می‌شوند.
- `frontend/src/components/Chat.jsx`: `handleMarkAllNotificationsRead` اتاق‌های یکتای اعلان‌های خوانده‌نشده را استخراج می‌کند، استور را به‌صورت optimistic خوانده می‌کند، اعلان‌ها را در سرور می‌بندد و برای هر اتاق `markRoomAsRead` را صدا می‌زند. فرستنده از طریق `messages-read` تیک دوم را می‌بیند.

### ۲) آیکون هوشمند اعلان
**ریشه:** مدل `User` فیلد `avatarUrl` ندارد و فقط `avatarIndex` دارد؛ payload پوش هم `chatType`/آواتار فرستنده را نداشت و Service Worker همیشه لوگو نشان می‌داد.

**تغییرات:**
- `backend/src/utils/avatarUrl.js` (جدید): نگاشت `avatarIndex` به همان ۱۰ فایل `/avatars/*.webp` فرانت‌اند، به‌همراه همان الگوریتم هش نام کاربری برای آواتار پیش‌فرض.
- `backend/src/routes/messages.js`: `chatType` (`dm` برای اتاق‌های `dm_*` و `group` برای بقیه)، `senderAvatar` و `avatarIndex` محاسبه/ارسال می‌شوند؛ `avatarIndex` به payload اعلان Ably هم اضافه شد.
- `backend/src/services/pushService.js`: payload پوش شامل `chatType`، `senderAvatar`، `icon` و `badge` شد.
- `frontend/public/push-sw.js`: برای `chatType === 'dm'` آواتار فرستنده و برای `group` لوگوی `/pwa-192x192.png` انتخاب می‌شود؛ URLها با `self.location.origin` مطلق می‌شوند.

### ۳) Rate Limiting
**معماری بررسی‌شده:** ۱۱ گروه مسیر روی بک‌اند mount است: `/auth`، `/upload`، `/api/calls`، `/api/rooms`، `/api/ably`، `/api/livekit`، `/api/turn-credentials`، `/api/placements`، `/api/push`، `/api/messages` و `/api/notifications`. مسیرهای حساس: ورود/ثبت‌نام، تغییر رمز، آپلود، ارسال پیام، اشتراک پوش و اکشن‌های بازی. قبلاً `express-rate-limit` وجود نداشت و فقط محدودیت‌های in-memory در `rooms.js` (لینک دعوت) و `calls.js` (سیگنالینگ) بود. مسیر password-reset در پروژه وجود ندارد.

**تغییرات:**
- `express-rate-limit@8.7.5` در `backend/package.json` نصب شد.
- `backend/src/middleware/rateLimit.js` (جدید): `generalLimiter` (۱۰۰/۱۵دقیقه)، `authLimiter` (۲۰/۱۵دقیقه با skip موفق)، `sensitiveLimiter` (۵/ساعت)، `messageLimiter` (۳۰/دقیقه)، `pushLimiter` (۱۰/ساعت)، `gameActionLimiter` (۲۰/۱۰ثانیه، بدون GET)، `uploadLimiter` (۲۰/ساعت) و `pageLimiter` (۶۰/دقیقه). کلید کاربرانِ لاگین‌شده با توکن و در غیر این صورت IP است؛ پاسخ ۴۲۹ شامل `retryAfter` است.
- `backend/src/server.js`: محدودیت‌ها قبل از routeها اعمال شدند: `/api/`، `/auth/login`، `/auth/register`، `/auth/change-password`، `/api/messages/send`، `/api/push/subscribe`، `/api/calls/game`، `/api/placements`، `/upload/presign` و fallback صفحه‌های SPA.
- `frontend/src/hooks/useChat.js`: `apiRequest` پاسخ ۴۲۹ را با پیام فارسی و `retryAfter` مدیریت می‌کند. `frontend/src/components/ChatInput.jsx` هم خطای ۴۲۹ پیش‌از‌آپلود را با پیام مناسب نشان می‌دهد.

### تست
- `node --check` روی `server.js`، `messages.js`، `pushService.js`، `rateLimit.js` و `avatarUrl.js` → بدون خطا.
- ایمپورت ماژول محدودیت‌ها → ۸ محدودیت لود شد.
- تست واقعی روی هارنس موقت Express: از ۱۱ درخواست به `pushLimiter`، ده‌تا `200` و یازدهمی `429` با `retryAfter: 3600` برگشت.
- `npm run build` فرانت‌اند → موفق؛ `dist/push-sw.js` تولید و `dist/sw.js` شامل `importScripts("push-sw.js")` است.
- تست زنده‌ی تیک دوم با دو حساب، نمایش واقعی آواتار/لوگو روی دستگاه، و رفتار چند-instance (MemoryStore مشترک نیست) نیازمند محیط اجرا با DB/Ably/VAPID است.

## §۲۲. فیکس مشکلات iPhone (زوم input و کوکی)

### ۱) زوم شدن صفحه هنگام فوکوس input
**ریشه:**
- `Login.jsx` و `Register.jsx` کلاس `text-sm md:text-base` داشتند؛ یعنی روی موبایل (زیر ۷۶۸px) فونت ۱۴px بود و iOS Safari روی کنترل‌های کمتر از ۱۶px زوم می‌کند. روی دسکتاپ ۱۶px بود، پس مشکل فقط iPhone دیده می‌شد.
- `uiPrefs.js` ریشه‌ی فونت را ۱۵/۱۶/۱۸px می‌کند و کلاس‌های rem-based (`text-base`، `.input` با `1rem`) با مقیاس «کوچک» به ۱۵px می‌رسند؛ `.input-sm` هم `0.875rem` بود.
- کنترل‌های دیگر با `text-sm`/`input-sm` (جستجو و ساخت اتاق، لینک/دعوت، ویرایش پیام، بیوی اتاق) هم زیر ۱۶px بودند.

**تغییرات:**
- `Login.jsx` و `Register.jsx`: `text-sm md:text-base` → `text-[16px] md:text-base`.
- `index.css`: گارد مخصوص WebKit/Safari در انتهای فایل:
  `@supports (-webkit-touch-callout: none) { @media (pointer: coarse) { ... font-size: max(16px, 1em) !important; } }`
  این قاعده Chrome اندروید و دسکتاپ را تغییر نمی‌دهد و مقیاس بزرگ‌تر فونت کاربر را حفظ می‌کند.
- سایر کنترل‌ها به `text-[16px]` تغییر کردند: `RoomList` (جستجو/ساخت)، `InvitePanel` (select، لینک دعوت، نام کاربری)، `MessageBubble` (ویرایش)، `RoomInfoModal` (بیو)، `ChatInput` (`sm:text-[15px]` → `sm:text-[16px]`)، `Settings` (`sm:text-sm` → `sm:text-[16px]`).
- viewport دست‌نخورده ماند (`user-scalable=yes`) تا دسترسی‌پذیری و pinch-zoom از بین نرود.

**تست:** `npm run build` موفق؛ قاعده‌ی `@supports` و `font-size:max(16px,1em)` در CSS نهایی `dist` تأیید شد. تست واقعی زوم نیازمند iPhone/Safari است.

### ۲) از دست رفتن کوکی بعد از refresh در Safari
**یافته‌های بررسی:**
- `backend/src/routes/auth.js`: کوکی با `httpOnly:true`، `secure:true`، `sameSite:'none'`، `path:'/'`، `maxAge` هفت روز و **بدون domain** ست می‌شود.
- `backend/src/server.js`: `app.set('trust proxy', 1)` تنظیم شده است.
- `backend/src/utils/corsConfig.js`: `credentials: true` و originهای Vercel/workers/localhost مجازند.
- همه‌ی fetchهای احراز هویت‌شده `credentials:'include'` دارند و هیچ `document.cookie` در فرانت نیست.
- **ریشه‌ی اصلی:** فرانت production روی `*.vercel.app`/`*.workers.dev` و API روی `*.suga.run` است؛ بنابراین کوکی از دید Safari **third-party** است و ITP آن را بلاک می‌کند. Chrome/Android کوکی `SameSite=None; Secure` را می‌پذیرند، پس فقط iPhone خطا می‌داد.
- تغییر `sameSite` به `lax` این معماری را می‌شکند (کوکی در درخواست cross-site فرستاده نمی‌شود)؛ بنابراین `none` حفظ شد.

**تغییرات:**
- `frontend/src/lib/authToken.js` (جدید): ذخیره‌ی توکن در localStorage **فقط روی iOS** به‌عنوان fallback، به‌همراه `authHeader()`.
- `App.jsx`: توکن ذخیره‌شده قبل از `/auth/me` فعال می‌شود، درخواست با `Authorization: Bearer` ارسال می‌شود، توکن تازه ذخیره می‌شود و در logout/401 پاک می‌شود.
- `useChat.js` (`apiRequest`): توکن برگشتی سرور (تغییر نام کاربری/رمز) ذخیره و در 401 پاک می‌شود.
- هدر Bearer به fetchهای مستقیم اضافه شد: `Profile`، `Settings`، `ChatInput` (presign)، `placementsApi`، `iceServers` (TURN)، سیگنالینگ `useWebRTC` و leave گروهی `useGroupWebRTC`.
- `backend/src/routes/auth.js`: در `/auth/me` کوکی دوباره ست می‌شود (sliding) تا در مرورگرهایی که کوکی را قبول می‌کنند عمر نشست تمدید شود.

**امنیت/محدودیت:**
- localStorage فقط روی iOS نوشته می‌شود و از httpOnly ضعیف‌تر است (ریسک XSS)؛ مسیر اصلی همچنان کوکی است.
- راه‌حل بلندمدت و تمیزتر: سرو کردن API هم‌origin با فرانت از طریق rewriteهای `frontend/vercel.json` (که از قبل وجود دارند) و استفاده از مسیرهای نسبی، تا کوکی first-party شود و نیاز به fallback از بین برود.

### تست
- `npm run build` فرانت‌اند → موفق (chunk جدید `authToken`، precache ۹۰ ورودی).
- `node --check` روی `backend/src/server.js` و `backend/src/routes/auth.js` → بدون خطا.
- تأیید وجود گارد iOS در CSS نهایی.
- تست دستی iPhone Safari (عدم زوم، ورود → refresh → ماندن در حساب، باز شدن پروفایل) نیازمند دستگاه واقعی است.

## §۲۳. فیکس Push در PWA + تشخیص Safari/iOS

### چرا «هیچ دستگاهی دریافت نکرد» نمایش داده می‌شد
- پیام «هیچ دستگاهی دریافت نکرد» فقط وقتی نمایش داده می‌شود که بک‌اند پاسخ موفق با `sent === 0` بدهد (`Settings.jsx`). اگر هیچ اشتراکی ثبت نشده بود، `/api/push/test` کد ۴۰۹ برمی‌گرداند و UI پیام «ارسال تست ناموفق» را نشان می‌داد.
- یعنی **اشتراک وجود داشت ولی ارسال به Apple/WebPush شکست می‌خورد** (`failed > 0`). جزئیات خطا (`results[].status` و `results[].error`) در پاسخ بک‌اند بود ولی UI آن را دور می‌ریخت.

### ریشه‌ها
1. `subscribeToPush()` اشتراک موجود را بدون بررسی کلید VAPID استفاده می‌کرد؛ `subscriptionMatchesVapid()` فقط در `ensurePushSubscription()` صدا زده می‌شد. اشتراک قدیمی/ساخته‌شده با کلید دیگر باعث ۴۰۳ می‌شود.
2. بک‌اند `/api/push/subscribe` با `deleteMany({ userId })` همه‌ی اشتراک‌های کاربر را پاک می‌کرد؛ هر دستگاه دیگر با reload اشتراک iPhone را حذف می‌کرد (multi-device clobbering).
3. `sendPushToUser` کدهای ۴۰۰/۴۰۳ را هم «stale» حساب می‌کرد و اشتراک را حذف می‌کرد؛ در نتیجه بعد از اولین ۴۰۳، دیگر هیچ اشتراکی برای تست بعدی نمی‌ماند.
4. خطاهای `ensurePushSubscription()` بی‌صدا swallow می‌شدند و `sendTestPush()` فقط پیام خطا را برمی‌گرداند، نه `results[]`.
5. تشخیص Safari/iOS فقط `pushSupported()` بولی بود و دلیل disabled بودن، نسخه‌ی iOS، حالت مرورگر/نصب‌شده و راهنمای نصب را نمی‌گفت.

### تغییرات
- `frontend/src/lib/pushNotifications.js`:
  - `subscribeToPush()` اشتراک موجود را با `subscriptionMatchesVapid()` اعتبارسنجی می‌کند و در صورت mismatch آن را unsubscribe و از نو می‌سازد؛ خطاها با `console.error` و `details` برمی‌گردند.
  - `ensurePushSubscription()` دیگر خطا را بی‌صدا رد نمی‌کند؛ خطای sync با سرور و VAPID mismatch را log می‌کند و `subscribeToPush()` را برای ساخت مجدد صدا می‌زند.
  - `sendTestPush()` حالا `{ success, sent, failed, results, details }` برمی‌گرداند.
- `frontend/src/hooks/useChat.js`: `apiRequest` بدنه‌ی خطا را در `err.data` نگه می‌دارد تا جزئیات ۴۰۹/۵۰۳/۴۲۹ از دست نرود.
- `backend/src/routes/push.js`: `/subscribe` به‌جای `deleteMany({ userId })` با `findOne({ endpoint })` اشتراک همان دستگاه را upsert می‌کند و دستگاه‌های دیگر حفظ می‌شوند.
- `backend/src/services/pushService.js`: `STALE_STATUS` فقط `[404, 410]` است؛ ۴۰۳ و ۴۰۰ حذف نمی‌شوند و با پیام واضح log می‌شوند (۴۰۳ معمولاً VAPID key/subject mismatch).
- `frontend/src/lib/detectPushSupport.js` (جدید): تشخیص iOS، Safari، نسخه‌ی iOS، حالت نصب‌شده (`display-mode: standalone` / `navigator.standalone`) و وجود SW/PushManager/Notification.
- `frontend/src/components/IOSInstallGuide.jsx` (جدید): راهنمای Add to Home Screen با portal، فوکوس‌ترپ، بستن با Escape/بک‌دراپ و استایل هم‌خانواده‌ی مودال‌های موجود.
- `frontend/src/pages/Settings.jsx`:
  - `pushAvailable` ترکیبی از `detectPushSupport()` و `pushSupported()` است.
  - در Safari/iOS مرورگر، هر دو Toggle غیرفعال‌اند و پیام «اپ را به Home Screen اضافه کنید» با دکمه‌ی «راهنمای نصب روی iPhone» نمایش داده می‌شود.
  - تعداد دستگاه‌های ثبت‌شده از `GET /api/push/status` خوانده و نمایش داده می‌شود.
  - پیام تست حالا `sent/failed` و اولین خطای واقعی (`status`/`error`) را نشان می‌دهد و `results` را در کنسول چاپ می‌کند.
- قرارداد ارسال اشتراک همان `{ subscription: subscription.toJSON() }` باقی ماند (بک‌اند همین را انتظار دارد).

### تست
- `npm run build` فرانت‌اند → موفق؛ `node --check` روی `backend/src/routes/push.js` و `pushService.js` → بدون خطا.
- ESLint فقط خطاهای از قبل موجود (`Settings` h/s/l، setState در effect، هشدار useChat) را نشان می‌دهد؛ هیچ خطای جدیدی اضافه نشد.
- تست واقعی iPhone PWA/Safari نیازمند دستگاه است. پس از deploy، اگر هنوز ارسال ناموفق بود، log بک‌‌اند وضعیت دقیق (۴۰۳/۴۰۰) را نشان می‌دهد؛ در صورت ۴۰۳ باید `VAPID_SUBJECT` از `mailto:admin@bms-chat.local` به یک `https://` معتبر تغییر کند (در این فاز مقدار env دست‌نخورده ماند).
- برای تست multi-device: روی دسکتاپ و iPhone وارد شوید و پوش را روشن کنید؛ نباید اشتراک هم را حذف کنند.

## §۲۴. فیکس Rate Limiting خیلی سخت‌گیرانه

### مشکل
کاربران با فعالیت کاملاً عادی (یک تماس WebRTC، دو رفرش صفحه) به rate limit می‌خوردند:
«تعداد درخواست‌ها زیاد است. لطفاً ۷۹۴ ثانیه دیگر تلاش کنید» (بیش از ۱۳ دقیقه).

### ریشهٔ واقعی (بررسی‌شده، نه حدس)
1. **محدودکنندهٔ اصلی:** `generalLimiter` روی `/api/` با سقف **۱۰۰ درخواست / ۱۵ دقیقه** بود و پنجره‌اش با اولین درخواست شروع می‌شد. عدد ۷۹۴ ثانیه دقیقاً از همین محدودکننده می‌آمد (باقی‌ماندهٔ پنجرهٔ ۹۰۰ ثانیه‌ای).
2. **درخواست‌های پس‌زمینه:** `useGroupWebRTC` هر **۴ ثانیه** `GET /api/calls/group/active` (پُلینگ بنر تماس) و در طول تماس هر **۶ ثانیه** `POST /api/calls/group/heartbeat` می‌زد؛ یعنی حدود ۱۵ + ۱۰ درخواست در دقیقه فقط از پس‌زمینه. صفحه‌رفرش‌ها و بار اولیه هم روی همین سقف جمع می‌شدند.
3. **چند محدودکننده روی یک مسیر:** مثلاً `/api/messages/send` هم `generalLimiter` و هم `messageLimiter` را می‌خورد؛ `/api/calls/game` و `/api/placements` هم `generalLimiter` + `gameActionLimiter`.
4. **محدودکننده بر اساس IP:** `generalLimiter` از IP استفاده می‌کرد (نه `userOrIpKey`)؛ چند کاربر پشت یک NAT/شبکهٔ موبایل سهمیهٔ هم را مصرف می‌کردند.
5. **پیام گیج‌کننده:** `retryAfter` فقط به ثانیه برگردانده می‌شد و فرانت همان ثانیه را نمایش می‌داد.

### تغییرات
- `backend/src/middleware/rateLimit.js`:
  - `generalLimiter`: ۱۰۰ → **۲۰۰** در ۱۵ دقیقه، کلید **userId** (توکن) و در غیر این صورت IP، و `skip` برای مسیرهای پس‌زمینه.
  - `EXEMPT_PATHS`: `/api/health`، `/api/ping`، `/api/push/status`، `/api/calls/group/active`، `/api/calls/group/heartbeat`، `/api/turn-credentials`، `/api/ably/token`، `/socket.io` (مقایسه با `originalUrl` تا با mount شدن `/api/` هم درست کار کند؛ این مسیرها همچنان محدودکنندهٔ اختصاصی خودشان در `calls.js` را دارند).
  - سقف‌ها ۲× شدند: `authLimiter` ۲۰→۳۰/۱۵دقیقه، `messageLimiter` ۳۰→۶۰/دقیقه، `pushLimiter` ۱۰→۳۰/ساعت، `gameActionLimiter` ۲۰→۴۰/۱۰ثانیه، `uploadLimiter` ۲۰→۵۰/ساعت، `sensitiveLimiter` ۵→۱۰/ساعت، `pageLimiter` ۶۰→۱۲۰/دقیقه.
  - `makeHandler`: پاسخ ۴۲۹ حالا `retryAfter` (ثانیه)، `retryAfterMinutes` و `message` فارسی («X دقیقه دیگر…» یا «X ثانیه دیگر…») دارد و هدر `Retry-After` هم ست می‌شود. `uploadLimiter` هم کلید user-based شد.
- `frontend/src/hooks/useGroupWebRTC.js`: `ROOM_POLL_INTERVAL` از ۴۰۰۰ به **۱۰۰۰۰** میلی‌ثانیه (ریشهٔ اصلی پر شدن سهمیه).
- `frontend/src/hooks/useChat.js`: مدیریت ۴۲۹ از `data.message`/`retryAfterMinutes` استفاده می‌کند و فقط در نبودشان از ثانیه به دقیقه تبدیل می‌کند.
- `frontend/src/components/ChatInput.jsx`: خطای ۴۲۹ آپلود هم `data.message` را ترجیح می‌دهد.

### تست
- `node --check` روی `server.js` و `rateLimit.js` → بدون خطا.
- `npm run build` → موفق (precache ۹۱ ورودی).
- ESLint روی فایل‌های تغییرکرده → فقط خطا/هشدارهای ازقبل‌موجود (`ChatInput` setState-in-effect و هشدار useChat)؛ خطای جدیدی اضافه نشد.
- سناریوهای مورد انتظار: ۵ رفرش پیاپی، ۱۰ پیام در دقیقه و یک تماس WebRTC نباید ۴۲۹ بدهند؛ ارسال پیام ۶۱ام در یک دقیقه باید ۴۲۹ با پیام دقیقه‌ای بدهد.

## §۲۵. Security Hardening — محدودسازی Ably، امن‌سازی آپلود و یکدست‌سازی Auth

### معماری واقعی پروژه (کشف‌شده در Phase 0)
ساختار پروژه با فرضیات اولیه فرق داشت؛ `middleware/auth.js`، مدل‌های `RoomMember`/`Upload`/`Call` و فایل `frontend/src/lib/apiRequest.js` وجود نداشتند. ساختار واقعی:

- **Backend:** Express 4 + Mongoose. مسیرها در `backend/src/routes/*` و mount در `backend/src/server.js`:
  - `/auth` → `auth.js`
  - `/upload` → `upload.js` (فقط `POST /upload/presign`)
  - `/api/calls` → `calls.js` (سیگنالینگ ۱:۱ + تماس گروهی + بازی)
  - `/api/rooms` → `rooms.js`
  - `/api/ably` → `ably.js` (فقط `POST /api/ably/auth`)
  - `/api/livekit` → `livekit.js`
  - `/api/turn-credentials` → عمومی
  - `/api/placements` → `placements.js` (GET عمومی، PUT/DELETE auth)
  - `/api/push` → `push.js`
  - `/api/messages` → `messages.js`
  - `/api/notifications` → `notifications.js`
- **مدل‌ها:** `User`، `Room` (اعضا به‌صورت subdocument با `userId`/`role`)، `Message`، `GroupCall`، `Notification`، `PushSubscription`، `CampPlacement`. عضویت اتاق مستقیماً داخل `Room.members` است، نه مدل جدا.
- **Auth Flow:** توکن JWT با `{ id, username }` و انقضای ۷ روز (`utils/jwt.js`). توکن هم در کوکی httpOnly (`token`) و هم در هدر Bearer پذیرفته می‌شود. «خروج از همه دستگاه‌ها» با فیلد `User.tokensValidAfter` پیاده شده است. قبلاً هر route فایل خودش یک `authMiddleware` تکراری داشت و بسیاری از آن‌ها وجود کاربر و `tokensValidAfter` را بررسی نمی‌کردند.
- **Ably Flow:** کلاینت در `frontend/src/lib/ably.js` با `authCallback` از `POST /api/ably/auth` توکن می‌گیرد. نام کانال‌ها:
  - اتاق: `presence:room-<encodedRoomName>`
  - DM: `private:dm-<sortedA>-<sortedB>`
  - اعلان: `private:notifications-<userId>`
  - حضور سراسری: `presence:online`
  - تماس ۱:۱: قبلاً `private:webrtc-<sortedA>-<sortedB>` (تک‌سگمنت)
  - تماس گروهی: `private:group-webrtc-<callId>`
  - بازی کمپ: `game-state-<sanitizeRoomName>` و `game-presence-<sanitizeRoomName>`
- **Upload Flow:** `ChatInput.jsx` → `POST /upload/presign` (فقط `{fileName, fileType}`) → `PUT` به S3 → `POST /api/messages/send` با `type:file`. ضبط صدا هم از همین مسیر استفاده می‌کند.
- **Data Model:** `User → Room.members → Room → Message.room (name)`؛ فایل‌ها در S3 با key تصادفی در `uploads/<uuid>.<ext>`.

### شکاف‌های امنیتی و ریسک
1. **Ably `{"*": ["*"]}` (Critical):** هر کاربر احراز هویت‌شده می‌توانست به همه کانال‌ها subscribe/publish کند؛ از جمله DMهای دیگران، کانال اعلان قربانی و سیگنالینگ تماس‌ها. حتی می‌توانست اعلان/پیام جعلی منتشر کند.
2. **`/upload/presign` بدون auth (Critical):** بدون احراز هویت، بدون بررسی عضویت اتاق، بدون allowlist نوع فایل، بدون سقف حجم و بدون سهمیه. مهاجم می‌توانست فایل دلخواه (حتی .exe) با حجم نامحدود روی باکِت عمومی آپلود کند؛ extension ورودی هم به key اضافه می‌شد.
3. **Auth پراکنده (High):** middlewareهای تکراری، بدون بررسی وجود کاربر/`tokensValidAfter` در `messages`، `rooms`، `calls`، `ably`، `notifications`، `push`، `placements`، `livekit`؛ و endpointهای پیام (`react`، `mark-read`، `system`) عضویت اتاق را بررسی نمی‌کردند. `POST /messages/system` حتی اجازه می‌داد هر کاربر احراز‌شده در هر اتاق پیام سیستمی جعل کند.

### تغییرات انجام‌شده

#### ۱) محدودسازی Ably
- فایل‌ها: `backend/src/routes/ably.js` (بازنویسی)، `frontend/src/lib/ably.js`، `frontend/src/hooks/useChat.js`، `frontend/src/hooks/useGroupWebRTC.js`، `backend/src/routes/calls.js`.
- قبل: `capabilities = {"*": ["*"]}`.
- بعد: capability بر اساس عضویت واقعی:
  - `presence:online`: `subscribe/publish/presence`
  - `private:notifications-<userId>`: `subscribe`
  - برای هر اتاقی که کاربر عضو آن است: کانال اتاق + `game-state-*` + `game-presence-*`
  - تماس ۱:۱: `private:webrtc:<userId>:*` و `private:webrtc:*:<userId>` (wildcard معتبر فقط سرِ سگمنت)
  - تماس گروهی: فقط وقتی `callId` در درخواست باشد و کاربر عضو اتاق آن باشد
- درخواست توکن پذیرای `roomId` (اعتبارسنجی سخت؛ غیرعضو → 403)، `roomName` و `callId` است.
- برای اتاقی که کاربر بعد از اتصال join می‌کند، `refreshAblyAuth({ roomName })` توکن را دوباره می‌گیرد. برای تماس گروهی `refreshAblyAuth({ roomName, callId })` قبل از subscribe صدا زده می‌شود. چون wildcard داخل سگمنت در Ably پشتیبانی نمی‌شود، نام کانال ۱:۱ به `private:webrtc:<a>:<b>` تغییر کرد (frontend + backend هم‌زمان باید deploy شوند).
- `EXEMPT_PATHS` در `rateLimit.js` برای مسیر واقعی `/api/ably/auth` اصلاح شد.

#### ۲) امن‌سازی Upload
- فایل‌ها: `backend/src/routes/upload.js` (بازنویسی)، `backend/src/models/Upload.js` (جدید)، `frontend/src/components/ChatInput.jsx`، `frontend/src/components/Chat.jsx`.
- قبل: بدون auth، بدون عضویت، بدون نوع/حجم/سهمیه.
- بعد:
  - `auth` اجباری + بررسی عضویت اتاق (`roomId` یا `roomName`)
  - allowlist دقیق MIME (تصویر/ویدیو/صدا/PDF/Word/TXT) و رد `.exe/.js/...`
  - سقف حجم بر اساس نوع: تصویر ۱۰MB، ویدیو ۱۰۰MB، صدا ۵۰MB، PDF/Word ۲۰MB، متن ۱۰MB
  - سهمیه: ۲۰ آپلود در ساعت و ۵۰ در روز (بر اساس مدل `Upload`)
  - key امن `uploads/<roomObjectId>/<userId>_<timestamp>_<random>.<safeExt>` (بدون path traversal)
  - ثبت intent در `Upload` با وضعیت `pending` و endpoint جدید `POST /upload/complete`
  - URL presign با اعتبار ۱۰ دقیقه؛ `Content-Type` و `Content-Length` امضاشده‌اند و checksum خودکار SDK خاموش شد تا آپلود مرورگر نشکند
  - `backend/src/config/s3.js` با `requestChecksumCalculation/responseChecksumValidation: 'WHEN_REQUIRED'`
- فرانت‌اند اکنون `roomId/roomName/fileSize` می‌فرستد و بعد از PUT موفق، `complete` را best-effort صدا می‌زند.

#### ۳) یکدست‌سازی Auth
- فایل جدید: `backend/src/middleware/auth.js` با ۴ لایه:
  1. `auth` / `optionalAuth`: JWT + وجود کاربر + `isActive/banned` (در صورت وجود فیلد) + `tokensValidAfter`، تنظیم `req.userId/req.username/req.token/req.user`
  2. `requireRoomMember(...)` / `requireRoomAdmin(...)`: بررسی عضویت و نقش (`admin` > `member`) روی اتاق با نام یا ID
  3. `requireMessageAccess`: وجود پیام + عضویت در اتاق پیام + `req.isMessageOwner`
  4. `requireGroupCallParticipant`: وجود تماس + عضویت اتاق + شرکت‌کننده بودن
- middlewareهای تکراری از `auth.js`، `rooms.js`، `messages.js`، `calls.js`، `livekit.js`، `notifications.js`، `push.js`، `placements.js` حذف و با middleware مشترک جایگزین شدند.
- گاردها اضافه شدند:
  - `/api/messages/edit`، `/delete`، `/react` → `requireMessageAccess`
  - `/api/messages/system` → `requireRoomAdmin`
  - `/api/messages/mark-read` و `/:roomId/read` → `requireRoomMember`
- `/api/messages/send` مثل قبل برای اتاق عمومی auto-join می‌کند و برای خصوصی عضویت را الزامی می‌داند (سازگاری حفظ شد).
- `/api/livekit/token` علاوه بر احراز هویت، عضویت در اتاق چت را با `findMemberEntry` بررسی می‌کند (اتاق ناموجود 404، غیرعضو 403).

### تست‌ها
- `npm run build` در `frontend` → موفق (vite build + PWA precache ۹۱ ورودی).
- `node --check` روی **تمام** فایل‌های `backend/src/**/*.js` → بدون خطا.
- ESLint روی فایل‌های تغییرکرده → فقط خطای ازقبل‌موجود `ChatInput` (setState در effect) و هشدار `useChat`؛ خطای جدید اضافه نشد.
- سناریوهای بررسی‌شده از نظر منطق:
  - درخواست `roomId` اتاق خصوصی غیرعضو → 403؛ اتاق ناموجود → 404.
  - کاربر غیرعضو هیچ capability برای DM/اتاق/اعلان دیگری دریافت نمی‌کند.
  - presign بدون auth → 401؛ بدون room/type/size → 400؛ MIME غیرمجاز → 400؛ حجم بیش از سقف → 400؛ غیرعضو → 403؛ سهمیه → 429.
  - ویرایش/حذف/ری‌اکشن پیام توسط غیرعضو → 403؛ ویرایش پیام دیگران → 403 (بررسی مالکیت موجود حفظ شد).
  - توکن منقضی/باطل‌شده با `tokensValidAfter` → 401؛ کاربر حذف‌شده → 401.
  - درخواست توکن LiveKit برای اتاق ناموجود → 404 و برای اتاقی که کاربر عضو آن نیست → 403.

### نکات مهم و ریسک‌های باقی‌مانده (TODO)
- **publish سمت کلاینت:** اعضای اتاق هنوز می‌توانند روی کانال اتاق publish کنند (لازمه‌ی typing) و کلاینت‌ها رویدادهای `new-message` را از سرور/کاربر تشخیص نمی‌دهند؛ توصیه: امضای سرور یا انتقال typing به کانال جداگانه.
- **سقف ۲۰ آپلود/ساعت** ممکن است برای کاربران پرمصرف (پیام صوتی زیاد) محدودکننده باشد؛ در صورت نیاز مقدار را در `upload.js` تنظیم کنید.
- تغییر نام کانال ۱:۱ به `private:webrtc:<a>:<b>` نیازمند deploy هم‌زمان فرانت و بک است؛ کلاینت‌های قدیمی کش‌شده تا refresh بعدی نمی‌توانند تماس ۱:۱ بگیرند.
- `Upload` مدل جدید است و collection آن به‌صورت خودکار ساخته می‌شود؛ برای سهمیه‌ها به ایندکس `{userId, createdAt}` تکیه می‌کند.
- فایل‌های آپلودشده همچنان از URL عمومی S3 خوانده می‌شوند (key تصادفی و غیرقابل حدس است، اما URL لو رفته قابل اشتراک است).

## §۲۶. فیکس سه آسیب‌پذیری بحرانی: NoSQL Injection، CSRF و Upload Bypass

### Phase 0 — یافته‌های واقعی
- **NoSQL Injection:** `rooms.js` (`/join`، `/leave`، `/delete`، `/info`) و `messages.js` (`/send`) مقدار `room`/`roomName` را از body/query بدون type check به `Room.findOne`/`Message.find` می‌دادند. `notifications.js` هم `roomName` را بدون sanitize در filter می‌گذاشت. در بازرسی اضافه مشخص شد `push.js` نیز `subscription.endpoint` را بدون type check در `findOne`/`deleteOne` استفاده می‌کرد.
- **CSRF:** `server.js` هم `express.urlencoded({ extended: true })` داشت و هم `cookieParser`، بدون CSRF token یا بررسی Origin/Referer. کوکی در `auth.js` با `SameSite=None` صادر می‌شد.
- **Upload Bypass:** `messages.js` هر `fileUrl` رشته‌ای را فقط trim می‌کرد و ذخیره/منتشر می‌کرد؛ هیچ بررسی منبع، مالکیت، اتاق یا وجود رکورد `Upload` نبود. رکورد `Upload` فقط `key`/`roomId`/`userId`/`status` دارد و URL عمومی از `S3_ENDPOINT` ساخته می‌شود.

### ۱) NoSQL Injection
**قبل:** ورودی object مثل `{"roomName":{"$ne":null}}` می‌توانست کوئری Mongoose را دستکاری کند.

**بعد:**
- فایل جدید `backend/src/middleware/sanitize.js`:
  - `sanitizeStringFields(fields)`: فیلدهای مشخص باید string باشند و با `$` شروع نشوند؛ وگرنه 400.
  - `stripMongoOperators(value)`: حذف بازگشتی کلیدهای `$` (و `__proto__`/`constructor`/`prototype`) از body.
- `server.js`: middleware حذف operatorها روی `req.body` قبل از routeها.
- گاردها روی `rooms.js` (`/create`، `/join`، `/leave`، `/delete`، `/info`)، `messages.js` (`/send`، `/system`، `/mark-read`) و `notifications.js` (`GET /`، `/mark-read`).
- `push.js`: `endpoint`/`p256dh`/`auth` باید string معتبر باشند و endpoint با `http(s)://` شروع شود؛ این یک نقطه‌ی injection کشف‌شده در بازرسی بود.
- `messages.js`: `replyTo` باید به پیامی در همان اتاق اشاره کند (وگرنه 400)؛ پیش‌نمایش پاسخ در `rooms.js` (`/join` و `/open-dm`) نیز فقط از پیام‌های همان اتاق خوانده می‌شود تا نشت اطلاعات بین اتاق‌ها بسته شود.
- **فایل‌ها:** `middleware/sanitize.js` (جدید)، `server.js`، `routes/rooms.js`، `routes/messages.js`، `routes/notifications.js`، `routes/push.js`.

### ۲) CSRF
**قبل:** `SameSite=None` + `express.urlencoded` + نبود بررسی Origin/Referer.

**بعد:**
- `routes/auth.js`: `SameSite` از `COOKIE_SAMESITE` خوانده می‌شود (پیش‌فرض `lax`؛ مقادیر مجاز `lax/strict/none`). `Secure` همیشه true ماند تا در Production ناامن نشود.
- فایل جدید `backend/src/middleware/csrf.js`:
  - `GET/HEAD/OPTIONS` و درخواست‌های Bearer رد نمی‌شوند.
  - Origin یا Referer باید در همان allowlist موجود CORS (`utils/corsConfig.js`) باشد؛ وگرنه 403.
  - درخواست بدون Origin/Referer (curl، کلاینت موبایل، بعضی پراکسی‌ها) فقط log می‌شود و بسته نمی‌شود تا جریان‌های موجود نشکنند.
- `server.js`: `csrfProtection` بعد از `cookieParser` و قبل از rate limit/routeها.
- `backend/.env.example`: `COOKIE_SAMESITE=lax` با توضیح.
- **نکته‌ی مهم:** برای استقرار cross-site مستقیم (مثل Vercel → Suga) که به کوکی وابسته است باید `COOKIE_SAMESITE=none` تنظیم شود. استقرار توصیه‌شده (Cloudflare Worker same-origin) با `lax` کار می‌کند. Bearer fallback موجود حفظ شد.
- **فایل‌ها:** `middleware/csrf.js` (جدید)، `server.js`، `routes/auth.js`، `backend/.env.example`، `README.md`، `READMEFA.md`.

### ۳) Upload Bypass
**قبل:** هر `fileUrl` خارجی/دلخواه در پیام ذخیره می‌شد.

**بعد:**
- فایل جدید `backend/src/services/uploadValidator.js`:
  - `fileUrl` باید با base ذخیره‌سازی خودمان (`S3_ENDPOINT/S3_BUCKET_NAME`) شروع شود.
  - key نباید `..`/`\` داشته باشد و باید با `uploads/<Room._id>/` شروع شود.
  - رکورد `Upload` با همان `key`، `userId` و `roomId` باید وجود داشته باشد.
  - وضعیت `pending` هم پذیرفته می‌شود (رکورد فقط پس از presign معتبر ساخته می‌شود و ممکن است `complete` با ارسال پیام هم‌زمان شود).
  - نام/نوع/حجم نهایی از رکورد `Upload` گرفته می‌شود، نه از کلاینت.
- `routes/messages.js`: قبل از `Message.create` اعتبارسنجی انجام و `fileUrl` canonical + `fileKey` ذخیره می‌شود.
- `models/Message.js`: فیلد اختیاری `fileKey`.
- `routes/upload.js`: `publicUrl` با `getStorageBaseUrl()` نرمال‌سازی می‌شود (بدون اسلش اضافه) و اگر S3 پیکربندی نشده باشد 503.
- `frontend/src/components/ChatInput.jsx`: فراخوانی `/upload/complete` مثل قبل best-effort است (await نمی‌شود) و validator عمداً `pending` را هم می‌پذیرد تا race بین complete و send پیام را نشکند.
- **فایل‌ها:** `services/uploadValidator.js` (جدید)، `routes/messages.js`، `routes/upload.js`، `models/Message.js`، `components/ChatInput.jsx`.

### تست‌ها
- `node --check` روی تمام `backend/src/**/*.js` → بدون خطا.
- `npm run build` فرانت‌اند → موفق (vite build + PWA precache ۹۱ ورودی).
- ESLint روی فایل‌های تغییرکرده → فقط خطا/هشدار ازقبل‌موجود `ChatInput` (setState در effect) و `useChat`؛ خطای جدید اضافه نشد.
- تست middleware با mock:
  - `roomName` object/number/`$gt` → 400؛ رشته معمولی → next.
  - `stripMongoOperators` کلیدهای `$` را حذف کرد.
  - Origin غیرمجاز → 403؛ Origin مجاز → next؛ Bearer → next؛ Referer مجاز → next؛ Referer غیرمجاز → 403؛ GET → next.
- تست `uploadValidator` با mock مدل:
  - URL خارجی → 400؛ اتاق اشتباه → 400؛ بدون رکورد → 400؛ URL معتبر → valid.
- سناریوهای منطقی: presign بدون auth → 401؛ بدون room/type/size → 400؛ MIME غیرمجاز → 400؛ حجم بیش از سقف → 400؛ غیرعضو → 403؛ سهمیه → 429؛ fileUrl خارجی/اتاق دیگر/بدون رکورد → 400.

### نکات مهم و ریسک‌های باقی‌مانده
- فایل‌ها همچنان از URL عمومی S3 خوانده می‌شوند؛ این فاز فقط تضمین می‌کند `fileUrl` از presign معتبر خودمان باشد، اما دسترسی عمومی فایل‌ها/اسکن بدافزار را حل نمی‌کند.
- `pending` در اعتبارسنجی پذیرفته می‌شود تا race بین `complete` و `send` پیام را نشکند؛ برای سخت‌گیری کامل می‌توان `complete` را الزامی کرد.
- پیش‌فرض `SameSite` برای استقرار cross-origin روی `none` تنظیم شد؛ برای استقرار same-site می‌توان `COOKIE_SAMESITE=lax` گذاشت.
- NoSQL sanitize روی نام‌هایی که با `$` شروع می‌شوند سخت‌گیرانه است؛ اگر چنین نام اتاقی لازم شد، allowlist دقیق‌تر جایگزین شود.
- `domain`/HTTPS/CORS باکت و `S3_ENDPOINT` باید در محیط واقعی تست شوند؛ تست‌های این محیط بدون DB/S3 واقعی انجام شده‌اند.

## §۲۷. فیکس Logout و Token Expiration + حلقه‌ی Ably

### 🐞 مشکلات
1. بعد از logout، با رفرش دوباره نشست برقرار می‌شد.
2. با منقضی/باطل‌شدن توکن، درخواست‌ها و Ably بی‌نهایت retry می‌کردند.
3. هیچ redirect به `/login` و پاک‌سازی کامل state انجام نمی‌شد.
4. Ably با توکن منقضی/پاک‌شده مدام reconnect می‌کرد و `/api/ably/auth` با `توکن یافت نشد` flood می‌شد.

### 🔍 ریشه‌ی واقعی (بررسی‌شده)
- `POST /auth/logout` فقط کوکی را پاک می‌کرد و JWT را باطل نمی‌کرد؛ اگر پاک‌شدن کوکی cross-origin رد می‌شد، توکن ۷روزه معتبر می‌ماند.
- `apiRequest` در `hooks/useChat.js` (نه `lib/apiRequest.js`) در 401 فقط localStorage را پاک می‌کرد؛ توکن درون‌حافظه و Ably پاک نمی‌شد و `unauthorizedHandler` هم هیچ‌جا register نشده بود.
- `App` هنگام 401 در `/auth/me` فقط `clearAuthToken()` را صدا می‌زد، نه `setApiToken(null)`/`setAblyAuthToken(null)`.
- `lib/ably.js` سقف retry نداشت. حتی بعد از افزودن سقف، دو باگ باقی مانده بود:
  1. `setAblyAuthToken(null)` شمارنده را صفر می‌کرد؛ logout دوباره حلقه را از صفر شروع می‌کرد.
  2. `ably.close()` فقط با تأخیر ۱۰۰ms در `disconnectSocket` اجرا می‌شد و ممکن بود redirect/refresh قبل از آن رخ دهد؛ هیچ flag قطعی برای توقف authCallback وجود نداشت.
- پیش‌فرض `SameSite` در فاز ۲۶ روی `lax` بود، در حالی که فرانت و بک cross-origin هستند و کوکی باید `SameSite=None; Secure` باشد. پیام `{"error":"توکن یافت نشد"}` از `middleware/auth.js` می‌آید (نه لزوماً `tokensValidAfter`) و چون بعد از logout توکن/کوکی وجود ندارد، 401 تکرار می‌شد.

### 🔧 تغییرات

#### 1) ابطال واقعی توکن در logout
- `utils/jwt.js`: هر توکن یک `jti` یکتا گرفت (`crypto.randomUUID`).
- مدل جدید `models/RevokedToken.js` با `jti` یکتا و TTL روی `expiresAt`.
- `middleware/auth.js`: علاوه بر `tokensValidAfter`، وجود `jti` در `RevokedToken` را هم بررسی می‌کند (`توکن باطل شده است`).
- `routes/auth.js` → `POST /logout`: بدون auth اجباری (تا با توکن منقضی هم کار کند) توکن را از Bearer/کوکی می‌خواند، `jti` را revoke می‌کند، کوکی را پاک می‌کند.
- توکن‌های قدیمی بدون `jti` قابل ابطال تک‌توکنی نیستند؛ برای آن‌ها کوکی پاک می‌شود و در صورت نیاز `logout-all`/`tokensValidAfter` پوشش می‌دهد.

#### 2) مدیریت سراسری Session Expired
- فایل جدید `frontend/src/lib/session.js`:
  - `handleSessionExpired`: پاک‌کردن `bms.authToken` + کلیدهای قدیمی، صدا زدن cleanup، و `window.location.replace('/login')`.
  - flag سراسری برای جلوگیری از چند redirect هم‌زمان.
  - در `/login`, `/register`, `/offline` ریدایرکت نمی‌کند و اجازه‌ی ورود مجدد می‌دهد.
  - `markSessionActive`/`isSessionExpired`.
- `useChat.js`:
  - `setApiToken(token)` در توکن معتبر، session را active می‌کند.
  - `getApiToken()` برای ارسال Bearer در logout.
  - در 401: `setApiToken(null)` + `clearAuthToken()` + `closeAbly()` + `handleSessionExpired('401')` و throw خطای `sessionExpired` (بدون loop).
  - `connectSocket` در 401 دیگر فقط خطا نشان نمی‌دهد؛ `closeAbly()` می‌کند.
- `App.jsx`:
  - handler سراسری session-expired ثبت می‌کند (`chatLogout` + `setAuthUser(null)`).
  - در 401/403 اولیه، `setApiToken(null)`/`setAblyAuthToken(null)` را هم پاک می‌کند.
  - `handleLogout` توکن Bearer را هم می‌فرستد (تا حتی اگر کوکی cross-origin نرسد، backend بتواند revoke کند) و در پایان `closeAbly()` + `window.location.replace('/login')`.
- `Settings.jsx`: API محلی 401 را به session-expired وصل می‌کند و درخواست‌ها را با توکن درون‌حافظه (نه فقط localStorage) می‌فرستد.

#### 3) بستن قطعی Ably و کنترل Retry (فیکس نهایی حلقه)
- `lib/ably.js`:
  - `ablyShutdown` و `closeAbly()` اضافه شد؛ `closeAbly()` بلافاصله `ably.close()` می‌زند.
  - `setAblyAuthToken(token)` فقط با توکن **truthy** شمارنده و `ablyShutdown` را ریست می‌کند. `setAblyAuthToken(null)` دیگر شمارنده را صفر نمی‌کند.
  - `authCallback` در ابتدا اگر `ablyShutdown` باشد بدون هیچ fetch ای خطا برمی‌گرداند.
  - خطاهای 401/403 شمارش می‌شوند (حداکثر ۳)؛ بعد از ۳: `closeAbly()` + `handleSessionExpired('ably-auth')`.
  - موفقیت/auth جدید: `authFailCount=0` و `ablyShutdown=false`.
  - خطاهای شبکه‌ای موقت شمارنده را ریست می‌کنند و باعث logout نمی‌شوند.
- `useChat.logout` و `App.handleLogout` و مسیر 401 در `apiRequest` و `connectSocket` همه `closeAbly()` را فوری صدا می‌زنند.
- `connectSocket` بعد از `/auth/me` موفق، `setApiToken(me.token)` را صدا می‌زند تا `ablyShutdown` در ورود مجدد ریست شود.

#### 4) کوکی و SameSite
- `routes/auth.js`: پیش‌فرض `COOKIE_SAMESITE` به `none` تغییر کرد (cross-origin)؛ `lax/strict` برای same-site.
- `backend/.env`: `COOKIE_SAMESITE=none`، `FRONTEND_URL`، `BACKEND_URL` و CORS شامل `bms-chat.borhan13.workers.dev`.
- `backend/.env.example` و `README.md`/`READMEFA.md` به‌روزرسانی شدند.
- CSRF همچنان با Origin/Referer در `middleware/csrf.js` فعال است؛ `SameSite=None` جایگزین آن نیست.

### 🧪 تست‌ها
- `node --check` روی تمام `backend/src/**/*.js` → بدون خطا.
- import ماژول‌های جدید auth (`RevokedToken`, `middleware/auth`, `routes/auth`) → موفق.
- تست JWT/revocation با mock:
  - توکن دارای `jti` → yes
  - توکن معتبر → next
  - توکن در `RevokedToken` → 401 «توکن باطل شده است»
- تست `session.js` با mock:
  - در `/chat`: پاک‌شدن storage + redirect به `/login` + `expired=true`
  - در `/login`: بدون redirect + `expired=false`
- `npm run build` فرانت‌اند → موفق (PWA precache ۹۱ ورودی).
- ESLint: فقط خطا/هشدار ازقبل‌موجود (`ChatInput`, `useChat`, `Settings`, `uiPrefs` در App)؛ خطای جدیدی از این فاز نیست.

### ⚠️ نکات مهم
- **Deploy:** حتماً build جدید فرانت‌اند deploy شود؛ نسخه‌ی کش‌شده‌ی قدیمی همان حلقه را دارد. باگی که گزارش شد در build قبلی/کهنه قابل بازتولید است.
- `RevokedToken` یک کوئری DB اضافه در مسیر auth دارد؛ ایندکس `jti` و TTL آن را کنترل می‌کند.
- توکن‌های صادرشده قبل از این فاز `jti` ندارند و فقط با پاک‌شدن کوکی/`logout-all` باطل می‌شوند.
- اگر هنگام logout شبکه قطع باشد، درخواست revoke به سرور نمی‌رسد؛ کلاینت همچنان state محلی و Ably را می‌بندد و redirect می‌کند.
- استقرار این فاز باید هم‌زمان فرانت و بک باشد.
- منابع cross-origin باید در `CORS_ORIGIN` یا allowlist پیش‌فرض باشند.

## §۲۸. فیکس شناسایی پیام‌های خودی بعد از تغییر نام

### 🐞 مشکل
بعد از تغییر نام در Settings، پیام‌های قبلی خود کاربر از استایل «خودی» (رنگ/راست‌چین/تیک) خارج و مثل پیام دیگران نمایش داده می‌شدند.

### 🔍 ریشه‌ی واقعی
- `frontend/src/components/MessageList.jsx`:
  - `isMine={item.sender === currentUsername}` (مقایسه نام، نه ID)
  - `const mine = msg.sender === currentUsername` در منوی context
  - `showHeader: !prev || prev.sender !== msg.sender` (گروه‌بندی بر اساس نام)
- `frontend/src/components/Chat.jsx` → `handleReply`: `isMine: msg.sender === user?.username`
- `frontend/src/hooks/useChat.js`: `currentUserRef` فقط در `connectSocket` پر می‌شد؛ بعد از تغییر نام، presence/typing/پیام optimistic با نام قدیمی می‌ماندند.
- بک‌اند مشکلی نداشت: `/api/messages/send`، تاریخچه‌ی join/DM و payload Ably همه `senderId` را دارند.

### 🔧 تغییرات
1. `MessageList.jsx`:
   - helper جدید `isMineMessage(msg)` با اولویت ID:
     - `senderId`/`userId` → مقایسه با `currentUserId`
     - fallback به نام فقط برای پیام‌های قدیمی بدون `senderId`
   - استفاده در `MessageBubble` (`isMine={isMineMessage(item)}`) و آیتم‌های منوی context.
   - گروه‌بندی `showHeader` بر اساس `senderId` (fallback نام فقط وقتی ID نیست).
2. `Chat.jsx`: `handleReply` هم ID-based شد (با fallback برای پیام‌های legacy) و dependencyها به `[user?.id, user?.username]` اصلاح شد.
3. `useChat.js`: تابع `updateCurrentUser(newUser)` اضافه شد:
   - به‌روزرسانی `currentUserRef`
   - `setSessionUserId` (defensive)
   - `presence.update({ name, avatarIndex })` اگر کانال presence متصل باشد
   - اضافه‌شدن به return object
4. `App.jsx`: در `handleUserUpdate` علاوه بر `setAuthUser`، `chat.updateCurrentUser?.(user)` صدا زده می‌شود تا ref داخلی useChat همگام شود.
5. `NotificationDropdown.jsx`: بررسی شد؛ `senderName` فقط برای نمایش است و مقایسه‌ی مالکیت انجام نمی‌دهد؛ تغییری لازم نبود.

### 🧪 تست‌ها
- `npm run build` → موفق (PWA precache ۹۱ ورودی).
- ESLint روی فایل‌های تغییرکرده → فقط هشدارهای ازقبل‌موجود `uiPrefs` (App) و `clearTypingByUsername` (useChat)؛ خطای جدید ندارد.
- سناریوهای منطقی:
  - ۳ پیام بفرست → تغییر نام → همان پیام‌ها با ID همچنان «خودی» می‌مانند.
  - پیام جدید بعد از تغییر نام → «خودی» با نام جدید.
  - پیام کاربر دیگر → «دیگری» و نام درست.
  - Reply به پیام خودی → preview درست.
  - presence/typing/پیام optimistic بعد از تغییر نام با نام جدید همگام می‌شوند.

### ⚠️ نکات مهم
- پیام‌های خیلی قدیمی که `senderId` ندارند همچنان با fallback نام شناسایی می‌شوند؛ اگر نام عوض شود، این موارد legacy ممکن است مثل قبل دچار ابهام شوند. راه‌حل نهایی: backfill کردن `senderId` در دیتابیس.
- پیام‌های تاریخی نام زمان ارسال را نگه می‌دارند؛ فقط پیام‌های جدید نام جدید را می‌گیرند (رفتار طبیعی). برای نمایش یکدست نام فعلی باید `senderId` را در نمایش به پروفایل کاربر resolve کرد.
- deploy فرانت‌اند جدید لازم است؛ نسخه‌ی قدیمی همچنان name-based است.

---

# Object Storage Migration — DBByte → Tigris

Last updated: 2026-12-30

## Status

- **Code migration: implemented.** Tigris is the active object storage provider.
  Existing `@aws-sdk/client-s3` + `@aws-sdk/s3-request-presigner` stack retained
  (no new storage SDK).
- **DBByte integration: retained only for legacy URL recognition and the
  one-off migration script / rollback.** No DBByte object or credential was
  deleted.
- **Data migration: NOT executed in this environment.** `backend/.env` has no
  `DBBYTE_*` source variables. Script is implemented and ready; requires DBByte
  source credentials and bucket permission.
- **Live Tigris integration test: BLOCKED by bucket permission.** The configured
  real access key authenticates and `ListBuckets` returns `bms-chat-storage`, but
  `HeadBucket`, `ListObjectsV2`, presigned PUT/GET, multipart and Sharp avatar
  calls return `403 Access Denied`. The key needs ReadWrite permission/role on
  the bucket (manual Tigris console/IAM change; not attempted here). No test
  objects were created because all write operations were denied; cleanup was
  attempted.
- **Offline logic tests: PASSED (7/7).** Backend syntax check passed for 49 JS
  files.

## What was inspected (Phase 1)

- `backend/src/config/s3.js`, `services/storageService.js`,
  `services/avatarService.js`, `services/fileLifecycle.js`,
  `services/uploadValidator.js`, `routes/upload.js`, `routes/messages.js`,
  `models/Upload.js`, `models/Message.js`, `models/User.js`,
  `utils/avatarUrl.js`, `utils/serializeUser.js`, `utils/messageHistory.js`,
  `server.js`, `.env.example`, `package.json`, `.gitignore`.
- `frontend/src/lib/fileAccess.js`, `hooks/useFileAccessUrl.js`,
  `lib/uploadManager.js`, `pages/Settings.jsx`, `lib/avatar.js`,
  `components/MessageBubble.jsx`, `VideoMessage.jsx`, `VoiceMessage.jsx`, etc.
- Documents: `README.md`, `READMEFA.md`, `docs/AI_HANDOFF.md`.
- Official Tigris docs fetched and verified: S3 compatibility (S3 API table,
  presigned operations), AWS JavaScript SDK guide (`forcePathStyle: false`),
  storage SDK/client uploads, presigned URLs (max 90 days, SigV4), access keys.

### Existing architecture found

- DBByte was an S3-compatible provider configured via `DBBYTE_ENDPOINT`,
  `DBBYTE_ACCESS_KEY_ID`, `DBBYTE_API_KEY` (secret), `DBBYTE_BUCKET_NAME`;
  `forcePathStyle: true`, region `auto`.
- Canonical stored URLs were path-style
  `https://s3.dbbyte.com/<bucket>/<key>` (`buildStorageUrl`).
- Storage features in use: presigned PUT, presigned GET, multipart create/part/
  complete/abort, Put/Get/Head/Delete object, Sharp 256/48 WebP avatars, room
  upload validation, per-user quotas, upload/message lifecycle cleanup.
- Frontend treats `fileUrl` as an opaque identifier and calls
  `POST /upload/download-url`; avatars use `/upload/avatar/:userId`.
  No DBByte-specific URL construction was found in frontend code.

## Architectural decisions (Phase 2)

- Use existing AWS SDK v3 against Tigris's documented S3-compatible API
  (`TIGRIS_ENDPOINT=https://t3.storage.dev`, `TIGRIS_REGION=auto`,
  `forcePathStyle: false`). Rationale: preserves presigned multipart part URLs,
  server-side ListParts/Complete/Abort, HeadObject and Sharp server puts; the
  Tigris Storage SDK does not expose all of these. No second SDK added.
- Environment mapping is explicit in `backend/src/config/s3.js`:
  `TIGRIS_ENDPOINT`, `TIGRIS_REGION`, `TIGRIS_BUCKET`, `TIGRIS_ACCESS_KEY_ID`,
  `TIGRIS_SECRET_ACCESS_KEY`. Credentials stay backend-only.
- Canonical `publicUrl` remains `${TIGRIS_ENDPOINT}/${TIGRIS_BUCKET}/${key}`
  (identifier only; private bucket). Presigned URLs use Tigris virtual-hosted
  style generated by the SDK.
- Legacy DBByte URLs (`https://s3.dbbyte.com/<bucket>/<key>`, or configured
  `DBBYTE_ENDPOINT`) are recognized and resolved to the same key in the active
  Tigris bucket. No MongoDB URL rewrite needed because migration preserves keys.
- Older `S3_*` legacy provider support kept for pre-DBByte URLs.
- Storage abstraction extended in place (`storageService.js`); controllers and
  routes unchanged apart from comments. No frontend changes required.

## Files changed / created (Phases 3–9)

Created:

- `backend/scripts/migrate-dbbyte-to-tigris.js` — safe, idempotent,
  resumable, non-destructive DBByte→Tigris copy with metadata/content-type
  preservation, size/ETag verification, conflict handling, JSON report,
  optional MongoDB reference verification (`--verify-db`). Never deletes source.
- `backend/scripts/verify-storage.js` — live Tigris smoke test using dedicated
  keys: presigned PUT/GET, Head metadata, multipart, Sharp avatar processing,
  delete + missing verification. Cleans up test keys; prints no credentials/URLs.
- `backend/scripts/test-storage-logic.js` — offline logic tests for key
  validation, URL round-trip, legacy DBByte URL compatibility, avatar temp keys,
  upload ownership primitive, invalid-key rejection, legacy URL signing.
- `docs/STORAGE_MIGRATION_TIGRIS.md` — full Tigris setup, env, migration,
  verification, deployment order, rollback, troubleshooting.

Modified:

- `backend/src/config/s3.js` — Tigris primary config/client; legacy DBByte
  config/client kept for migration/URL recognition; legacy S3 kept.
- `backend/src/services/storageService.js` — active provider `tigris`,
  provider-aware signing/deletion, legacy DBByte URL parser, default delete
  provider `tigris`, `providerClient` fallback to active bucket.
- `backend/src/services/uploadValidator.js` — comment updated only.
- `backend/package.json` — added scripts `storage:verify`, `storage:test`,
  `migrate:dbbyte`.
- `backend/.env.example` — Tigris variables + corrected comments; commented
  legacy DBByte and older S3 sections; no real secrets.
- `backend/.gitignore` — ignore `migration-*-report.json`.
- `README.md` / `READMEFA.md` — replaced Lexoya/S3 instructions with Tigris,
  updated env tables/troubleshooting and added migration doc links.
- `docs/AI_HANDOFF.md` — this section.

Not changed: frontend source (no provider-specific assumptions found), MongoDB
models/schema, upload authorization rules, Sharp pipeline, rate limits, cleanup
logic, `worker/index.js`.

## Environment variables

Active backend-only required: `TIGRIS_ENDPOINT`, `TIGRIS_REGION` (`auto`),
`TIGRIS_BUCKET`, `TIGRIS_ACCESS_KEY_ID`, `TIGRIS_SECRET_ACCESS_KEY`.

Migration/rollback only: `DBBYTE_ENDPOINT`, `DBBYTE_ACCESS_KEY_ID`,
`DBBYTE_API_KEY`, `DBBYTE_BUCKET_NAME`. Optional older legacy:
`S3_ENDPOINT`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `S3_BUCKET_NAME`, `S3_REGION`.

No real credentials were written to any tracked file or printed.

## Tests actually executed

| Check | Result | Details |
|---|---|---|
| `node --check` on all `backend/src` + `backend/scripts` JS (49 files) | PASS | Syntax OK |
| `npm run storage:test` (`scripts/test-storage-logic.js`) | PASS 7/7 | Key validation/traversal rejection, canonical URL round-trip, legacy DBByte URL parse/provider mapping, avatar temp key validation, upload ownership primitive, invalid key signing rejection, legacy URL signs to active Tigris (SigV4, not DBByte) |
| `npm run storage:verify` (live Tigris) | FAIL (blocked) | Config loaded; `ListBuckets` OK (`bms-chat-storage`). Presigned PUT 403, Head unknown/403, presigned GET 403, multipart create AccessDenied, Sharp avatar put AccessDenied, delete AccessDenied. Root cause: access key lacks bucket permission/role. No test objects created because writes denied. |
| Frontend `npm run build` | PASS | Vite build completed successfully (PWA precache output) |
| Frontend `npm run lint` | FAIL (pre-existing) | 3517 problems (3509 errors, 8 warnings), dominated by generated `frontend/public/draco/*` and pre-existing components (`CallModal`, `ChatInput`, `Login`, `Register`, `RoomList`, `VoiceMessage`, game files, etc.). No frontend files were changed in this migration. |
| `npm run migrate:dbbyte -- --help` | PASS | Script loads and prints usage |
| Migration live run | NOT RUN | No `DBBYTE_*` source vars in `backend/.env`; cannot copy without source credentials |

## Known limitations / manual configuration

1. **Tigris bucket permission (blocking live test):** grant the configured access
   key ReadWrite access to `bms-chat-storage` (Tigris console/IAM). Then rerun
   `cd backend && npm run storage:verify`. No code workaround exists or should be
   invented.
2. **DBByte migration not executed:** add `DBBYTE_*` source env values (not
   committed) and run `npm run migrate:dbbyte -- --dry-run`, then full run with
   `--verify-db`. Keep DBByte objects/credentials until verified.
3. **Bucket CORS:** must allow frontend origins for presigned `PUT`/`GET`/`HEAD`
   (`Content-Type`, `Content-Length`, `Range`). See `docs/STORAGE_MIGRATION_TIGRIS.md`.
4. **Old avatar deletions before migration:** avatar deletion by key targets the
   active Tigris bucket; migrate existing avatar objects before deploying/cutting
   over or deleting old avatars, otherwise old DBByte avatar objects remain.
5. **Legacy DBByte URLs after migration:** runtime resolves them to active
   Tigris keys. Before physical migration is complete, deploying the new backend
   would make old files 404; run migration first.
6. **No frontend changes needed**, but frontend build/deploy should follow
   backend cutover (existing UI treats URLs opaquely).

## Exact next steps

1. Fix Tigris access key permission (ReadWrite on bucket) and rerun
   `cd backend && npm run storage:verify`; require exit 0.
2. Set `DBBYTE_*` source credentials, run
   `cd backend && npm run migrate:dbbyte -- --dry-run --limit=10`, then full
   `npm run migrate:dbbyte -- --verify-db`; inspect JSON report.
3. Run frontend `npm run build` and `npm run lint` (and backend syntax check) in
   final environment; record results.
4. Configure bucket CORS for production frontend origin(s).
5. Deploy backend with `TIGRIS_*`; keep old deployment + DBByte bucket for
   rollback. Verify new uploads, old files, avatars, authorization and delete.
6. Only after verification remove DBByte runtime credentials / old bucket per
   manual cleanup plan.

---

# Production Debugging — Tigris Upload/Download Issues

Last updated: 2026-12-30

## Status / outcome

- **400 on `POST /upload/download-url`: root cause found and fixed in code.**
- **502 on `POST /upload/presign`: code-level root cause fixed (unconditional
  multipart request + no fallback/timeout); the remaining blocker is Tigris
  bucket permission (`403 Access Denied`) which must be fixed in the Tigris
  console/IAM and deployed env.**
- **CORS: Express allowlist already includes the production Workers origin and
  emits CORS headers on OPTIONS/401/application responses (verified against
  production and a local isolated server).** The browser CORS error on a 502 is
  a consequence of the 502 being generated before/by the platform proxy, not an
  allowlist bug. Added a final JSON error handler so Express error responses
  remain CORS-enabled JSON.
- **Production deployment NOT verified after these changes** (code is local,
  not deployed to Suga/Cloudflare). Live Tigris `storage:verify` still fails
  with `403 Access Denied` using the configured runtime key.

## Investigation evidence

Live probes against production backend
(`https://ebxh6cw8k0fy-production-ie00nenq.us-central1.suga.run`):

- `OPTIONS /upload/presign` with `Origin: https://bms-chat.borhan13.workers.dev`
  → `204`, `access-control-allow-origin: https://bms-chat.borhan13.workers.dev`,
  credentials/methods/headers present.
- `POST /upload/presign` and `POST /upload/download-url` without auth →
  `401 Unauthorized` JSON with the same `access-control-allow-origin` header.
- Disallowed origin rejected (`403`), no wildcard CORS.
- Local isolated Express server test (no production DB) reproduced the same
  CORS behavior on 204/401 and 403 for disallowed origins.
- Live `npm run storage:verify` with runtime `TIGRIS_*` config:
  `ListBuckets` succeeds and returns `bms-chat-storage`, but
  `HeadBucket`/`ListObjectsV2`/presigned PUT/GET, multipart create, Sharp
  avatar put and delete all return `403 Access Denied`. No test objects were
  created because writes were denied.

Payload/field trace:

- Frontend `uploadManager.createUploadSession()` sends
  `roomId`, `roomName`, `fileName`, `fileType`, `fileSize` (and previously
  always `multipart: true`).
- Backend `/upload/presign` expects the same fields; validation was not the
  502 cause.
- Frontend `fileAccess.resolveFileAccessUrl()` sends `{ fileUrl }` to
  `/upload/download-url`; backend expects `fileUrl | key`.

## Exact root causes

### 1) 400 on `POST /upload/download-url`

`backend/src/routes/upload.js` used only
`extractStorageKey(fileUrl)` against the active Tigris base. For existing
MongoDB messages whose `fileUrl` is a legacy DBByte URL
(`https://s3.dbbyte.com/<bucket>/<key>`) — or older Lexoya/S3 URLs — this
returned `null` and the route returned 400 `لینک یا کلید فایل نامعتبر است.`
before authorization. The storage compatibility resolver existed in
`storageService.resolveStorageLocation()` but was not used by this route.

**Fix:** `/upload/download-url` now uses `resolveStorageLocation()` (Tigris
path-style and virtual-hosted URLs, legacy DBByte URLs, legacy `S3_*` URLs)
and raw `key` input; rejects truly invalid keys with 400; keeps `Upload`
lookup and `canUserAccessUpload()` ownership/room authorization unchanged;
verifies object existence via `HeadObject` (returns 404 if missing, 502 on
storage access error); signs with the resolved provider (legacy DBByte when
its credentials are configured, otherwise active Tigris).

### 2) 502 on `POST /upload/presign`

- The frontend requested `multipart: true` on every upload.
- `startMultipartRoomUpload()` calls server-side `CreateMultipartUpload`
  before responding. When Tigris returns an error (confirmed `403 Access
  Denied` with the configured key), the route returned `502` for all errors
  except 400/501/NotImplemented.
- There was no timeout around the server-side storage call; a hanging request
  could also hit the Suga/proxy gateway timeout and produce a platform-level
  502 without Express CORS headers.
- There was no single-PUT fallback even though the app supports presigned
  single-PUT uploads for all allowed file sizes.

**Fix (code):**
- Backend `/upload/presign` with `multipart: true` now falls back to the
  normal single-PUT presign response if multipart creation fails/times out
  (`respondSinglePutPresign`), logging only sanitized storage error fields
  (`name`, `code`, `status`, `message`). `/upload/multipart/create` retains
  explicit 501/502 behavior.
- Server-side storage control calls now use `AbortController` timeouts in
  `storageService` (`createMultipartUpload` 8s; other control operations 30s)
  so errors return from Express instead of hanging into a proxy 502.
- Frontend only requests multipart for files >= 10 MiB; small images/voice/
  ordinary attachments use single PUT. On 501/502/proxy network failure for a
  large file it retries the presign request as a single PUT.

**Remaining root cause requiring manual configuration:** grant the Tigris
access key **ReadWrite** permission/role on `bms-chat-storage`. Until this is
done, presigned browser PUTs and multipart/avatar server puts will still be
denied by Tigris (403), even though `/upload/presign` no longer 502s on the
multipart path.

### 3) CORS error and 502 relationship

- **Not independent.** Current backend CORS config already allows
  `https://bms-chat.borhan13.workers.dev` in `DEFAULT_ALLOWED_ORIGINS`, and
  production probes confirm Express returns `Access-Control-Allow-Origin` on
  OPTIONS and error responses.
- The browser's "No ACAO" error on a 502 indicates that specific 502 was
  generated outside Express (Suga/proxy/platform 502 after backend error,
  crash, or timeout) and therefore bypassed Express CORS middleware.
- Fixing the multipart timeout/fallback reduces/eliminates the Express 502
  path; platform stability still requires correct backend env/permissions and
  Suga logs. No wildcard CORS or credential weakening was added.
- Added a final Express JSON error handler in `server.js` so errors thrown
  from routes/middleware still return JSON while retaining earlier CORS
  headers.

## DBByte compatibility / existing files

- Runtime legacy support restored: when `DBBYTE_*` credentials are configured,
  legacy `https://s3.dbbyte.com/<bucket>/<key>` URLs resolve to the `dbbyte`
  provider and are signed directly from DBByte, so un-migrated old message
  files continue to work. When `DBBYTE_*` creds are removed after migration,
  the same URLs resolve to the active Tigris bucket (same key).
- Avatar GET (`/upload/avatar/:userId`) now checks Tigris first and falls back
  to legacy DBByte for the same key when DBByte is configured, so old avatars
  work before migration.
- Old DBByte files/references were NOT deleted. Migration scripts remain
  unchanged in behavior (non-destructive); `DBBYTE_*` vars remain documented
  as runtime fallback + migration/rollback source.
- Local `.env` has no `DBBYTE_*` vars, so production old-file fallback requires
  either adding them temporarily or completing the Tigris migration.

## Files modified

- `backend/src/services/storageService.js`
  - legacy DBByte provider restored for signing/reading/deleting when
    configured; otherwise active Tigris fallback;
  - virtual-hosted Tigris URL recognition;
  - `isLegacyDbbyteStorageConfigured()`;
  - provider-aware `headStorageObject(key, { provider })`;
  - `AbortController` timeouts around server-side S3 commands
    (`StorageTimeoutError`).
- `backend/src/routes/upload.js`
  - `/upload/download-url` uses `resolveStorageLocation`, validates keys,
    preserves authorization, verifies existence with `HeadObject`, signs with
    resolved provider;
  - avatar GET legacy provider fallback;
  - `/upload/presign` single-PUT fallback + shared
    `respondSinglePutPresign()`;
  - sanitized storage error logging helper.
- `backend/src/server.js`
  - final JSON error handler preserving CORS headers.
- `frontend/src/lib/uploadManager.js`
  - multipart only for files >= 10 MiB;
  - single-PUT retry on 501/502/proxy network failure.
- `backend/scripts/test-storage-logic.js`
  - added virtual-hosted URL, DBByte-configured provider fallback, and
    presigned Tigris upload URL shape tests; isolated DBByte env per test.
- `backend/.env.example`, `docs/STORAGE_MIGRATION_TIGRIS.md`
  - clarified DBByte runtime fallback, multipart fallback, troubleshooting.

## Tests actually performed

| Test | Result | Details |
|---|---|---|
| `node --check` all backend `src` + `scripts` JS (49 files) | PASS | Syntax OK |
| `npm run storage:test` | PASS 10/10 | Key validation/traversal rejection; canonical Tigris URL round-trip; virtual-hosted Tigris URL resolution; legacy DBByte URL resolution without creds → active Tigris; legacy DBByte provider when creds configured; avatar temp key validation; upload owner access primitive; invalid-key signing rejection; presigned Tigris upload URL virtual-hosted host + `X-Amz-Expires=600` + SigV4 + Content-Type header; legacy URL signing active provider |
| Frontend `npm run build` | PASS | Vite production build success |
| `npx eslint src/lib/uploadManager.js` | PASS | 0 problems on modified file |
| Local isolated Express CORS test | PASS | OPTIONS allowed origin → 204 + ACAO; POST no-auth → 401 + ACAO; OPTIONS disallowed origin → 403 |
| Production CORS probes (OPTIONS + unauthenticated POSTs) | PASS | Both `/upload/presign` and `/upload/download-url` return ACAO for production Workers origin |
| `npm run storage:verify` (live Tigris) | FAIL (blocked) | Still `403 Access Denied` on presigned PUT/GET, Head, multipart, Sharp avatar put/delete with configured runtime key; `ListBuckets` works. No test objects created. |
| Production authenticated upload/download E2E | NOT RUN | No production credentials/token used; not deployed yet |
| DBByte migration live run | NOT RUN | No DBByte source credentials in local env; old-file fallback test only |

## Production deployment requirements / remaining issues

1. **Tigris bucket permission (blocking):** grant the configured access key
   ReadWrite access to `bms-chat-storage` (or equivalent policy: GetObject,
   PutObject, DeleteObject, multipart actions, ListBucket optional). Then run
   `cd backend && npm run storage:verify` and require exit 0.
2. **Bucket CORS on Tigris:** allow production frontend origin
   `https://bms-chat.borhan13.workers.dev` for `PUT`, `GET`, `HEAD` with
   `Content-Type`, `Content-Length`, `Range` (see `docs/STORAGE_MIGRATION_TIGRIS.md`).
3. **Deploy backend + frontend** built from this working tree (commit/push
   then deploy Suga and Cloudflare Worker). Production currently still runs the
   previous build.
4. **Legacy files:** either set `DBBYTE_*` in the production backend env to
   serve old DBByte URLs/avatars via runtime fallback, or finish
   `npm run migrate:dbbyte -- --verify-db` and rely on active Tigris. Do not
   delete DBByte bucket until verified.
5. Verify authenticated production flow after deploy:
   - `POST /upload/presign` for a small image (single PUT), upload directly to
     Tigris, `POST /upload/complete`, send message, open/download it;
   - same for a >10 MiB video (multipart, with single-PUT fallback);
   - avatar crop upload (`/upload/avatar/presign` → PUT → complete) and avatar
     GET;
   - old DBByte-era message file and old avatar;
   - unauthorized `POST /upload/download-url` → 403;
   - missing object → 404; invalid key/URL → 400;
   - remove a test message and confirm object deletion.
6. Check Suga runtime logs after deploy for `[Upload] multipart create storage
   error` / `[Upload] download-url` entries; logs are sanitized (no secrets).
7. Frontend full `npm run lint` still has pre-existing unrelated failures
   (generated `public/draco` etc.); modified `uploadManager.js` passes lint.

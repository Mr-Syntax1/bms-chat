# BMS Chat Object Storage — DBByte → Tigris Migration & Operations

This document covers the Tigris integration, the one-off DBByte data migration,
deployment order, verification, and rollback.

Official Tigris references:

- Main docs: https://www.tigrisdata.com/docs/
- TypeScript SDK: https://www.tigrisdata.com/docs/sdks/tigris/
- S3 compatibility: https://www.tigrisdata.com/docs/sdks/s3/
- AWS JavaScript SDK guide: https://www.tigrisdata.com/docs/sdks/s3/aws-js-sdk
- Presigned URLs: https://www.tigrisdata.com/docs/objects/presigned
- Access keys: https://www.tigrisdata.com/docs/iam/manage-access-key

## 1. Architecture summary

The backend keeps the existing `@aws-sdk/client-s3` and
`@aws-sdk/s3-request-presigner` stack and points it at Tigris's S3-compatible
endpoint. This preserves the existing behavior that the Tigris Storage SDK does
not expose directly:

- presigned PUT uploads and presigned GET downloads;
- presigned multipart upload part URLs;
- server-side `ListParts` / `CompleteMultipartUpload` / `AbortMultipartUpload`;
- `HeadObject`, `PutObject`, `GetObject`, `DeleteObject`;
- Sharp avatar processing that writes WebP objects server-side.

Tigris configuration is centralized in `backend/src/config/s3.js` and mapped
explicitly from the project's existing environment variable names. The S3
client uses `forcePathStyle: false` (virtual-hosted style) per the official
Tigris AWS JavaScript SDK guide, with `region: auto`.

Storage operations remain in `backend/src/services/storageService.js`.
Controllers, upload validation, rate limits, Sharp processing, and lifecycle
cleanup continue to call the same service functions.

### Request flows

- **Room file upload:** browser `POST /upload/presign` (auth + room membership +
  MIME/size/quota checks) → backend creates an `Upload` record and returns a
  presigned PUT URL → browser PUTs directly to Tigris → `POST /upload/complete`
  verifies the object with `HeadObject` → message send validates the `Upload`
  record and stores `fileKey` plus canonical `fileUrl`.
- **Multipart upload:** `POST /upload/presign` with `multipart: true` creates a
  Tigris multipart upload; `POST /upload/multipart/part-url` returns a fresh
  presigned part URL; `POST /upload/multipart/complete` lists parts server-side
  and completes the upload. If multipart creation fails/unsupported/times out,
  the backend falls back to a normal single-PUT presign for the same request.
  The frontend only requests multipart for files >= 10 MiB and also retries
  with a single PUT after 501/502/proxy-network failures.
- **File download:** stored `fileUrl` is an opaque identifier. The frontend
  calls `POST /upload/download-url`; the backend accepts canonical Tigris URLs,
  legacy DBByte URLs, legacy S3 URLs and raw keys, validates `Upload`
  ownership/room membership, verifies the object exists in the selected
  provider, and returns a short-lived presigned GET URL (3600 seconds).
- **Avatars:** `POST /upload/avatar/presign` → direct PUT to a per-user temp
  prefix → `POST /upload/avatar/complete` downloads the temp object, validates
  and resizes with Sharp to 256×256 and 48×48 WebP, uploads both objects to
  Tigris, updates the user, and removes old objects. Avatar reads go through
  `GET /upload/avatar/:userId`, which requires auth and redirects to a
  short-lived signed URL.
- **Deletion/lifecycle:** message deletion and stale-upload cleanup resolve keys
  from normalized message/user/upload records and delete unreferenced objects.
  Multipart uploads are aborted during cleanup/abort.

### Legacy URL compatibility

Existing DBByte file URLs were stored in MongoDB as
`https://s3.dbbyte.com/<bucket>/<key>` (constructor: `${endpoint}/${bucket}/${key}`).
The backend recognizes this URL shape (and a custom `DBBYTE_ENDPOINT` when
configured), maps it to the same object key, and does **not** require MongoDB
URL rewrites. It also recognizes Tigris virtual-hosted URLs
(`bucket.t3.storage.dev/key`) and the older `S3_*` legacy base.

- **When `DBBYTE_*` credentials are configured at runtime:** old DBByte URLs
  (and old avatar keys that are not found in Tigris) are signed/read directly
  from DBByte, so un-migrated legacy files keep working immediately.
- **When `DBBYTE_*` credentials are removed after migration:** old URLs resolve
  to the same key in the active Tigris bucket (objects were copied with the
  same key).

The older `S3_*` legacy provider support is retained only for stored URLs from
before DBByte; leave `S3_*` unset unless those old URLs exist.

## 2. Environment variables

All storage variables are **backend-only**. Never place them in `VITE_*`
variables or any browser code.

Required for the active Tigris provider:

| Variable | Example | Notes |
|---|---|---|
| `TIGRIS_ENDPOINT` | `https://t3.storage.dev` | S3 endpoint used by the SDK |
| `TIGRIS_REGION` | `auto` | Signing/configuration region |
| `TIGRIS_BUCKET` | `bms-chat-storage` | Private bucket name |
| `TIGRIS_ACCESS_KEY_ID` | `tid_...` | Tigris access key ID |
| `TIGRIS_SECRET_ACCESS_KEY` | `tsec_...` | Tigris secret access key |

Legacy DBByte source variables (used by the migration script, for rollback,
and as the runtime fallback for old DBByte URLs/avatars):

| Variable | Example | Notes |
|---|---|---|
| `DBBYTE_ENDPOINT` | `https://s3.dbbyte.com` | Default if omitted |
| `DBBYTE_ACCESS_KEY_ID` | `...` | DBByte access key ID |
| `DBBYTE_API_KEY` | `...` | DBByte S3 secret/API key |
| `DBBYTE_BUCKET_NAME` | `...` | Source DBByte bucket |

> Do not remove DBByte credentials or delete the DBByte bucket until the
> migration has been verified and the old deployment is no longer needed.
> Never commit real values; `backend/.env.example` contains placeholders only.

## 3. Tigris bucket setup

1. Open the Tigris console at https://console.storage.dev and create a private
   bucket (for the current deployment: `bms-chat-storage`).
2. Create an access key pair (`tid_...` / `tsec_...`).
3. Grant the access key **ReadWrite** access to the bucket. At runtime the
   backend needs object read/write/delete, multipart upload operations
   (`CreateMultipartUpload`, `UploadPart`, `ListParts`,
   `CompleteMultipartUpload`, `AbortMultipartUpload`) and `HeadObject`. An Admin
   key is not required for the application runtime. `ListBucket` is optional for
   diagnostics only (the migration script lists the DBByte source bucket, not
   the Tigris destination).
4. Configure bucket CORS so the browser can use presigned URLs from the
   frontend origin(s). Example AWS CLI configuration:

```bash
aws s3api put-bucket-cors \
  --endpoint-url https://t3.storage.dev \
  --bucket bms-chat-storage \
  --cors-configuration '{
    "CORSRules": [{
      "AllowedOrigins": ["https://your-frontend.example"],
      "AllowedMethods": ["PUT", "GET", "HEAD"],
      "AllowedHeaders": ["Content-Type", "Content-Length", "Range"],
      "ExposeHeaders": ["ETag", "Content-Type", "Content-Length", "Content-Range", "Accept-Ranges"],
      "MaxAgeSeconds": 3600
    }]
  }'
```

Replace `https://your-frontend.example` with every production frontend origin
(comma-separated multiple entries in `AllowedOrigins`). Keep the bucket private;
no public-read ACL or public policy is required.

## 4. Presigned URLs and security

- Upload URL TTL is 600 seconds; download URL TTL is 3600 seconds
  (`backend/src/services/storageService.js`).
- Upload URLs sign `Content-Type` and `Content-Length`. The browser must send
  the same headers returned by the presign response.
- Signed URLs are generated only on the backend after authentication and
  authorization:
  - room uploads check room membership, MIME allowlist, per-type size limits,
    and per-user hourly/daily quotas;
  - message file URLs must exist in an `Upload` record for the same user and
    room and use the `uploads/<roomId>/` prefix;
  - downloads check `Upload` ownership or room membership;
  - avatar temp keys must be under `avatars/tmp/<userId>/`;
  - keys are validated against a strict character set and reject traversal,
    absolute paths, and double slashes.
- The bucket remains private. No AWS/Tigris credentials are ever sent to the
  browser.
- Presigned URLs expire; the frontend refreshes them via
  `POST /upload/download-url` on cache expiry or media error.

## 5. DBByte → Tigris data migration

The migration script is
`backend/scripts/migrate-dbbyte-to-tigris.js` (`npm run migrate:dbbyte`).

### What it does

- Lists every object in the DBByte source bucket (optionally limited by
  `--prefix` / `--limit`).
- Copies each object to Tigris with the **same key**.
- Preserves content type, content length, content disposition, content
  encoding, content language, cache control, and user metadata.
- Never deletes anything from DBByte.
- Is idempotent: rerunning skips objects already present in Tigris with matching
  size/ETag. Interrupted runs can be rerun safely; each object copy is an atomic
  `PutObject`.
- Verifies the destination after each copy: compares size, computes MD5/SHA-256
  of the streamed source bytes, and checks the destination ETag against the
  streamed MD5 (for single-part destination objects; this also validates
  composite/multipart source objects). Source simple ETags are checked against
  the streamed MD5 as well. Otherwise it verifies size and records both hashes.
- Reports conflicts (destination exists with different size/ETag) instead of
  overwriting unless `--overwrite` is explicitly passed.
- Optionally (`--verify-db`) scans MongoDB `Message` (excluding messages deleted
  for everyone), completed `Upload`, and `User` records and verifies every
  referenced key exists in Tigris. This is the reference check for existing
  DBByte URLs and avatar keys.
- Writes a JSON report (default
  `backend/migration-dbbyte-to-tigris-report.json`, gitignored) with counts and
  per-object results. Reports contain keys and metadata, never credentials.

### Running it

Set the DBByte source variables (in `backend/.env` temporarily, or in the
shell/CI environment for the migration job) and the Tigris destination
variables. Then:

```bash
cd backend

# 1) Validate configuration and see what would be copied (no writes)
npm run migrate:dbbyte -- --dry-run

# 2) Trial a small prefix/limit
npm run migrate:dbbyte -- --limit=10

# 3) Full copy + MongoDB reference verification
npm run migrate:dbbyte -- --verify-db

# Optional: explicit report path
npm run migrate:dbbyte -- --verify-db --report=./migration-report.json
```

Use `--limit` on a production-sized bucket only for a smoke test. The final run
without `--limit` copies everything (already copied objects are skipped).

If the script reports `conflict` or `failed`, inspect the JSON report, resolve
the cause, and rerun. Conflicts are not overwritten unless you intentionally
pass `--overwrite`.

**Do not delete DBByte objects after this step.** They are the rollback copy.

## 6. Verification

### Offline logic checks (no network / no MongoDB)

```bash
cd backend
npm run storage:test
```

Covers key validation/traversal rejection, canonical Tigris URL round-trip,
legacy DBByte URL compatibility, avatar temp key validation, upload-owner
access primitive, invalid-key rejection, and signing old DBByte URLs against
the active provider when credentials are configured.

### Live Tigris smoke test (dedicated objects)

```bash
cd backend
npm run storage:verify
```

The script validates config, then uses only keys under
`__bms_storage_selftest__/<run>/` and avatar self-test keys, and deletes them
afterwards. It tests:

1. presigned PUT upload;
2. `HeadObject` content-length/content-type metadata;
3. presigned GET download byte equality;
4. multipart create → presigned part URL → server `ListParts` → complete;
5. Sharp avatar processing (PNG → 256px/48px WebP) and upload;
6. delete of dedicated test objects + verification they are gone.

Exit codes: `0` passed, `1` failure, `2` Tigris not configured/skipped.
The script never prints credentials or presigned URLs.

### Backend/frontend checks

```bash
# backend syntax check (all JS files)
# from repository root (PowerShell):
Get-ChildItem backend\src,backend\scripts -Recurse -File -Filter *.js | ForEach-Object { node --check $_.FullName }

# frontend build and lint
cd frontend
npm run build
npm run lint
```

## 7. Deployment sequence (safe cutover)

1. Create/configure the private Tigris bucket, CORS, and a ReadWrite access key.
2. Set `TIGRIS_*` in the backend environment. Run
   `npm run storage:verify` and confirm all checks pass.
3. Ensure the DBByte source variables are available to the migration job. Run
   `npm run migrate:dbbyte -- --dry-run`, then the full migration with
   `--verify-db`. Confirm no missing references and no failures/conflicts.
4. Deploy the updated backend. New uploads always target Tigris. If legacy
   DBByte files are not migrated yet, keep `DBBYTE_*` configured at runtime so
   old DBByte URLs/avatars continue to be served from DBByte; otherwise ensure
   the full migration has completed and remove/omit `DBBYTE_*`.
5. Keep the previous backend deployment and DBByte credentials/bucket intact
   for rollback.
6. Verify:
   - new file upload (small files single PUT; large files multipart with
     single-PUT fallback) shows in chat and downloads via signed URL;
   - an old DBByte-era message file and an old avatar load correctly (from
     DBByte while `DBBYTE_*` is configured, or from Tigris after migration);
   - avatar crop upload produces `image/webp` objects and replaces the old
     avatar;
   - an unauthorized user cannot download another user's private file through
     `/upload/download-url`;
   - deleting a test message removes its object.
7. Only after successful verification, plan removal of DBByte credentials and
   the old bucket (manual, future step). Until then keep the rollback path.

Frontend code does not need provider-specific changes: it stores/uses the
backend-issued `publicUrl` as an opaque identifier and always exchanges it for
a signed URL through the backend.

## 8. Rollback plan

If the Tigris cutover fails:

1. Redeploy the previous backend build/commit that uses DBByte (the old
   `DBBYTE_*` configuration and code path).
2. Restore `DBBYTE_*` backend environment variables if they were changed, and
   remove/disable the new Tigris code path by redeploying the previous build.
3. DBByte objects were never deleted and keys were not renamed, so existing
   MongoDB records (old DBByte URLs/keys) continue to work with the old backend.
4. New objects uploaded to Tigris during the failed cutover are not in DBByte.
   If they must be preserved, keep the new backend available or copy those keys
   back to DBByte before rolling back fully.

No database migration/rewrite was performed, so rollback does not require
MongoDB changes.

## 9. Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| `403 Access Denied` on `HeadBucket`, `ListObjectsV2`, PUT, or multipart | Access key lacks permission/bucket role for the bucket | In Tigris console grant the key **ReadWrite** access to the bucket (or attach a policy allowing the required S3 actions). Verify with `npm run storage:verify`. |
| `InvalidAccessKeyId` / `SignatureDoesNotMatch` | Wrong `TIGRIS_ACCESS_KEY_ID` / `TIGRIS_SECRET_ACCESS_KEY`, or wrong endpoint/region | Re-copy the key pair, use `TIGRIS_ENDPOINT=https://t3.storage.dev` and `TIGRIS_REGION=auto`. |
| Browser upload fails with CORS error | Bucket CORS missing frontend origin/headers | Configure bucket CORS `PUT`/`GET`/`HEAD` with `Content-Type`, `Content-Length`, `Range`. |
| Presigned PUT returns 403 with correct key | Request headers differ from signed headers | Send exactly the `headers` returned by `/upload/presign` (including `Content-Type`; do not add/override content-length). |
| Old messages/avatars return 404 | DBByte objects not copied, or wrong key/bucket | Run/rerun the migration with `--verify-db`; check the report for missing keys. |
| `NoSuchUpload` during multipart complete | Upload already completed or aborted/expired | The backend treats an existing completed object as success; restart the upload if the object is missing. |
| `Tigris storage is not configured` (503) | One of the five `TIGRIS_*` variables is missing | Set all five backend variables and restart. |
| Migration reports `conflict` | Destination already has an object with different size/ETag | Inspect report; verify which version is correct before using `--overwrite`. |
| `storage:verify` exits 2 | Credentials not present in the selected env file | Pass `--env-file=<path>` or set `TIGRIS_*` in the environment. |
| `POST /upload/download-url` returns 400 for old messages | Legacy URL format not recognized | Update backend to the current resolver (accepts Tigris path/virtual-hosted URLs, `s3.dbbyte.com/<bucket>/<key>`, legacy `S3_*`, and raw keys). If it persists, log the `fileUrl` and key; do not bypass validation. |
| `POST /upload/presign` returns 502 | Multipart creation failed (permissions/timeout/provider error) | The backend now falls back to single-PUT presign on the same request; check Suga logs for `multipart create storage error` and fix Tigris permissions (`ReadWrite`). Single-PUT still requires bucket `PutObject`. |
| Browser reports CORS error only on 502 | Proxy/platform-generated 502 bypasses Express CORS headers | Express emits CORS headers on all its responses (verify with OPTIONS/POST unauthenticated probes). Investigate backend errors/timeouts in Suga logs; eliminate 502s rather than weakening CORS. |

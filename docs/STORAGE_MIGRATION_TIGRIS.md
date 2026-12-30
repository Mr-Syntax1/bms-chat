# BMS Chat Object Storage — Tigris-Only Operations & Legacy Migration

This document covers the Tigris-only storage architecture, the one-off legacy
object migration, deployment order, verification, and troubleshooting.

Official Tigris references:

- Main docs: https://www.tigrisdata.com/docs/
- S3 compatibility: https://www.tigrisdata.com/docs/sdks/s3/
- AWS JavaScript SDK guide: https://www.tigrisdata.com/docs/sdks/s3/aws-js-sdk
- Presigned URLs: https://www.tigrisdata.com/docs/objects/presigned
- Access keys: https://www.tigrisdata.com/docs/iam/manage-access-key

## 1. Architecture summary

Tigris is the **only** object storage provider in the application runtime.

The backend keeps the existing `@aws-sdk/client-s3` and
`@aws-sdk/s3-request-presigner` stack and points it at Tigris's S3-compatible
endpoint. This supports:

- presigned PUT uploads and presigned GET downloads;
- presigned multipart upload part URLs;
- server-side `ListParts` / `CompleteMultipartUpload` / `AbortMultipartUpload`;
- `HeadObject`, `PutObject`, `GetObject`, `DeleteObject`;
- Sharp avatar processing that writes WebP objects server-side.

Tigris configuration lives in `backend/src/config/s3.js` and is mapped
explicitly from `TIGRIS_*` environment variables. The S3 client uses
`forcePathStyle: false` (virtual-hosted style) with `region: auto`.
Storage operations live in `backend/src/services/storageService.js`.

There is no runtime provider selection, no legacy provider client, and no
legacy URL fallback. MongoDB references must use canonical/virtual-hosted
Tigris URLs or raw object keys.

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
  virtual-hosted Tigris URLs and raw keys, validates `Upload` ownership/room
  membership, verifies the object exists in Tigris with `HeadObject`, and
  returns a short-lived presigned GET URL (3600 seconds).
- **Avatars:** `POST /upload/avatar/presign` → direct PUT to a per-user temp
  prefix → `POST /upload/avatar/complete` downloads the temp object, validates
  and resizes with Sharp to 256×256 and 48×48 WebP, uploads both objects to
  Tigris, updates the user, and removes old objects. Avatar reads go through
  `GET /upload/avatar/:userId`, which requires auth and redirects to a
  short-lived Tigris signed URL.
- **Deletion/lifecycle:** message deletion and stale-upload cleanup resolve keys
  from normalized message/user/upload records and delete unreferenced objects.
  Multipart uploads are aborted during cleanup/abort.

## 2. Environment variables

All storage variables are **backend-only**. Never place them in `VITE_*`
variables or any browser code.

Required for the Tigris-only runtime:

| Variable | Example | Notes |
|---|---|---|
| `TIGRIS_ENDPOINT` | `https://t3.storage.dev` | S3 endpoint used by the SDK |
| `TIGRIS_REGION` | `auto` | Signing/configuration region |
| `TIGRIS_BUCKET` | `bms-chat-storage` | Private bucket name |
| `TIGRIS_ACCESS_KEY_ID` | `tid_...` | Tigris access key ID |
| `TIGRIS_SECRET_ACCESS_KEY` | `tsec_...` | Tigris secret access key |

These five variables are the complete storage configuration for production.
`backend/.env.example` contains only these Tigris variables.

The one-off migration script additionally reads legacy source variables from
its own job environment (never required by the production server and never
read by `backend/src`):

| Variable | Example | Notes |
|---|---|---|
| `DBBYTE_ENDPOINT` | `https://s3.dbbyte.com` | Default if omitted |
| `DBBYTE_ACCESS_KEY_ID` | `...` | Legacy source access key ID |
| `DBBYTE_API_KEY` | `...` | Legacy source S3 secret/API key |
| `DBBYTE_BUCKET_NAME` | `...` | Legacy source bucket |

Do not commit real values. Do not set legacy source variables in the
production backend environment.

## 3. Tigris bucket setup

1. Open the Tigris console at https://console.storage.dev and create a private
   bucket (for the current deployment: `bms-chat-storage`).
2. Create an access key pair (`tid_...` / `tsec_...`).
3. Grant the access key **ReadWrite** access to the bucket. The runtime needs
   `GetObject`, `PutObject`, `DeleteObject`, `HeadObject`, and multipart
   operations (`CreateMultipartUpload`, `UploadPart`, `ListParts`,
   `CompleteMultipartUpload`, `AbortMultipartUpload`). An Admin key is not
   required for the application runtime. `ListBucket` is optional for runtime
   diagnostics (the migration script lists the legacy source bucket, not the
   Tigris destination).
4. Configure bucket CORS so the browser can use presigned URLs from the
   frontend origin(s). Required production origin:
   `https://bms-chat.borhan13.workers.dev`. Methods: `PUT`, `GET`, `HEAD`.
   Allowed headers must include `Content-Type`, `Content-Length`, and `Range`.
   Example AWS CLI configuration:

```bash
aws s3api put-bucket-cors \
  --endpoint-url https://t3.storage.dev \
  --bucket bms-chat-storage \
  --cors-configuration '{
    "CORSRules": [{
      "AllowedOrigins": [
        "https://bms-chat.borhan13.workers.dev"
      ],
      "AllowedMethods": ["PUT", "GET", "HEAD"],
      "AllowedHeaders": ["Content-Type", "Content-Length", "Range"],
      "ExposeHeaders": ["ETag", "Content-Type", "Content-Length", "Content-Range", "Accept-Ranges"],
      "MaxAgeSeconds": 3600
    }]
  }'
```

Keep the bucket private; no public-read ACL or public policy is required. Add
other exact production origins only if they are actually used; do not use a
wildcard origin.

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

## 5. Legacy DBByte → Tigris data migration

The one-off migration script is
`backend/scripts/migrate-dbbyte-to-tigris.js` (`npm run migrate:dbbyte`).
It is the only place that constructs a legacy DBByte client, and that client
lives inside the script, not in `backend/src`. No production runtime code
imports or reads legacy storage configuration.

### What it does

- Lists every object in the legacy source bucket (optionally limited by
  `--prefix` / `--limit`).
- Copies each object to Tigris with the **same key**.
- Preserves content type, content length, content disposition, content
  encoding, content language, cache control, and user metadata.
- Never deletes anything from the legacy source. Keep source objects until
  the migration and deployment are verified.
- Is idempotent: rerunning skips objects already present in Tigris with
  matching size/ETag. Interrupted runs can be rerun safely; each object copy is
  an atomic `PutObject` under the same key (no duplicate objects).
- Verifies the destination after each copy: compares size, computes MD5/SHA-256
  of the streamed source bytes, and checks the destination ETag against the
  streamed MD5 (for single-part destination objects; this also validates
  composite/multipart source objects). Source simple ETags are checked against
  the streamed MD5 as well. Otherwise it verifies size and records both hashes.
- Reports conflicts (destination exists with different size/ETag) instead of
  overwriting unless `--overwrite` is explicitly passed.
- Reports references that belong to other older providers (for example older
  S3 or Upstash URLs) as `unrecognizedReferences`; it never silently skips them
  and never treats them as the legacy DBByte source. Handle those separately
  before/with the cutover if they still need to be served.
- With `--verify-db`, scans MongoDB `Message` (excluding messages deleted for
  everyone), completed `Upload`, and `User` records:
  - verifies every referenced key exists in Tigris;
  - rewrites legacy source URLs in `Message.fileUrl` / `thumbnailUrl` (and any
    legacy URL stored in key fields) to canonical Tigris URLs
    (`${TIGRIS_ENDPOINT}/${TIGRIS_BUCKET}/${key}`) or raw keys;
  - backfills missing `Message.fileKey` / `thumbnailKey` values and missing
    completed `Upload` authorization records for verified message file keys,
    derived from the message's sender/room/metadata;
  - **only updates a reference or creates an `Upload` record after
    `HeadObject` verifies the Tigris object**;
  - uses conditional updates and records concurrent changes/failures;
  - leaves failed/missing references untouched and marks the run as failed;
  - records unrecognized stored references instead of silently skipping them;
  - is idempotent: already-migrated canonical URLs are not rewritten again.
- Writes a JSON report (default
  `backend/migration-dbbyte-to-tigris-report.json`, gitignored) with object
  counts, per-object results, database verification results, MongoDB field
  updates, failures, and missing/unrecognized references. Reports contain keys
  and metadata, never credentials.

### Running it

Provide the legacy source variables in the migration job environment (or a
temporary env file) together with the Tigris destination variables:

```bash
cd backend

# 1) Validate configuration and see what would be copied / rewritten (no writes)
npm run migrate:dbbyte -- --dry-run
npm run migrate:dbbyte -- --dry-run --verify-db

# 2) Trial a small prefix/limit
npm run migrate:dbbyte -- --limit=10

# 3) Full copy + MongoDB reference rewrite/verification
npm run migrate:dbbyte -- --verify-db

# Optional: explicit report path / env file
npm run migrate:dbbyte -- --verify-db --env-file=./.env.migration --report=./migration-report.json
```

Use `--limit` on a production-sized bucket only for a smoke test. The final run
without `--limit` copies everything (already copied objects are skipped).

If the script reports `conflict`, `failed`, missing references, failed updates,
or unrecognized references, inspect the JSON report, resolve the cause, and
rerun. Conflicts are not overwritten unless you intentionally pass
`--overwrite`. The script exits non-zero when problems remain.

**Do not delete legacy source objects after this step.** They are the rollback
copy until the cutover is verified.

### Removing legacy configuration

After the migration report is clean and production has been verified:

1. Remove `DBBYTE_*` from any migration job environment/secret store.
2. Delete legacy `S3_*`/`DBBYTE_*` entries from deployment configuration and
   local `.env` files. The production runtime never reads them.
3. Keep legacy source objects until the rollback window has passed.

## 6. Verification

### Offline logic checks (no network / no MongoDB)

```bash
cd backend
npm run storage:test
```

Covers key validation/traversal rejection, canonical Tigris URL round-trip,
virtual-hosted Tigris URL resolution, rejection of legacy DBByte/S3 URLs at
runtime, avatar temp key validation, upload-owner access primitive,
invalid-key rejection, presigned Tigris URL shape, static scan proving no
DBByte/S3 runtime references exist, Tigris-only `S3Client` usage, and migration
helper safety (reference parse/target, verification gate, idempotency).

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

> **Clock requirement:** SigV4 presigned URLs are time-sensitive. The machine
> running the backend or the test must have a synchronized system clock (NTP).
> A clock behind/ahead of Tigris time causes `403 AccessDenied — Request has
> expired` on presigned PUT/part URLs even with correct credentials. Sync the
> host clock and rerun the test; do not work around this in application code.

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

1. Create/configure the private Tigris bucket, CORS for
   `https://bms-chat.borhan13.workers.dev`, and a ReadWrite access key.
2. Set `TIGRIS_*` in the backend environment. Run
   `npm run storage:verify` and confirm all checks pass.
3. In a migration job (with legacy source variables and `MONGODB_URI`), run
   `npm run migrate:dbbyte -- --dry-run --verify-db`, then the full migration
   with `--verify-db`. Confirm no missing references, no failed updates, no
   conflicts and no failures. Confirm the report shows legacy URLs rewritten to
   Tigris URLs.
4. Deploy the updated backend. New uploads always target Tigris; the backend
   has no legacy fallback.
5. Verify:
   - new file upload (small files single PUT; large files multipart with
     single-PUT fallback) shows in chat and downloads via signed URL;
   - an old migrated message file and an old avatar load from Tigris;
   - avatar crop upload produces `image/webp` objects and replaces the old
     avatar;
   - an unauthorized user cannot download another user's private file through
     `/upload/download-url`;
   - deleting a test message removes its object.
6. After verification, remove legacy source variables/credentials from all
   runtime environments and plan deletion of the legacy bucket.

Frontend code needs no provider-specific changes: it stores/uses the
backend-issued `publicUrl` as an opaque identifier and always exchanges it for
a signed URL through the backend.

## 8. Rollback plan

If the cutover fails after new Tigris uploads exist:

1. New objects uploaded to Tigris are not in the legacy provider. If they must
   be preserved, copy them back or keep a Tigris-capable backend available
   before rolling back fully.
2. Legacy source objects were never deleted and keep their original keys.
3. MongoDB references that were already rewritten to canonical Tigris URLs
   point at the Tigris bucket; restore them from the migration report
   (`databaseVerification.updates` contains `from`/`to` values) or a database
   backup if reverting to an old build.
4. Keep a backup of the migration report and a MongoDB snapshot taken before
   the `--verify-db` run until the cutover is final.

## 9. Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| `403 AccessDenied — Request has expired` on presigned PUT/part URL | Host clock is not synchronized with Tigris | Enable NTP / sync the system clock, then rerun `npm run storage:verify`. This is an infrastructure issue, not a code bug. |
| `403 Access Denied` on `HeadBucket`, `ListObjectsV2`, PUT, or multipart (not expired) | Access key lacks permission/bucket role for the bucket | In Tigris console grant the key **ReadWrite** access to the bucket (or attach a policy allowing the required S3 actions). Verify with `npm run storage:verify`. |
| `InvalidAccessKeyId` / `SignatureDoesNotMatch` | Wrong `TIGRIS_ACCESS_KEY_ID` / `TIGRIS_SECRET_ACCESS_KEY`, or wrong endpoint/region | Re-copy the key pair, use `TIGRIS_ENDPOINT=https://t3.storage.dev` and `TIGRIS_REGION=auto`. |
| Browser upload fails with CORS error | Bucket CORS missing frontend origin/headers | Configure bucket CORS `PUT`/`GET`/`HEAD` with `Content-Type`, `Content-Length`, `Range` for the exact frontend origin. |
| Presigned PUT returns 403 with correct key and synced clock | Request headers differ from signed headers | Send exactly the `headers` returned by `/upload/presign` (including `Content-Type`; do not add/override content-length). |
| Old messages/avatars return 404 after cutover | Legacy objects not copied, or `--verify-db` not completed | Run/rerun `npm run migrate:dbbyte -- --verify-db`; check the report for missing keys. Do not deploy runtime before migration completes. |
| Old messages return 400 on `/upload/download-url` | Stored URL is still a legacy DBByte/S3 URL | Runtime no longer accepts legacy URLs. Rerun `--verify-db` to rewrite references after objects exist in Tigris; inspect `unrecognizedReferences` in the report. |
| `NoSuchUpload` during multipart complete | Upload already completed or aborted/expired | The backend treats an existing completed object as success; restart the upload if the object is missing. |
| `Tigris storage is not configured` (503) | One of the five `TIGRIS_*` variables is missing | Set all five backend variables and restart. |
| Migration reports `conflict` | Destination already has an object with different size/ETag | Inspect report; verify which version is correct before using `--overwrite`. |
| `storage:verify` exits 2 | Credentials not present in the selected env file | Pass `--env-file=<path>` or set `TIGRIS_*` in the environment. |
| `POST /upload/presign` returns 502 | Multipart creation failed (permissions/timeout/provider error) | The backend falls back to single-PUT presign on the same request; check logs for `multipart create storage error` and fix Tigris permissions (`ReadWrite`). |

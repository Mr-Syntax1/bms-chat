#!/usr/bin/env node
/**
 * Safe, repeatable legacy DBByte -> Tigris object migration.
 *
 * This script is the ONLY place that knows how to read DBByte. DBByte is not a
 * runtime storage provider: production code only talks to Tigris.
 *
 * - Copies every source object to Tigris with the SAME key.
 * - Preserves content type, length, disposition, encoding, language, cache
 *   control and user metadata.
 * - Never deletes anything from DBByte.
 * - Idempotent: reruns skip objects already present with a matching size/ETag.
 * - Per-object atomic PutObject, so an interrupted run can simply be rerun.
 * - Verifies destination size/ETag before touching MongoDB.
 * - Rewrites legacy DBByte URLs in MongoDB to canonical Tigris URLs only after
 *   the corresponding Tigris object is verified to exist.
 *
 * Usage:
 *   node scripts/migrate-dbbyte-to-tigris.js [options]
 *
 * Options:
 *   --dry-run              Inspect/verify only; do not copy or update MongoDB.
 *   --overwrite            Replace destination objects that conflict.
 *   --prefix=<prefix>      Only migrate keys beginning with prefix.
 *   --limit=<n>            Stop after n source keys (useful for a trial run).
 *   --concurrency=<n>      Parallel copies (default 2).
 *   --report=<path>        JSON report path (default backend/migration-...report.json).
 *   --env-file=<path>      Env file to load (default backend/.env).
 *   --verify-db            Update legacy MongoDB references and verify every
 *                          referenced key exists in Tigris.
 *   --help                 Show this help.
 */
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { Transform } from 'node:stream';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import {
  S3Client,
  ListObjectsV2Command,
  HeadObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
} from '@aws-sdk/client-s3';
import { getTigrisConfig, getS3Client } from '../src/config/s3.js';
import { isValidStorageKey } from '../src/services/storageService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '..');

export const DEFAULT_DBBYTE_ENDPOINT = 'https://s3.dbbyte.com';
const LEGACY_DBBYTE_HOST = 's3.dbbyte.com';

function normalizeEndpoint(value) {
  return String(value || '').trim().replace(/\/+$/, '');
}

function normalizeValue(value) {
  return String(value || '').trim();
}

/**
 * Isolated DBByte source configuration for the one-off migration only. This is
 * intentionally not exported from src/config/s3.js and is never loaded by the
 * production server.
 */
export function getDbbyteSourceConfig(env = process.env) {
  const endpoint = normalizeEndpoint(env.DBBYTE_ENDPOINT) || DEFAULT_DBBYTE_ENDPOINT;
  const accessKeyId = normalizeValue(env.DBBYTE_ACCESS_KEY_ID);
  const secretAccessKey = normalizeValue(env.DBBYTE_API_KEY);
  const bucket = normalizeValue(env.DBBYTE_BUCKET_NAME);
  return {
    endpoint,
    region: 'auto',
    bucket,
    accessKeyId,
    secretAccessKey,
    configured: Boolean(accessKeyId && secretAccessKey && bucket),
  };
}

function createDbbyteSourceClient(config) {
  return new S3Client({
    region: config.region,
    endpoint: config.endpoint,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
    // DBByte's S3 API was used with path-style addressing.
    forcePathStyle: true,
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
  });
}

export function buildTigrisReferenceUrl(key, dest) {
  if (!isValidStorageKey(key)) return null;
  return `${dest.endpoint}/${dest.bucket}/${key}`;
}

/**
 * Parse a stored reference value (URL or raw key) for migration purposes.
 * Recognizes only:
 * - the legacy DBByte source host/bucket,
 * - the active Tigris canonical/virtual-hosted URL,
 * - plain validated object keys.
 */
export function parseReferenceValue(value, { source, dest }) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  if (!/^https?:\/\//i.test(trimmed)) {
    return isValidStorageKey(trimmed) ? { key: trimmed, kind: 'key' } : null;
  }

  let url;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }

  const host = url.host.toLowerCase();
  const sourceHost = new URL(source.endpoint).host.toLowerCase();
  if (host === sourceHost || host === LEGACY_DBBYTE_HOST) {
    const segments = url.pathname.split('/').filter(Boolean);
    if (segments.length < 2) return null;
    const [bucket, ...keySegments] = segments;
    if (bucket !== source.bucket) return null;
    const key = keySegments.join('/');
    return isValidStorageKey(key) ? { key, kind: 'dbbyte' } : null;
  }

  const destBase = `${dest.endpoint}/${dest.bucket}/`;
  if (trimmed.startsWith(destBase)) {
    const key = trimmed.slice(destBase.length).split(/[?#]/)[0];
    return isValidStorageKey(key) ? { key, kind: 'tigris' } : null;
  }

  const destHost = new URL(dest.endpoint).host.toLowerCase();
  const destVirtualHost = `${dest.bucket}.${destHost}`.toLowerCase();
  if (host === destVirtualHost) {
    const key = url.pathname.replace(/^\/+/, '');
    return isValidStorageKey(key) ? { key, kind: 'tigris' } : null;
  }

  return null;
}

/**
 * Compute the new value for a reference field, or null when it already uses
 * the final Tigris representation.
 */
export function planReferenceTarget({ kind, key, value, dest }) {
  const current = typeof value === 'string' ? value.trim() : value;
  const target = kind === 'url' ? buildTigrisReferenceUrl(key, dest) : key;
  if (!target) return null;
  return current === target ? null : target;
}

/**
 * A reference may only be rewritten after the destination object has been
 * verified in Tigris. Failed or skipped object copies must never corrupt the
 * stored reference.
 */
export function planVerifiedReferenceUpdate({ value, kind, key, dest, verified }) {
  if (!verified) return null;
  return planReferenceTarget({ kind, key, value, dest });
}

function parseArgs(argv) {
  const opts = {
    dryRun: false,
    overwrite: false,
    prefix: '',
    limit: 0,
    concurrency: 2,
    report: path.join(backendRoot, 'migration-dbbyte-to-tigris-report.json'),
    envFile: path.join(backendRoot, '.env'),
    verifyDb: false,
    help: false,
  };

  for (const arg of argv) {
    if (arg === '--dry-run') opts.dryRun = true;
    else if (arg === '--overwrite') opts.overwrite = true;
    else if (arg === '--verify-db') opts.verifyDb = true;
    else if (arg === '--help' || arg === '-h') opts.help = true;
    else if (arg.startsWith('--prefix=')) opts.prefix = arg.slice('--prefix='.length);
    else if (arg.startsWith('--limit=')) opts.limit = Number(arg.slice('--limit='.length));
    else if (arg.startsWith('--concurrency=')) opts.concurrency = Number(arg.slice('--concurrency='.length));
    else if (arg.startsWith('--report=')) opts.report = path.resolve(arg.slice('--report='.length));
    else if (arg.startsWith('--env-file=')) opts.envFile = path.resolve(arg.slice('--env-file='.length));
    else throw new Error(`Unknown argument: ${arg}`);
  }

  if (!Number.isInteger(opts.limit) || opts.limit < 0) throw new Error('--limit must be a non-negative integer');
  if (!Number.isInteger(opts.concurrency) || opts.concurrency < 1 || opts.concurrency > 16) {
    throw new Error('--concurrency must be an integer between 1 and 16');
  }
  return opts;
}

function printHelp() {
  console.log(`DBByte -> Tigris migration

This is a one-off migration tool, not a runtime storage provider. DBByte is
never used by the application after migration.

Required source env (migration job only):
  DBBYTE_ENDPOINT         (default https://s3.dbbyte.com)
  DBBYTE_ACCESS_KEY_ID
  DBBYTE_API_KEY
  DBBYTE_BUCKET_NAME

Required destination env:
  TIGRIS_ENDPOINT
  TIGRIS_REGION           (auto)
  TIGRIS_BUCKET
  TIGRIS_ACCESS_KEY_ID
  TIGRIS_SECRET_ACCESS_KEY

Examples:
  node scripts/migrate-dbbyte-to-tigris.js --dry-run
  node scripts/migrate-dbbyte-to-tigris.js --limit=10
  node scripts/migrate-dbbyte-to-tigris.js --verify-db
  node scripts/migrate-dbbyte-to-tigris.js --dry-run --verify-db
`);
}

function isNotFound(err) {
  const status = err?.$metadata?.httpStatusCode;
  return err?.name === 'NotFound'
    || err?.name === 'NoSuchKey'
    || err?.name === 'NoSuchBucket'
    || status === 404;
}

function normalizeEtag(value) {
  return String(value || '').replace(/^W\//, '').replace(/^"|"$/g, '');
}

function isSimpleEtag(value) {
  return /^[a-f0-9]{32}$/i.test(value);
}

export function destinationMatchesSource(sourceHead, destinationHead) {
  if (!sourceHead || !destinationHead) return false;
  const sameSize = sourceHead.ContentLength == null
    || Number(destinationHead.ContentLength) === Number(sourceHead.ContentLength);
  const sourceEtag = normalizeEtag(sourceHead.ETag);
  const destinationEtag = normalizeEtag(destinationHead.ETag);
  const etagsComparable = isSimpleEtag(sourceEtag) && isSimpleEtag(destinationEtag);
  const sameEtag = !etagsComparable || sourceEtag === destinationEtag;
  return sameSize && sameEtag;
}

async function headOrNull(client, bucket, key) {
  try {
    return await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
  } catch (err) {
    if (isNotFound(err)) return null;
    throw err;
  }
}

async function* listSourceKeys(client, bucket, prefix) {
  let token;
  do {
    const page = await client.send(new ListObjectsV2Command({
      Bucket: bucket,
      Prefix: prefix || undefined,
      ContinuationToken: token,
    }));
    for (const item of page.Contents || []) {
      if (item.Key) yield item.Key;
    }
    token = page.IsTruncated ? page.NextContinuationToken : undefined;
  } while (token);
}

function copyMetadata(head) {
  const result = {};
  if (head.ContentLength != null) result.ContentLength = head.ContentLength;
  if (head.ContentType) result.ContentType = head.ContentType;
  if (head.ContentDisposition) result.ContentDisposition = head.ContentDisposition;
  if (head.ContentEncoding) result.ContentEncoding = head.ContentEncoding;
  if (head.ContentLanguage) result.ContentLanguage = head.ContentLanguage;
  if (head.CacheControl) result.CacheControl = head.CacheControl;
  if (head.Metadata && Object.keys(head.Metadata).length) result.Metadata = head.Metadata;
  return result;
}

async function copyObject({ sourceClient, destClient, source, dest, key, sourceHead }) {
  const getResult = await sourceClient.send(new GetObjectCommand({
    Bucket: source.bucket,
    Key: key,
  }));
  if (!getResult.Body) throw new Error('Source object body missing');

  let bytes = 0;
  const sha256 = crypto.createHash('sha256');
  const md5 = crypto.createHash('md5');
  const counter = new Transform({
    transform(chunk, _encoding, callback) {
      bytes += chunk.length;
      sha256.update(chunk);
      md5.update(chunk);
      callback(null, chunk);
    },
  });

  await destClient.send(new PutObjectCommand({
    Bucket: dest.bucket,
    Key: key,
    Body: getResult.Body.pipe(counter),
    ...copyMetadata(sourceHead),
  }));

  const destinationHead = await headOrNull(destClient, dest.bucket, key);
  if (!destinationHead) throw new Error('Destination object missing after copy');

  if (sourceHead.ContentLength != null
    && Number(destinationHead.ContentLength) !== Number(sourceHead.ContentLength)) {
    throw new Error(`Size mismatch after copy (source ${sourceHead.ContentLength}, destination ${destinationHead.ContentLength})`);
  }
  if (sourceHead.ContentLength != null
    && bytes !== Number(sourceHead.ContentLength)) {
    throw new Error(`Streamed byte count mismatch (source head ${sourceHead.ContentLength}, read ${bytes})`);
  }

  const computedMd5 = md5.digest('hex');
  const computedSha256 = sha256.digest('hex');
  const sourceEtag = normalizeEtag(sourceHead.ETag);
  const destinationEtag = normalizeEtag(destinationHead.ETag);
  let verification = 'size';
  if (isSimpleEtag(destinationEtag)) {
    if (destinationEtag !== computedMd5) {
      throw new Error('Destination ETag does not match MD5 of the streamed source bytes');
    }
    if (isSimpleEtag(sourceEtag) && sourceEtag !== computedMd5) {
      throw new Error(`Source ETag does not match MD5 of the streamed bytes (source ${sourceEtag})`);
    }
    verification = isSimpleEtag(sourceEtag) ? 'size+md5+source-etag' : 'size+md5';
  }

  return {
    bytes,
    md5: computedMd5,
    sha256: computedSha256,
    verification,
    destination: {
      contentLength: destinationHead.ContentLength ?? null,
      contentType: destinationHead.ContentType ?? null,
      etag: destinationHead.ETag ?? null,
    },
  };
}

async function runPool(items, worker, concurrency) {
  const results = new Array(items.length);
  let cursor = 0;
  let completed = 0;
  const total = items.length;

  async function runner() {
    while (true) {
      const index = cursor;
      cursor += 1;
      if (index >= items.length) return;
      results[index] = await worker(items[index], index, () => {
        completed += 1;
        process.stdout.write(`\r[migrate] ${completed}/${total} processed`);
      });
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, Math.max(items.length, 1)) }, runner),
  );
  if (total > 0) process.stdout.write('\n');
  return results;
}

async function migrateOne({ key, index, source, dest, sourceClient, destClient, opts, tick }) {
  const startedAt = Date.now();
  const result = { key, status: 'failed', startedAt: new Date().toISOString() };
  try {
    const sourceHead = await sourceClient.send(new HeadObjectCommand({
      Bucket: source.bucket,
      Key: key,
    }));
    result.size = sourceHead.ContentLength ?? null;
    result.contentType = sourceHead.ContentType ?? null;

    const destinationHead = await headOrNull(destClient, dest.bucket, key);
    if (destinationHead) {
      const sameSize = sourceHead.ContentLength == null
        || Number(destinationHead.ContentLength) === Number(sourceHead.ContentLength);
      if (destinationMatchesSource(sourceHead, destinationHead) && !opts.overwrite) {
        result.status = 'skipped';
        result.reason = 'destination already matches source';
        return result;
      }
      if (!opts.overwrite) {
        result.status = 'conflict';
        result.reason = sameSize
          ? 'destination exists with a different ETag'
          : 'destination exists with a different size';
        result.destination = {
          size: destinationHead.ContentLength ?? null,
          etag: destinationHead.ETag ?? null,
        };
        return result;
      }
    }

    if (opts.dryRun) {
      result.status = 'would-copy';
      return result;
    }

    const copied = await copyObject({
      sourceClient,
      destClient,
      source,
      dest,
      key,
      sourceHead,
    });
    result.status = 'copied';
    result.bytes = copied.bytes;
    result.md5 = copied.md5;
    result.sha256 = copied.sha256;
    result.verification = copied.verification;
    result.destination = copied.destination;
    return result;
  } catch (err) {
    result.error = err?.message || String(err);
    return result;
  } finally {
    result.durationMs = Date.now() - startedAt;
    tick();
  }
}

export function summarizeDatabaseMigration(result) {
  if (!result || result.skipped) return result;
  const updateCounts = { updated: 0, planned: 0, skipped: 0 };
  for (const update of result.updates || []) {
    if (update.status === 'updated' || update.status === 'created') updateCounts.updated += 1;
    else if (update.status === 'would-update' || update.status === 'would-create') updateCounts.planned += 1;
    else updateCounts.skipped += 1;
  }
  return {
    ...result,
    updateCounts,
    ok: (result.missing?.length || 0) === 0
      && (result.failedUpdates?.length || 0) === 0
      && (result.unrecognizedReferences?.length || 0) === 0,
  };
}

function referenceFieldsForCollection(name) {
  if (name === 'Message') {
    return [
      ['fileUrl', 'url'],
      ['thumbnailUrl', 'url'],
      ['fileKey', 'key'],
      ['thumbnailKey', 'key'],
    ];
  }
  if (name === 'User') {
    return [
      ['avatarKey', 'key'],
      ['avatarThumbKey', 'key'],
    ];
  }
  return [['key', 'key']];
}

async function migrateDatabaseReferences({ source, dest, destClient, dryRun }) {
  if (!process.env.MONGODB_URI) {
    return { skipped: true, reason: 'MONGODB_URI is not set' };
  }

  const mongoose = (await import('mongoose')).default;
  const { Message } = await import('../src/models/Message.js');
  const { Upload } = await import('../src/models/Upload.js');
  const { User } = await import('../src/models/User.js');

  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });

  const references = new Map();
  const addReference = (key, label) => {
    if (!key) return;
    if (!references.has(key)) references.set(key, new Set());
    references.get(key).add(label);
  };

  const updates = [];
  const failedUpdates = [];
  const unrecognizedReferences = [];
  const verifiedCache = new Map();
  const messageUploadBackfills = new Map();

  async function isVerifiedInTigris(key) {
    if (!verifiedCache.has(key)) {
      const head = await headOrNull(destClient, dest.bucket, key).catch(() => null);
      verifiedCache.set(key, Boolean(head));
    }
    return verifiedCache.get(key);
  }

  async function processDocuments({
    model,
    collectionName,
    documents,
    labelPrefix,
  }) {
    for (const doc of documents) {
      const changes = [];
      const fields = referenceFieldsForCollection(collectionName);
      const keyBackfillFields = collectionName === 'Message'
        ? { fileKey: 'fileUrl', thumbnailKey: 'thumbnailUrl' }
        : {};
      for (const [field, fieldKind] of fields) {
        const storedValue = doc[field] ?? null;
        let parsed = null;
        let backfilledFrom = null;

        if ((storedValue === null || storedValue === '') && keyBackfillFields[field]) {
          const urlField = keyBackfillFields[field];
          const urlValue = doc[urlField];
          if (typeof urlValue === 'string' && urlValue) {
            const parsedUrl = parseReferenceValue(urlValue, { source, dest });
            if (parsedUrl) {
              parsed = { key: parsedUrl.key, kind: 'key-backfill' };
              backfilledFrom = urlField;
            }
          }
        } else if (storedValue) {
          parsed = parseReferenceValue(storedValue, { source, dest });
        }

        if (!parsed) {
          if (storedValue) {
            unrecognizedReferences.push({
              collection: collectionName,
              id: String(doc._id),
              field,
              value: typeof storedValue === 'string' ? storedValue.slice(0, 300) : storedValue,
            });
          }
          continue;
        }

        addReference(parsed.key, `${labelPrefix}:${field}`);
        const verified = await isVerifiedInTigris(parsed.key);
        if (collectionName === 'Message' && verified) {
          if (!doc.senderId) {
            failedUpdates.push({
              collection: 'Upload',
              id: String(doc._id),
              field: '(create)',
              key: parsed.key,
              error: 'Message senderId missing; cannot backfill Upload authorization record',
            });
          } else if (!messageUploadBackfills.has(parsed.key)) {
            const isThumbnail = field === 'thumbnailUrl' || field === 'thumbnailKey';
            messageUploadBackfills.set(parsed.key, {
              userId: doc.senderId,
              roomName: doc.room,
              key: parsed.key,
              fileName: doc.fileName || null,
              mimeType: isThumbnail ? 'image/jpeg' : (doc.fileType || null),
              fileSize: isThumbnail ? undefined : (doc.fileSize ?? null),
            });
          }
        }

        // Never update a MongoDB reference before its Tigris object exists.
        const target = planVerifiedReferenceUpdate({
          kind: fieldKind,
          key: parsed.key,
          value: storedValue ?? '',
          dest,
          verified,
        });
        if (!target) continue;

        if (dryRun) {
          changes.push({
            field,
            from: storedValue,
            to: target,
            key: parsed.key,
            status: 'would-update',
            ...(backfilledFrom ? { backfilledFrom } : {}),
          });
          continue;
        }

        try {
          const result = await model.updateOne(
            { _id: doc._id, [field]: storedValue },
            { $set: { [field]: target } },
          );
          if (result.matchedCount === 1) {
            changes.push({
              field,
              from: storedValue,
              to: target,
              key: parsed.key,
              status: 'updated',
              ...(backfilledFrom ? { backfilledFrom } : {}),
            });
          } else {
            changes.push({
              field,
              from: storedValue,
              to: target,
              key: parsed.key,
              status: 'skipped-concurrent-change',
            });
          }
        } catch (err) {
          failedUpdates.push({
            collection: collectionName,
            id: String(doc._id),
            field,
            key: parsed.key,
            error: err?.message || String(err),
          });
        }
      }

      if (changes.length) {
        for (const change of changes) {
          updates.push({
            collection: collectionName,
            id: String(doc._id),
            ...change,
          });
        }
      }
    }
  }

  async function backfillUploadRecords() {
    for (const info of messageUploadBackfills.values()) {
      const existing = await Upload.findOne({ key: info.key }).select('status').lean();
      if (existing) {
        if (existing.status === 'completed') continue;
        if (dryRun) {
          updates.push({
            collection: 'Upload',
            id: String(existing._id),
            field: 'status',
            from: existing.status,
            to: 'completed',
            key: info.key,
            status: 'would-update',
          });
          continue;
        }
        try {
          const result = await Upload.updateOne(
            { _id: existing._id, status: existing.status },
            { $set: { status: 'completed', completedAt: new Date() } },
          );
          updates.push({
            collection: 'Upload',
            id: String(existing._id),
            field: 'status',
            from: existing.status,
            to: 'completed',
            key: info.key,
            status: result.matchedCount === 1 ? 'updated' : 'skipped-concurrent-change',
          });
        } catch (err) {
          failedUpdates.push({
            collection: 'Upload',
            id: String(existing._id),
            field: 'status',
            key: info.key,
            error: err?.message || String(err),
          });
        }
        continue;
      }

      if (dryRun) {
        updates.push({
          collection: 'Upload',
          id: null,
          field: '(create)',
          from: null,
          to: 'completed',
          key: info.key,
          status: 'would-create',
        });
        continue;
      }

      try {
        const created = await Upload.create({
          ...info,
          status: 'completed',
          completedAt: new Date(),
        });
        updates.push({
          collection: 'Upload',
          id: String(created._id),
          field: '(create)',
          from: null,
          to: 'completed',
          key: info.key,
          status: 'created',
        });
      } catch (err) {
        if (err?.code === 11000) {
          updates.push({
            collection: 'Upload',
            id: null,
            field: '(create)',
            from: null,
            to: 'completed',
            key: info.key,
            status: 'skipped-concurrent-change',
          });
        } else {
          failedUpdates.push({
            collection: 'Upload',
            id: null,
            field: '(create)',
            key: info.key,
            error: err?.message || String(err),
          });
        }
      }
    }
  }

  try {
    const messages = await Message.find({
      $or: [
        { fileKey: { $nin: [null, ''] } },
        { thumbnailKey: { $nin: [null, ''] } },
        { fileUrl: { $nin: [null, ''] } },
        { thumbnailUrl: { $nin: [null, ''] } },
      ],
    }).select('fileKey thumbnailKey fileUrl thumbnailUrl isDeletedForEveryone senderId room fileName fileType fileSize').lean();

    const activeMessages = messages.filter((message) => !message.isDeletedForEveryone);
    await processDocuments({
      model: Message,
      collectionName: 'Message',
      documents: activeMessages,
      labelPrefix: 'Message',
    });

    await backfillUploadRecords();

    // Pending upload records may be stale/unfinished and are not user-visible;
    // completed Upload records cover files that were actually sent.
    const uploads = await Upload.find({ status: 'completed' }).select('key status').lean();
    await processDocuments({
      model: Upload,
      collectionName: 'Upload',
      documents: uploads,
      labelPrefix: 'Upload',
    });

    const users = await User.find({
      $or: [
        { avatarKey: { $nin: [null, ''] } },
        { avatarThumbKey: { $nin: [null, ''] } },
      ],
    }).select('avatarKey avatarThumbKey').lean();
    await processDocuments({
      model: User,
      collectionName: 'User',
      documents: users,
      labelPrefix: 'User',
    });

    const keys = [...references.keys()];
    const missing = [];
    const chunkSize = 25;
    for (let offset = 0; offset < keys.length; offset += chunkSize) {
      const chunk = keys.slice(offset, offset + chunkSize);
      const heads = await Promise.all(
        chunk.map((key) => headOrNull(destClient, dest.bucket, key).catch(() => null)),
      );
      heads.forEach((head, index) => {
        if (!head) {
          missing.push({
            key: chunk[index],
            references: [...(references.get(chunk[index]) || [])].slice(0, 5),
          });
        }
      });
    }

    const result = {
      skipped: false,
      dryRun,
      messagesScanned: activeMessages.length,
      messagesSkippedDeleted: messages.length - activeMessages.length,
      uploadsScanned: uploads.length,
      usersScanned: users.length,
      referencedKeys: keys.length,
      verifiedKeys: keys.length - missing.length,
      missing,
      updates,
      failedUpdates,
      unrecognizedReferences,
    };
    return summarizeDatabaseMigration(result);
  } finally {
    await mongoose.disconnect().catch(() => {});
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    return;
  }

  dotenv.config({ path: opts.envFile, override: false });

  const source = getDbbyteSourceConfig();
  const dest = getTigrisConfig();

  if (!source.configured) {
    throw new Error('DBByte source is not configured. Set DBBYTE_ACCESS_KEY_ID, DBBYTE_API_KEY and DBBYTE_BUCKET_NAME (and optionally DBBYTE_ENDPOINT).');
  }
  if (!dest.configured) {
    throw new Error('Tigris destination is not configured. Set TIGRIS_ENDPOINT, TIGRIS_REGION, TIGRIS_BUCKET, TIGRIS_ACCESS_KEY_ID and TIGRIS_SECRET_ACCESS_KEY.');
  }
  if (source.endpoint === dest.endpoint && source.bucket === dest.bucket) {
    throw new Error('Source and destination point to the same endpoint/bucket');
  }

  const sourceClient = createDbbyteSourceClient(source);
  const destClient = getS3Client();

  console.log('[migrate] source:', { endpoint: source.endpoint, bucket: source.bucket });
  console.log('[migrate] destination:', { endpoint: dest.endpoint, bucket: dest.bucket });
  console.log('[migrate] options:', {
    dryRun: opts.dryRun,
    overwrite: opts.overwrite,
    prefix: opts.prefix || null,
    limit: opts.limit || null,
    concurrency: opts.concurrency,
    verifyDb: opts.verifyDb,
  });

  const keys = [];
  for await (const key of listSourceKeys(sourceClient, source.bucket, opts.prefix)) {
    keys.push(key);
    if (opts.limit && keys.length >= opts.limit) break;
  }

  console.log(`[migrate] source objects discovered: ${keys.length}`);

  const results = await runPool(
    keys,
    (key, index, tick) => migrateOne({
      key,
      index,
      source,
      dest,
      sourceClient,
      destClient,
      opts,
      tick,
    }),
    opts.concurrency,
  );

  const counts = results.reduce((acc, item) => {
    acc[item.status] = (acc[item.status] || 0) + 1;
    return acc;
  }, {});

  let dbVerification = null;
  if (opts.verifyDb) {
    console.log(`[migrate] ${opts.dryRun ? 'planning' : 'updating/verifying'} MongoDB references against Tigris...`);
    dbVerification = await migrateDatabaseReferences({
      source,
      dest,
      destClient,
      dryRun: opts.dryRun,
    });
    console.log('[migrate] DB verification:', dbVerification.skipped
      ? `skipped (${dbVerification.reason})`
      : {
        referencedKeys: dbVerification.referencedKeys,
        verifiedKeys: dbVerification.verifiedKeys,
        missing: dbVerification.missing.length,
        updateCounts: dbVerification.updateCounts,
        failedUpdates: dbVerification.failedUpdates.length,
        unrecognizedReferences: dbVerification.unrecognizedReferences.length,
      });
  }

  const report = {
    generatedAt: new Date().toISOString(),
    dryRun: opts.dryRun,
    source: { endpoint: source.endpoint, bucket: source.bucket },
    destination: { endpoint: dest.endpoint, bucket: dest.bucket },
    options: {
      prefix: opts.prefix || null,
      limit: opts.limit || null,
      concurrency: opts.concurrency,
      overwrite: opts.overwrite,
      verifyDb: opts.verifyDb,
    },
    counts,
    databaseVerification: dbVerification,
    items: results,
  };

  await fs.mkdir(path.dirname(opts.report), { recursive: true });
  await fs.writeFile(opts.report, `${JSON.stringify(report, null, 2)}\n`, 'utf8');

  console.log('[migrate] counts:', counts);
  const problems = results.filter((item) => item.status === 'failed' || item.status === 'conflict');
  if (problems.length) {
    console.log('[migrate] needs attention:');
    for (const problem of problems) {
      console.log(`  - ${problem.key}: ${problem.status}${problem.error ? ` (${problem.error})` : ''}${problem.reason ? ` (${problem.reason})` : ''}`);
    }
  }
  if (dbVerification && dbVerification.skipped === false && dbVerification.missing.length) {
    console.log('[migrate] referenced keys missing from Tigris:');
    for (const missing of dbVerification.missing.slice(0, 50)) {
      console.log(`  - ${missing.key} (${missing.references.join(', ')})`);
    }
    if (dbVerification.missing.length > 50) {
      console.log(`  ... and ${dbVerification.missing.length - 50} more (see report)`);
    }
  }
  if (dbVerification && dbVerification.skipped === false && dbVerification.failedUpdates.length) {
    console.log(`[migrate] failed MongoDB updates: ${dbVerification.failedUpdates.length} (see report)`);
  }
  if (dbVerification && dbVerification.skipped === false && dbVerification.unrecognizedReferences.length) {
    console.log(`[migrate] unrecognized stored references: ${dbVerification.unrecognizedReferences.length} (see report)`);
  }
  console.log(`[migrate] report written to ${opts.report}`);

  const failed = (counts.failed || 0) + (counts.conflict || 0);
  const dbProblems = dbVerification && dbVerification.skipped === false
    ? dbVerification.missing.length
      + dbVerification.failedUpdates.length
      + dbVerification.unrecognizedReferences.length
    : 0;
  if (failed || dbProblems) process.exitCode = 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  main().catch((err) => {
    console.error('[migrate] fatal:', err?.message || err);
    process.exitCode = 1;
  });
}


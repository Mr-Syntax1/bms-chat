#!/usr/bin/env node
/**
 * Safe, repeatable DBByte -> Tigris object migration.
 *
 * - Copies every source object to Tigris with the SAME key.
 * - Never deletes anything from DBByte.
 * - Idempotent: reruns skip objects already present with a matching size/ETag.
 * - Per-object atomic PutObject, so an interrupted run can simply be rerun.
 * - Verifies destination size and ETag where comparable.
 * - Optional --verify-db checks MongoDB references resolve to destination keys.
 *
 * Usage:
 *   node scripts/migrate-dbbyte-to-tigris.js [options]
 *
 * Options:
 *   --dry-run              Inspect/verify only; do not copy.
 *   --overwrite            Replace destination objects that conflict.
 *   --prefix=<prefix>      Only migrate keys beginning with prefix.
 *   --limit=<n>            Stop after n source keys (useful for a trial run).
 *   --concurrency=<n>      Parallel copies (default 2).
 *   --report=<path>        JSON report path (default backend/migration-...report.json).
 *   --env-file=<path>      Env file to load (default backend/.env).
 *   --verify-db            Check Message/Upload/User references in MongoDB too.
 *   --help                 Show this help.
 */
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { Transform } from 'node:stream';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import {
  ListObjectsV2Command,
  HeadObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
} from '@aws-sdk/client-s3';
import {
  getLegacyDbbyteConfig,
  getLegacyDbbyteClient,
  getTigrisConfig,
  getS3Client,
} from '../src/config/s3.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '..');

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

Required source env:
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
      const sourceEtag = normalizeEtag(sourceHead.ETag);
      const destinationEtag = normalizeEtag(destinationHead.ETag);
      const etagsComparable = isSimpleEtag(sourceEtag) && isSimpleEtag(destinationEtag);
      const sameEtag = !etagsComparable || sourceEtag === destinationEtag;

      if (sameSize && sameEtag && !opts.overwrite) {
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

async function verifyDatabaseReferences(source, dest, destClient) {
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

  const keyFromUrl = (value) => {
    if (typeof value !== 'string' || !value) return null;

    const destBase = `${dest.endpoint}/${dest.bucket}`;
    if (value.startsWith(`${destBase}/`)) {
      return value.slice(destBase.length + 1).split(/[?#]/)[0];
    }

    try {
      const url = new URL(value);
      const sourceHost = new URL(source.endpoint).host;
      const isSourceHost = url.host === sourceHost || url.host === 's3.dbbyte.com';
      if (!isSourceHost) return null;
      const segments = url.pathname.split('/').filter(Boolean);
      if (segments.length < 2) return null;
      const [bucket, ...keyParts] = segments;
      if (bucket !== source.bucket) return null;
      return keyParts.join('/');
    } catch {
      return null;
    }
  };

  try {
    const messages = await Message.find({
      $or: [
        { fileKey: { $nin: [null, ''] } },
        { thumbnailKey: { $nin: [null, ''] } },
        { fileUrl: { $nin: [null, ''] } },
        { thumbnailUrl: { $nin: [null, ''] } },
      ],
    }).select('fileKey thumbnailKey fileUrl thumbnailUrl isDeletedForEveryone').lean();

    for (const message of messages) {
      if (message.isDeletedForEveryone) continue;
      const id = String(message._id);
      addReference(message.fileKey, `Message:${id}:fileKey`);
      addReference(message.thumbnailKey, `Message:${id}:thumbnailKey`);
      addReference(keyFromUrl(message.fileUrl), `Message:${id}:fileUrl`);
      addReference(keyFromUrl(message.thumbnailUrl), `Message:${id}:thumbnailUrl`);
    }

    // Pending upload records may be stale/unfinished and are not user-visible;
    // message records above cover files that were actually sent.
    const uploads = await Upload.find({ status: 'completed' }).select('key status').lean();
    for (const upload of uploads) addReference(upload.key, `Upload:${String(upload._id)}:key`);

    const users = await User.find({
      $or: [
        { avatarKey: { $nin: [null, ''] } },
        { avatarThumbKey: { $nin: [null, ''] } },
      ],
    }).select('avatarKey avatarThumbKey').lean();
    for (const user of users) {
      addReference(user.avatarKey, `User:${String(user._id)}:avatarKey`);
      addReference(user.avatarThumbKey, `User:${String(user._id)}:avatarThumbKey`);
    }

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

    return {
      skipped: false,
      messagesScanned: messages.length,
      uploadsScanned: uploads.length,
      usersScanned: users.length,
      referencedKeys: keys.length,
      missing,
      ok: missing.length === 0,
    };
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

  const source = getLegacyDbbyteConfig();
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

  const sourceClient = getLegacyDbbyteClient();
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
    console.log('[migrate] verifying MongoDB references against Tigris...');
    dbVerification = await verifyDatabaseReferences(source, dest, destClient);
    console.log('[migrate] DB verification:', dbVerification.skipped
      ? `skipped (${dbVerification.reason})`
      : { referencedKeys: dbVerification.referencedKeys, missing: dbVerification.missing.length });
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
  console.log(`[migrate] report written to ${opts.report}`);

  const failed = (counts.failed || 0) + (counts.conflict || 0);
  const missingReferences = dbVerification && dbVerification.skipped === false
    ? dbVerification.missing.length
    : 0;
  if (failed || missingReferences) process.exitCode = 1;
}

main().catch((err) => {
  console.error('[migrate] fatal:', err?.message || err);
  process.exitCode = 1;
});

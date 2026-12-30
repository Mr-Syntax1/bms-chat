#!/usr/bin/env node
/**
 * Live Tigris integration smoke test. Uses only dedicated test keys and
 * deletes them afterwards. Never prints credentials or presigned URLs.
 *
 * Usage:
 *   node scripts/verify-storage.js [--env-file=<path>] [--skip-avatar] [--skip-multipart]
 *
 * Exit codes: 0 = passed, 1 = failure, 2 = not configured/skipped.
 */
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import sharp from 'sharp';
import { getTigrisConfig } from '../src/config/s3.js';
import {
  createDownloadUrl,
  createMultipartUpload,
  createPartUploadUrl,
  createUploadUrl,
  completeMultipartUpload,
  deleteStorageObject,
  headStorageObject,
  isStorageConfigured,
  listMultipartParts,
} from '../src/services/storageService.js';
import {
  deleteAvatarObjects,
  processAvatarBuffer,
} from '../src/services/avatarService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '..');

function parseArgs(argv) {
  const opts = {
    envFile: path.join(backendRoot, '.env'),
    skipAvatar: false,
    skipMultipart: false,
  };
  for (const arg of argv) {
    if (arg === '--skip-avatar') opts.skipAvatar = true;
    else if (arg === '--skip-multipart') opts.skipMultipart = true;
    else if (arg.startsWith('--env-file=')) opts.envFile = path.resolve(arg.slice('--env-file='.length));
    else throw new Error(`Unknown argument: ${arg}`);
  }
  return opts;
}

function isNotFound(err) {
  const status = err?.$metadata?.httpStatusCode;
  return err?.name === 'NotFound' || err?.name === 'NoSuchKey' || status === 404;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  dotenv.config({ path: opts.envFile, override: false });

  const config = getTigrisConfig();
  console.log('[verify] Tigris configured:', isStorageConfigured());
  console.log('[verify] endpoint:', config.endpoint || '(missing)');
  console.log('[verify] region:', config.region || '(missing)');
  console.log('[verify] bucket:', config.bucket || '(missing)');
  if (!isStorageConfigured()) {
    console.log('[verify] SKIPPED: Tigris credentials are not configured in the runtime.');
    process.exitCode = 2;
    return;
  }

  const runId = `${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const prefix = `__bms_storage_selftest__/${runId}`;
  const singleKey = `${prefix}/single.txt`;
  const multipartKey = `${prefix}/multipart.txt`;
  const cleanupKeys = [singleKey, multipartKey];
  const results = [];

  async function test(name, fn) {
    try {
      const detail = await fn();
      results.push({ name, ok: true, detail: detail || '' });
      console.log(`[verify] PASS ${name}${detail ? ` - ${detail}` : ''}`);
    } catch (err) {
      results.push({ name, ok: false, detail: err?.message || String(err) });
      console.log(`[verify] FAIL ${name} - ${err?.message || err}`);
    }
  }

  try {
    const body = Buffer.from(`BMS Chat Tigris self-test ${runId}\n`, 'utf8');

    await test('presigned PUT upload', async () => {
      const { uploadUrl, headers } = await createUploadUrl({
        key: singleKey,
        mimeType: 'text/plain',
        fileSize: body.length,
      });
      const response = await fetch(uploadUrl, {
        method: 'PUT',
        headers,
        body,
      });
      if (!response.ok) throw new Error(`PUT returned HTTP ${response.status}`);
      return `${body.length} bytes uploaded`;
    });

    await test('HeadObject metadata', async () => {
      const head = await headStorageObject(singleKey);
      if (!head) throw new Error('object not found');
      if (Number(head.contentLength) !== body.length) {
        throw new Error(`content-length mismatch (${head.contentLength})`);
      }
      if (!String(head.contentType || '').startsWith('text/plain')) {
        throw new Error(`unexpected content-type (${head.contentType})`);
      }
      return `content-type=${head.contentType}`;
    });

    await test('presigned GET download', async () => {
      const { url } = await createDownloadUrl({ key: singleKey });
      const response = await fetch(url);
      if (!response.ok) throw new Error(`GET returned HTTP ${response.status}`);
      const downloaded = Buffer.from(await response.arrayBuffer());
      if (!downloaded.equals(body)) throw new Error('downloaded bytes differ from uploaded bytes');
      return `${downloaded.length} bytes verified`;
    });

    if (!opts.skipMultipart) {
      await test('multipart create/part/complete', async () => {
        const partBody = Buffer.from(`multipart ${runId}\n`, 'utf8');
        const { uploadId } = await createMultipartUpload({
          key: multipartKey,
          contentType: 'text/plain',
        });
        if (!uploadId) throw new Error('missing uploadId');

        const { url: partUrl, expiresIn } = await createPartUploadUrl({
          key: multipartKey,
          uploadId,
          partNumber: 1,
        });
        if (!expiresIn) throw new Error('missing part URL expiry');
        const putResponse = await fetch(partUrl, {
          method: 'PUT',
          headers: { 'Content-Type': 'text/plain' },
          body: partBody,
        });
        if (!putResponse.ok) throw new Error(`part PUT returned HTTP ${putResponse.status}`);

        const parts = await listMultipartParts({ key: multipartKey, uploadId });
        if (!parts.length) throw new Error('server-listed parts are empty');
        await completeMultipartUpload({
          key: multipartKey,
          uploadId,
          parts: parts.map((part) => ({ ETag: part.ETag, PartNumber: part.PartNumber })),
        });

        const head = await headStorageObject(multipartKey);
        if (!head) throw new Error('multipart object not found after complete');
        if (Number(head.contentLength) !== partBody.length) {
          throw new Error(`multipart content-length mismatch (${head.contentLength})`);
        }
        return `uploadId present, ${parts.length} part(s)`;
      });
    }

    if (!opts.skipAvatar) {
      await test('Sharp avatar processing + WebP upload', async () => {
        const input = await sharp({
          create: {
            width: 64,
            height: 64,
            channels: 4,
            background: { r: 30, g: 120, b: 220, alpha: 1 },
          },
        }).png().toBuffer();
        const processed = await processAvatarBuffer(input, `selftest_${runId}`);
        cleanupKeys.push(processed.fullKey, processed.thumbKey);
        const full = await headStorageObject(processed.fullKey);
        const thumb = await headStorageObject(processed.thumbKey);
        if (!full || !thumb) throw new Error('processed avatar object missing');
        if (full.contentType !== 'image/webp' || thumb.contentType !== 'image/webp') {
          throw new Error(`unexpected avatar content-types (${full.contentType}, ${thumb.contentType})`);
        }
        return `full=${full.contentLength}B thumb=${thumb.contentLength}B`;
      });
    }

    await test('delete dedicated test objects', async () => {
      for (const key of [singleKey, multipartKey]) {
        await deleteStorageObject(key);
        const head = await headStorageObject(key);
        if (head) throw new Error(`object still exists after delete: ${key}`);
      }
      return 'deleted and verified missing';
    });
  } finally {
    for (const key of cleanupKeys) {
      try {
        await deleteStorageObject(key);
      } catch (err) {
        if (!isNotFound(err)) console.warn(`[verify] cleanup warning for ${key}: ${err?.message || err}`);
      }
    }
  }

  const failed = results.filter((item) => !item.ok);
  console.log(`[verify] ${results.length - failed.length}/${results.length} checks passed`);
  if (failed.length) process.exitCode = 1;
}

main().catch((err) => {
  console.error('[verify] fatal:', err?.message || err);
  process.exitCode = 1;
});

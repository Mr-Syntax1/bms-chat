#!/usr/bin/env node
/**
 * Offline storage logic checks (no network, no MongoDB).
 * Verifies key handling, Tigris-only URL resolution, upload authorization
 * primitives, signed URL generation, migration helper safety, and absence of
 * legacy DBByte/S3 runtime storage code.
 *
 * Usage: node scripts/test-storage-logic.js [--env-file=<path>]
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import {
  buildStorageUrl,
  createDownloadUrl,
  createUploadUrl,
  extractStorageKey,
  getStorageBaseUrl,
  isManagedStorageUrl,
  isStorageConfigured,
  isValidStorageKey,
  resolveStorageLocation,
  signFileUrl,
} from '../src/services/storageService.js';
import { isValidAvatarTempKey } from '../src/services/uploadValidator.js';
import { canUserAccessUpload } from '../src/services/fileLifecycle.js';
import {
  DEFAULT_DBBYTE_ENDPOINT,
  buildTigrisReferenceUrl,
  destinationMatchesSource,
  getDbbyteSourceConfig,
  parseReferenceValue,
  planReferenceTarget,
  planVerifiedReferenceUpdate,
} from './migrate-dbbyte-to-tigris.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(backendRoot, '..');

function parseArgs(argv) {
  let envFile = path.join(backendRoot, '.env');
  for (const arg of argv) {
    if (arg.startsWith('--env-file=')) envFile = path.resolve(arg.slice('--env-file='.length));
    else throw new Error(`Unknown argument: ${arg}`);
  }
  return { envFile };
}

async function collectFiles(dir, { extensions = ['.js', '.jsx', '.mjs', '.cjs'] } = {}) {
  const files = [];
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return files;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'dist') continue;
      files.push(...await collectFiles(full, { extensions }));
    } else if (extensions.includes(path.extname(entry.name).toLowerCase())) {
      files.push(full);
    }
  }
  return files;
}

async function main() {
  const { envFile } = parseArgs(process.argv.slice(2));
  dotenv.config({ path: envFile, override: false });

  if (!process.env.TIGRIS_ENDPOINT) process.env.TIGRIS_ENDPOINT = 'https://t3.storage.dev';
  if (!process.env.TIGRIS_BUCKET) process.env.TIGRIS_BUCKET = 'test-bucket';

  const results = [];
  const check = (name, fn) => {
    try {
      const detail = fn();
      results.push({ name, ok: true, detail: detail || '' });
      console.log(`[logic] PASS ${name}${detail ? ` - ${detail}` : ''}`);
    } catch (err) {
      results.push({ name, ok: false, detail: err?.message || String(err) });
      console.log(`[logic] FAIL ${name} - ${err?.message || err}`);
    }
  };
  const checkAsync = async (name, fn) => {
    try {
      const detail = await fn();
      results.push({ name, ok: true, detail: detail || '' });
      console.log(`[logic] PASS ${name}${detail ? ` - ${detail}` : ''}`);
    } catch (err) {
      results.push({ name, ok: false, detail: err?.message || String(err) });
      console.log(`[logic] FAIL ${name} - ${err?.message || err}`);
    }
  };
  const assert = (condition, message) => {
    if (!condition) throw new Error(message);
  };

  check('storage key validation', () => {
    for (const key of ['uploads/room/file.png', 'avatars/user/a.webp', 'a-b_c.1.txt']) {
      assert(isValidStorageKey(key), `expected valid: ${key}`);
    }
    for (const key of ['', '/abs', 'a//b', 'a/./b', 'a/../b', '../x', 'a\\b', 'a?b', 'a#b']) {
      assert(!isValidStorageKey(key), `expected invalid: ${key}`);
    }
    return 'accepts safe keys, rejects traversal/query characters';
  });

  check('canonical Tigris URL round-trip', () => {
    const base = getStorageBaseUrl();
    assert(base, 'storage base URL is empty');
    const key = 'uploads/room_1/user_1_123_abcd.png';
    const url = buildStorageUrl(key);
    assert(url === `${base}/${key}`, 'buildStorageUrl mismatch');
    assert(extractStorageKey(url) === key, 'extractStorageKey mismatch');
    assert(resolveStorageLocation(url)?.provider === 'tigris', 'provider should be tigris');
    return 'build/extract/resolve agree';
  });

  check('virtual-hosted Tigris URL compatibility', () => {
    const endpointHost = new URL(process.env.TIGRIS_ENDPOINT).host;
    const virtualUrl = `https://${process.env.TIGRIS_BUCKET}.${endpointHost}/uploads/room_1/virtual.png`;
    const location = resolveStorageLocation(virtualUrl);
    assert(location?.provider === 'tigris', 'virtual-hosted Tigris URL not recognized');
    assert(location.key === 'uploads/room_1/virtual.png', `unexpected key: ${location.key}`);
    return 'presigned/virtual-hosted style URL resolves to same key';
  });

  await checkAsync('legacy DBByte URLs are not accepted by runtime', async () => {
    const oldUrl = 'https://s3.dbbyte.com/legacy-bucket/uploads/room_1/old_file.png?x=1';
    assert(!resolveStorageLocation(oldUrl), 'legacy DBByte URL still resolved at runtime');
    assert(!isManagedStorageUrl(oldUrl), 'legacy DBByte URL still considered managed');
    if (isStorageConfigured()) {
      assert(await signFileUrl(oldUrl) === null, 'legacy DBByte URL was signed');
    }
    return 'runtime has no DBByte URL fallback';
  });

  check('legacy S3 URLs are not accepted by runtime', () => {
    const oldS3 = 'https://s3.lexoya.com/old-bucket/uploads/room_1/old_file.png';
    assert(!resolveStorageLocation(oldS3), 'legacy S3 URL still resolved at runtime');
    assert(!resolveStorageLocation('https://example.com/legacy-bucket/uploads/room_1/old_file.png'), 'foreign host accepted');
    assert(!resolveStorageLocation('https://s3.dbbyte.com/only-bucket'), 'bucket-only URL accepted');
    return 'only Tigris URLs resolve';
  });

  check('avatar temporary key validation', () => {
    const userId = '507f1f77bcf86cd799439011';
    assert(isValidAvatarTempKey({ key: `avatars/tmp/${userId}/123_ab.png`, userId }), 'valid avatar temp key rejected');
    assert(!isValidAvatarTempKey({ key: `avatars/tmp/other/123_ab.png`, userId }), 'foreign avatar temp key accepted');
    assert(!isValidAvatarTempKey({ key: `avatars/tmp/${userId}/../x.png`, userId }), 'traversal accepted');
    return 'only the user’s temp prefix is accepted';
  });

  await checkAsync('upload access ownership primitive', async () => {
    assert(await canUserAccessUpload({ userId: 'user-1' }, 'user-1'), 'owner denied');
    assert(!(await canUserAccessUpload({ userId: 'user-1' }, 'user-2')), 'non-owner without a room allowed');
    return 'owner allowed; unrelated user denied';
  });

  await checkAsync('invalid key is rejected for signing', async () => {
    let threw = false;
    try {
      await createDownloadUrl({ key: '../etc/passwd' });
    } catch {
      threw = true;
    }
    assert(threw, 'invalid key was signed');
    return 'traversal key rejected';
  });

  await checkAsync('presigned Tigris upload URL shape', async () => {
    if (!isStorageConfigured()) return 'SKIPPED (Tigris credentials not configured)';
    const key = 'uploads/room_1/self_test.png';
    const { uploadUrl, headers, expiresIn } = await createUploadUrl({
      key,
      mimeType: 'image/png',
      fileSize: 1234,
    });
    const url = new URL(uploadUrl);
    const endpointHost = new URL(process.env.TIGRIS_ENDPOINT).host;
    const expectedHost = `${process.env.TIGRIS_BUCKET}.${endpointHost}`;
    assert(url.host === expectedHost, `unexpected presigned host: ${url.host}`);
    assert(url.pathname === `/${key}`, `unexpected presigned path: ${url.pathname}`);
    assert(url.searchParams.get('X-Amz-Expires') === '600', 'unexpected upload URL expiry');
    assert(uploadUrl.includes('X-Amz-Algorithm=AWS4-HMAC-SHA256'), 'not SigV4');
    assert(headers['Content-Type'] === 'image/png', 'missing content-type header');
    assert(expiresIn === 600, 'unexpected TTL return');
    return `virtual-hosted presigned PUT, TTL ${expiresIn}s`;
  });

  await checkAsync('no DBByte/S3 runtime storage code or references', async () => {
    const runtimeFiles = [
      ...await collectFiles(path.join(backendRoot, 'src')),
      ...await collectFiles(path.join(repoRoot, 'frontend', 'src')),
    ];
    const forbidden = [
      /dbbyte/i,
      /s3\.dbbyte\.com/i,
      /\bS3_ENDPOINT\b/,
      /\bS3_ACCESS_KEY\b/,
      /\bS3_SECRET_KEY\b/,
      /\bS3_BUCKET_NAME\b/,
      /isLegacyDbbyte/,
      /getLegacyDbbyte/,
      /getLegacyS3/,
      /providerClient\s*\(/,
    ];
    const offenders = [];
    for (const file of runtimeFiles) {
      const content = await fs.readFile(file, 'utf8');
      for (const pattern of forbidden) {
        if (pattern.test(content)) {
          offenders.push(`${path.relative(repoRoot, file)} matches ${pattern}`);
        }
      }
    }
    assert(offenders.length === 0, `runtime references found: ${offenders.slice(0, 5).join('; ')}`);
    return `${runtimeFiles.length} runtime files scanned`;
  });

  await checkAsync('only Tigris creates an S3 client in production runtime', async () => {
    const files = await collectFiles(path.join(backendRoot, 'src'));
    const clientFiles = [];
    for (const file of files) {
      const content = await fs.readFile(file, 'utf8');
      if (content.includes('new S3Client')) clientFiles.push(path.relative(repoRoot, file));
    }
    assert(clientFiles.length === 1 && clientFiles[0].endsWith('src\\config\\s3.js'),
      `unexpected S3Client usage: ${clientFiles.join(', ')}`);
    return clientFiles[0];
  });

  check('DBByte source is isolated to migration helper', () => {
    const source = getDbbyteSourceConfig({
      DBBYTE_ENDPOINT: '',
      DBBYTE_ACCESS_KEY_ID: 'id',
      DBBYTE_API_KEY: 'secret',
      DBBYTE_BUCKET_NAME: 'legacy-bucket',
    });
    assert(source.endpoint === DEFAULT_DBBYTE_ENDPOINT, 'default DBByte endpoint changed');
    assert(source.configured, 'DBByte source config not parsed');
    return 'migration-only source config works';
  });

  check('migration reference parser/update helpers', () => {
    const source = {
      endpoint: 'https://s3.dbbyte.com',
      bucket: 'legacy-bucket',
    };
    const dest = {
      endpoint: 'https://t3.storage.dev',
      bucket: 'bms-chat-storage',
    };
    const legacy = parseReferenceValue(
      'https://s3.dbbyte.com/legacy-bucket/uploads/room_1/file.png',
      { source, dest },
    );
    assert(legacy?.kind === 'dbbyte' && legacy.key === 'uploads/room_1/file.png', 'legacy reference not parsed');

    const tigrisUrl = buildTigrisReferenceUrl(legacy.key, dest);
    assert(tigrisUrl === 'https://t3.storage.dev/bms-chat-storage/uploads/room_1/file.png', 'bad Tigris URL');
    const migrated = parseReferenceValue(tigrisUrl, { source, dest });
    assert(migrated?.kind === 'tigris' && migrated.key === legacy.key, 'migrated reference not parsed');
    assert(resolveStorageLocation(tigrisUrl)?.key === legacy.key, 'migrated URL does not resolve in runtime');

    const virtualTigris = 'https://bms-chat-storage.t3.storage.dev/uploads/room_1/file.png';
    const virtualParsed = parseReferenceValue(virtualTigris, { source, dest });
    assert(virtualParsed?.kind === 'tigris' && virtualParsed.key === legacy.key, 'virtual Tigris URL not parsed');

    assert(planReferenceTarget({ kind: 'url', key: legacy.key, value: legacy.key && `https://s3.dbbyte.com/legacy-bucket/${legacy.key}`, dest }) === tigrisUrl,
      'legacy URL should be rewritten');
    assert(planReferenceTarget({ kind: 'url', key: legacy.key, value: tigrisUrl, dest }) === null,
      'already-migrated URL should not be rewritten (idempotency)');

    // Failed/missing migration must never rewrite DB references.
    assert(planVerifiedReferenceUpdate({
      value: `https://s3.dbbyte.com/legacy-bucket/${legacy.key}`,
      kind: 'url',
      key: legacy.key,
      dest,
      verified: false,
    }) === null, 'unverified object would rewrite DB reference');
    assert(planVerifiedReferenceUpdate({
      value: `https://s3.dbbyte.com/legacy-bucket/${legacy.key}`,
      kind: 'url',
      key: legacy.key,
      dest,
      verified: true,
    }) === tigrisUrl, 'verified object did not rewrite DB reference');

    assert(parseReferenceValue('https://example.com/x/y.png', { source, dest }) === null,
      'foreign reference accepted');
    return 'legacy parse, Tigris target, verification gate, idempotency';
  });

  check('migration rerun idempotency (destination comparison)', () => {
    const sourceHead = { ContentLength: 123, ETag: '""d41d8cd98f00b204e9800998ecf8427e""' };
    assert(destinationMatchesSource(
      { ContentLength: 123, ETag: '"d41d8cd98f00b204e9800998ecf8427e"' },
      { ContentLength: 123, ETag: '"d41d8cd98f00b204e9800998ecf8427e"' },
    ), 'matching object not skipped');
    assert(!destinationMatchesSource(
      { ContentLength: 123, ETag: '"d41d8cd98f00b204e9800998ecf8427e"' },
      { ContentLength: 999, ETag: '"d41d8cd98f00b204e9800998ecf8427e"' },
    ), 'size mismatch treated as match');
    assert(!destinationMatchesSource(
      { ContentLength: 123, ETag: '"d41d8cd98f00b204e9800998ecf8427e"' },
      { ContentLength: 123, ETag: '"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"' },
    ), 'etag mismatch treated as match');
    return 'same key + size/etag match skips copy without duplicates';
  });

  const failed = results.filter((item) => !item.ok);
  const skipped = results.filter((item) => item.ok && String(item.detail).startsWith('SKIPPED'));
  console.log(`[logic] ${results.length - failed.length - skipped.length}/${results.length - skipped.length} checks passed; ${skipped.length} skipped`);
  if (failed.length) process.exitCode = 1;
}

main().catch((err) => {
  console.error('[logic] fatal:', err?.message || err);
  process.exitCode = 1;
});

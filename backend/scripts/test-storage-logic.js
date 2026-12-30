#!/usr/bin/env node
/**
 * Offline storage logic checks (no network, no MongoDB).
 * Verifies key handling, Tigris canonical URLs, legacy DBByte URL
 * compatibility, upload authorization primitives and signed URL generation.
 *
 * Usage: node scripts/test-storage-logic.js [--env-file=<path>]
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import {
  buildStorageUrl,
  createDownloadUrl,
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

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '..');

function parseArgs(argv) {
  let envFile = path.join(backendRoot, '.env');
  for (const arg of argv) {
    if (arg.startsWith('--env-file=')) envFile = path.resolve(arg.slice('--env-file='.length));
    else throw new Error(`Unknown argument: ${arg}`);
  }
  return { envFile };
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

  check('legacy DBByte URL compatibility', () => {
    const oldUrl = 'https://s3.dbbyte.com/legacy-bucket/uploads/room_1/old_file.png?x=1';
    const location = resolveStorageLocation(oldUrl);
    assert(location, 'old DBByte URL was not recognized');
    assert(location.provider === 'tigris', 'legacy key must target active provider');
    assert(location.key === 'uploads/room_1/old_file.png', `unexpected key: ${location.key}`);
    assert(location.legacy === 'dbbyte', 'legacy marker missing');
    assert(isManagedStorageUrl(oldUrl), 'legacy URL should be managed');
    assert(!resolveStorageLocation('https://example.com/legacy-bucket/uploads/room_1/old_file.png'), 'foreign host accepted');
    assert(!resolveStorageLocation('https://s3.dbbyte.com/only-bucket'), 'bucket-only URL accepted');
    return 'old keys resolve to the active bucket without DB changes';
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

  await checkAsync('legacy URL signs against active provider', async () => {
    if (!isStorageConfigured()) return 'SKIPPED (Tigris credentials not configured)';
    const signed = await signFileUrl('https://s3.dbbyte.com/legacy-bucket/uploads/room_1/old_file.png');
    assert(signed, 'legacy URL did not produce a signed URL');
    assert(/^https?:\/\//.test(signed), 'signed URL is not absolute');
    assert(signed.includes('X-Amz-Algorithm=AWS4-HMAC-SHA256'), 'signed URL is not SigV4');
    assert(!signed.includes('s3.dbbyte.com'), 'legacy URL was signed against DBByte');
    return 'legacy key signed by active Tigris client';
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

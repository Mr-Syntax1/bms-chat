import {
  PutObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import {
  getDbbyteConfig,
  getDbbyteStorageBaseUrl,
  getS3Client,
  getBucketName,
  getLegacyS3Config,
  getLegacyStorageBaseUrl,
  getLegacyS3Client,
} from '../config/s3.js';

export const UPLOAD_URL_TTL_SECONDS = 600;
export const DOWNLOAD_URL_TTL_SECONDS = 3600;

const STORAGE_KEY_RE = /^[A-Za-z0-9._/-]+$/;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function isValidStorageKey(key) {
  if (typeof key !== 'string' || !key || key.length > 512) return false;
  if (!STORAGE_KEY_RE.test(key)) return false;
  if (key.startsWith('/') || key.endsWith('/') || key.includes('//')) return false;
  return key.split('/').every((segment) => segment && segment !== '.' && segment !== '..');
}

export function isStorageConfigured() {
  return getDbbyteConfig().configured;
}

export function getStorageBaseUrl() {
  return getDbbyteStorageBaseUrl();
}

export function buildStorageUrl(key) {
  if (!isValidStorageKey(key)) {
    throw new Error('Invalid storage key');
  }
  const base = getStorageBaseUrl();
  if (!base) return '';
  return `${base}/${key}`;
}

export function extractStorageKey(fileUrl, baseUrl = getStorageBaseUrl()) {
  if (typeof fileUrl !== 'string' || !fileUrl || !baseUrl) return null;
  if (!fileUrl.startsWith(`${baseUrl}/`)) return null;
  const key = fileUrl.slice(baseUrl.length + 1).split(/[?#]/)[0];
  return isValidStorageKey(key) ? key : null;
}

export function isManagedStorageUrl(fileUrl) {
  return Boolean(extractStorageKey(fileUrl));
}

export function resolveStorageLocation(fileUrl) {
  if (typeof fileUrl !== 'string' || !fileUrl) return null;
  const primaryKey = extractStorageKey(fileUrl);
  if (primaryKey) return { provider: 'dbbyte', key: primaryKey };

  const legacyBase = getLegacyStorageBaseUrl();
  if (legacyBase && fileUrl.startsWith(`${legacyBase}/`)) {
    const key = fileUrl.slice(legacyBase.length + 1).split(/[?#]/)[0];
    if (isValidStorageKey(key)) return { provider: 'legacy', key };
  }
  return null;
}

function resolveProvider(fileUrl) {
  return resolveStorageLocation(fileUrl)?.provider || null;
}

export async function createUploadUrl({ key, mimeType, fileSize }) {
  if (!isValidStorageKey(key)) throw new Error('Invalid storage key');
  const command = new PutObjectCommand({
    Bucket: getBucketName(),
    Key: key,
    ContentType: mimeType,
    ContentLength: fileSize,
  });
  const uploadUrl = await getSignedUrl(getS3Client(), command, {
    expiresIn: UPLOAD_URL_TTL_SECONDS,
    signableHeaders: new Set(['content-type', 'content-length']),
  });
  return {
    uploadUrl,
    headers: { 'Content-Type': mimeType },
    expiresIn: UPLOAD_URL_TTL_SECONDS,
  };
}

export async function createDownloadUrl({ key, expiresIn = DOWNLOAD_URL_TTL_SECONDS }) {
  if (!isValidStorageKey(key)) throw new Error('Invalid storage key');
  const command = new GetObjectCommand({
    Bucket: getBucketName(),
    Key: key,
  });
  const url = await getSignedUrl(getS3Client(), command, { expiresIn });
  return { url, expiresIn };
}

export async function signFileUrl(fileUrl) {
  const key = extractStorageKey(fileUrl);
  if (!key || !isStorageConfigured()) return null;
  const { url } = await createDownloadUrl({ key });
  return url;
}

export async function signFileUrls(fileUrls = []) {
  const unique = [...new Set(
    fileUrls.filter((url) => typeof url === 'string' && url),
  )];
  const entries = await Promise.all(unique.map(async (url) => {
    try {
      const signed = await signFileUrl(url);
      return [url, signed];
    } catch (err) {
      console.warn('[Storage] sign failed:', err?.name || err?.message || err);
      return [url, null];
    }
  }));
  return new Map(entries);
}

export async function putStorageObject({ key, body, contentType }) {
  if (!isValidStorageKey(key)) throw new Error('Invalid storage key');
  await getS3Client().send(new PutObjectCommand({
    Bucket: getBucketName(),
    Key: key,
    Body: body,
    ContentType: contentType,
  }));
}

export async function getStorageObjectBuffer(key) {
  if (!isValidStorageKey(key)) throw new Error('Invalid storage key');
  const result = await getS3Client().send(new GetObjectCommand({
    Bucket: getBucketName(),
    Key: key,
  }));
  const bytes = await result.Body?.transformToByteArray?.();
  if (!bytes) throw new Error('Empty storage object');
  return Buffer.from(bytes);
}

export async function headStorageObject(key) {
  if (!isValidStorageKey(key)) throw new Error('Invalid storage key');
  try {
    const result = await getS3Client().send(new HeadObjectCommand({
      Bucket: getBucketName(),
      Key: key,
    }));
    return {
      contentLength: result.ContentLength ?? null,
      contentType: result.ContentType ?? null,
      etag: result.ETag ?? null,
    };
  } catch (err) {
    const status = err?.$metadata?.httpStatusCode;
    if (err?.name === 'NotFound' || err?.name === 'NoSuchKey' || status === 404) {
      return null;
    }
    throw err;
  }
}

function providerClient(provider) {
  if (provider === 'legacy') {
    const config = getLegacyS3Config();
    if (!config.configured) throw new Error('Legacy S3 storage is not configured');
    return { client: getLegacyS3Client(), bucket: config.bucket };
  }
  return { client: getS3Client(), bucket: getBucketName() };
}

export async function deleteStorageObject(key, { fileUrl = null, provider = null } = {}) {
  if (!isValidStorageKey(key)) throw new Error('Invalid storage key');
  const resolvedProvider = provider || resolveProvider(fileUrl) || 'dbbyte';
  const { client, bucket } = providerClient(resolvedProvider);

  let lastError = null;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
      return { deleted: true, provider: resolvedProvider };
    } catch (err) {
      const status = err?.$metadata?.httpStatusCode;
      if (err?.name === 'NotFound' || err?.name === 'NoSuchKey' || status === 404) {
        return { deleted: true, provider: resolvedProvider, missing: true };
      }
      lastError = err;
      const retryable = !status || status >= 500 || status === 429;
      if (!retryable) break;
      await sleep(250 * (attempt + 1));
    }
  }
  throw lastError || new Error('Failed to delete storage object');
}

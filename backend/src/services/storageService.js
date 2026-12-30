import {
  PutObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  DeleteObjectCommand,
  CreateMultipartUploadCommand,
  UploadPartCommand,
  ListPartsCommand,
  CompleteMultipartUploadCommand,
  AbortMultipartUploadCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import {
  getTigrisConfig,
  getTigrisStorageBaseUrl,
  getS3Client,
  getBucketName,
  getLegacyDbbyteConfig,
  getLegacyDbbyteClient,
  getLegacyS3Config,
  getLegacyStorageBaseUrl,
  getLegacyS3Client,
} from '../config/s3.js';

export const UPLOAD_URL_TTL_SECONDS = 600;
export const DOWNLOAD_URL_TTL_SECONDS = 3600;

const STORAGE_KEY_RE = /^[A-Za-z0-9._/-]+$/;
const STORAGE_CONTROL_TIMEOUT_MS = 30000;
const MULTIPART_CREATE_TIMEOUT_MS = 8000;

class StorageTimeoutError extends Error {
  constructor(ms) {
    super(`Storage operation timed out after ${ms}ms`);
    this.name = 'StorageTimeoutError';
    this.code = 'ETIMEDOUT';
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function sendStorageCommand(client, command, timeoutMs = STORAGE_CONTROL_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await client.send(command, { abortSignal: controller.signal });
  } catch (err) {
    if (controller.signal.aborted) throw new StorageTimeoutError(timeoutMs);
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export function isValidStorageKey(key) {
  if (typeof key !== 'string' || !key || key.length > 512) return false;
  if (!STORAGE_KEY_RE.test(key)) return false;
  if (key.startsWith('/') || key.endsWith('/') || key.includes('//')) return false;
  return key.split('/').every((segment) => segment && segment !== '.' && segment !== '..');
}

export function isStorageConfigured() {
  return getTigrisConfig().configured;
}

export function getStorageBaseUrl() {
  return getTigrisStorageBaseUrl();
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
  return Boolean(resolveStorageLocation(fileUrl));
}

export function isLegacyDbbyteStorageConfigured() {
  return getLegacyDbbyteConfig().configured;
}

/**
 * Recognizes Tigris virtual-hosted-style URLs (bucket.t3.storage.dev/key).
 * Stored identifiers use the path-style base, but presigned/direct URLs use
 * virtual-hosted style; accepting both keeps resolution robust.
 */
function extractTigrisVirtualHostedKey(fileUrl) {
  let url;
  try {
    url = new URL(fileUrl);
  } catch {
    return null;
  }
  const config = getTigrisConfig();
  if (!config.endpoint || !config.bucket) return null;

  let endpointUrl;
  try {
    endpointUrl = new URL(config.endpoint);
  } catch {
    return null;
  }

  const expectedHost = `${config.bucket}.${endpointUrl.host}`.toLowerCase();
  if (url.host.toLowerCase() !== expectedHost) return null;

  const key = url.pathname.replace(/^\/+/, '');
  return isValidStorageKey(key) ? key : null;
}

/**
 * Recognizes legacy DBByte URLs even after DBBYTE_* credentials are removed
 * from the runtime. Existing objects are migrated to Tigris with the same key,
 * so when DBByte credentials are unavailable the resolved key is served by the
 * active Tigris provider. When DBByte credentials are still configured, old
 * URLs are served directly from DBByte so un-migrated files keep working.
 *
 * Old DBByte public URLs look like: https://s3.dbbyte.com/<bucket>/<key>
 */
function extractLegacyDbbyteKey(fileUrl) {
  let url;
  try {
    url = new URL(fileUrl);
  } catch {
    return null;
  }

  let endpointHost = '';
  try {
    endpointHost = new URL(getLegacyDbbyteConfig().endpoint).host;
  } catch {
    endpointHost = '';
  }

  const isDbbyteHost = url.host === 's3.dbbyte.com'
    || (endpointHost && url.host === endpointHost);
  if (!isDbbyteHost) return null;

  const segments = url.pathname.split('/').filter(Boolean);
  if (segments.length < 2) return null;

  const [bucket, ...keySegments] = segments;
  const legacyConfig = getLegacyDbbyteConfig();
  if (legacyConfig.bucket && bucket !== legacyConfig.bucket) return null;

  const key = keySegments.join('/');
  return isValidStorageKey(key) ? key : null;
}

export function resolveStorageLocation(fileUrl) {
  if (typeof fileUrl !== 'string' || !fileUrl) return null;

  const primaryKey = extractStorageKey(fileUrl) || extractTigrisVirtualHostedKey(fileUrl);
  if (primaryKey) return { provider: 'tigris', key: primaryKey };

  const dbbyteKey = extractLegacyDbbyteKey(fileUrl);
  if (dbbyteKey) {
    const provider = isLegacyDbbyteStorageConfigured() ? 'dbbyte' : 'tigris';
    return { provider, key: dbbyteKey, legacy: 'dbbyte' };
  }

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

export async function createDownloadUrl({
  key,
  expiresIn = DOWNLOAD_URL_TTL_SECONDS,
  provider = 'tigris',
}) {
  if (!isValidStorageKey(key)) throw new Error('Invalid storage key');
  const { client, bucket } = providerClient(provider);
  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: key,
  });
  const url = await getSignedUrl(client, command, { expiresIn });
  return { url, expiresIn };
}

export async function signFileUrl(fileUrl) {
  const location = resolveStorageLocation(fileUrl);
  if (!location || !isStorageConfigured()) return null;
  const { url } = await createDownloadUrl({
    key: location.key,
    provider: location.provider,
  });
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

export async function createMultipartUpload({ key, contentType }) {
  if (!isValidStorageKey(key)) throw new Error('Invalid storage key');
  const result = await sendStorageCommand(
    getS3Client(),
    new CreateMultipartUploadCommand({
      Bucket: getBucketName(),
      Key: key,
      ContentType: contentType,
    }),
    MULTIPART_CREATE_TIMEOUT_MS,
  );
  if (!result.UploadId) throw new Error('Multipart upload id missing');
  return { uploadId: result.UploadId };
}

export async function createPartUploadUrl({ key, uploadId, partNumber }) {
  if (!isValidStorageKey(key)) throw new Error('Invalid storage key');
  if (!uploadId) throw new Error('Multipart upload id missing');
  const command = new UploadPartCommand({
    Bucket: getBucketName(),
    Key: key,
    UploadId: uploadId,
    PartNumber: partNumber,
  });
  const url = await getSignedUrl(getS3Client(), command, {
    expiresIn: UPLOAD_URL_TTL_SECONDS,
  });
  return { url, expiresIn: UPLOAD_URL_TTL_SECONDS };
}

export async function listMultipartParts({ key, uploadId }) {
  if (!isValidStorageKey(key)) throw new Error('Invalid storage key');
  if (!uploadId) throw new Error('Multipart upload id missing');
  const parts = [];
  let marker;
  let guard = 0;
  do {
    const result = await sendStorageCommand(getS3Client(), new ListPartsCommand({
      Bucket: getBucketName(),
      Key: key,
      UploadId: uploadId,
      PartNumberMarker: marker,
      MaxParts: 1000,
    }));
    parts.push(...(result.Parts || []));
    marker = result.IsTruncated ? result.NextPartNumberMarker : undefined;
    guard += 1;
  } while (marker != null && guard < 100);
  return parts;
}

export async function completeMultipartUpload({ key, uploadId, parts }) {
  if (!isValidStorageKey(key)) throw new Error('Invalid storage key');
  if (!uploadId) throw new Error('Multipart upload id missing');
  return sendStorageCommand(getS3Client(), new CompleteMultipartUploadCommand({
    Bucket: getBucketName(),
    Key: key,
    UploadId: uploadId,
    MultipartUpload: { Parts: parts },
  }));
}

export async function abortMultipartUpload({ key, uploadId }) {
  if (!key || !uploadId) return { aborted: false, skipped: true };
  if (!isValidStorageKey(key)) throw new Error('Invalid storage key');
  try {
    await sendStorageCommand(getS3Client(), new AbortMultipartUploadCommand({
      Bucket: getBucketName(),
      Key: key,
      UploadId: uploadId,
    }));
    return { aborted: true };
  } catch (err) {
    const status = err?.$metadata?.httpStatusCode;
    if (err?.name === 'NoSuchUpload' || err?.name === 'NotFound' || status === 404) {
      return { aborted: false, missing: true };
    }
    throw err;
  }
}

export async function putStorageObject({ key, body, contentType }) {
  if (!isValidStorageKey(key)) throw new Error('Invalid storage key');
  await sendStorageCommand(getS3Client(), new PutObjectCommand({
    Bucket: getBucketName(),
    Key: key,
    Body: body,
    ContentType: contentType,
  }));
}

export async function getStorageObjectBuffer(key) {
  if (!isValidStorageKey(key)) throw new Error('Invalid storage key');
  const result = await sendStorageCommand(getS3Client(), new GetObjectCommand({
    Bucket: getBucketName(),
    Key: key,
  }));
  const bytes = await result.Body?.transformToByteArray?.();
  if (!bytes) throw new Error('Empty storage object');
  return Buffer.from(bytes);
}

export async function headStorageObject(key, { provider = 'tigris' } = {}) {
  if (!isValidStorageKey(key)) throw new Error('Invalid storage key');
  const { client, bucket } = providerClient(provider);
  try {
    const result = await sendStorageCommand(client, new HeadObjectCommand({
      Bucket: bucket,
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
  if (provider === 'dbbyte') {
    const config = getLegacyDbbyteConfig();
    if (!config.configured) {
      // Fallback to active Tigris for keys migrated from DBByte.
      return { client: getS3Client(), bucket: getBucketName() };
    }
    return { client: getLegacyDbbyteClient(), bucket: config.bucket };
  }
  return { client: getS3Client(), bucket: getBucketName() };
}

export async function deleteStorageObject(key, { fileUrl = null, provider = null } = {}) {
  if (!isValidStorageKey(key)) throw new Error('Invalid storage key');
  const resolvedProvider = provider || resolveProvider(fileUrl) || 'tigris';
  const { client, bucket } = providerClient(resolvedProvider);

  let lastError = null;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      await sendStorageCommand(client, new DeleteObjectCommand({ Bucket: bucket, Key: key }));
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

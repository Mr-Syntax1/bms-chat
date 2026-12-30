import { S3Client } from '@aws-sdk/client-s3';

const DEFAULT_TIGRIS_REGION = 'auto';
const DEFAULT_DBBYTE_ENDPOINT = 'https://s3.dbbyte.com';

function normalizeEndpoint(value) {
  return String(value || '').trim().replace(/\/+$/, '');
}

function normalizeValue(value) {
  return String(value || '').trim();
}

function createS3Client(config) {
  return new S3Client({
    region: config.region,
    endpoint: config.endpoint,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
    // Tigris is used with virtual-hosted-style addressing (bucket.t3.storage.dev/key).
    forcePathStyle: false,
    // Keep presigned URLs free of SDK-added checksum parameters.
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
  });
}

/**
 * Active object storage: Tigris (S3-compatible).
 *
 * The project already uses the AWS SDK v3 and depends on features that the
 * Tigris Storage SDK does not expose (presigned multipart part uploads,
 * server-listed parts, HeadObject, AbortMultipartUpload). Tigris documents the
 * AWS SDK as the supported S3-compatible path, so we keep a single SDK.
 *
 * Environment mapping is explicit because Tigris expects its own variable
 * names, not the AWS_* names used by the official examples.
 */
export function getTigrisConfig() {
  const endpoint = normalizeEndpoint(process.env.TIGRIS_ENDPOINT);
  const region = normalizeValue(process.env.TIGRIS_REGION) || DEFAULT_TIGRIS_REGION;
  const bucket = normalizeValue(process.env.TIGRIS_BUCKET);
  const accessKeyId = normalizeValue(process.env.TIGRIS_ACCESS_KEY_ID);
  const secretAccessKey = normalizeValue(process.env.TIGRIS_SECRET_ACCESS_KEY);
  return {
    endpoint,
    region,
    bucket,
    accessKeyId,
    secretAccessKey,
    configured: Boolean(endpoint && accessKeyId && secretAccessKey && bucket),
  };
}

let primaryClient = null;
let primaryClientSignature = '';

export function getS3Client() {
  const config = getTigrisConfig();
  if (!config.configured) {
    throw new Error('Tigris storage is not configured');
  }
  const signature = `${config.endpoint}|${config.region}|${config.accessKeyId}|${config.bucket}`;
  if (!primaryClient || primaryClientSignature !== signature) {
    primaryClient = createS3Client(config);
    primaryClientSignature = signature;
  }
  return primaryClient;
}

export function getBucketName() {
  return getTigrisConfig().bucket;
}

/**
 * Canonical identifier base for newly stored file URLs. These URLs are not
 * fetched directly (the bucket is private); the frontend exchanges them for a
 * short-lived presigned GET URL. Presigned URLs themselves use Tigris's
 * virtual-hosted style.
 */
export function getTigrisStorageBaseUrl() {
  const config = getTigrisConfig();
  if (!config.endpoint || !config.bucket) return '';
  return `${config.endpoint}/${config.bucket}`;
}

/**
 * Legacy DBByte configuration. DBByte is no longer the active provider. These
 * values are used by the one-off migration script and to recognize existing
 * DBByte object URLs. Existing objects are copied to Tigris with the same key,
 * so runtime reads/deletes of old URLs target the active Tigris bucket.
 */
export function getLegacyDbbyteConfig() {
  const endpoint = normalizeEndpoint(process.env.DBBYTE_ENDPOINT) || DEFAULT_DBBYTE_ENDPOINT;
  const accessKeyId = normalizeValue(process.env.DBBYTE_ACCESS_KEY_ID);
  const secretAccessKey = normalizeValue(process.env.DBBYTE_API_KEY);
  const bucket = normalizeValue(process.env.DBBYTE_BUCKET_NAME);
  return {
    endpoint,
    accessKeyId,
    secretAccessKey,
    bucket,
    region: 'auto',
    configured: Boolean(accessKeyId && secretAccessKey && bucket),
  };
}

let legacyDbbyteClient = null;
let legacyDbbyteClientSignature = '';

export function getLegacyDbbyteClient() {
  const config = getLegacyDbbyteConfig();
  if (!config.configured) {
    throw new Error('Legacy DBByte storage is not configured');
  }
  const signature = `${config.endpoint}|${config.accessKeyId}|${config.bucket}`;
  if (!legacyDbbyteClient || legacyDbbyteClientSignature !== signature) {
    legacyDbbyteClient = new S3Client({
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
    legacyDbbyteClientSignature = signature;
  }
  return legacyDbbyteClient;
}

export function getLegacyDbbyteStorageBaseUrl() {
  const config = getLegacyDbbyteConfig();
  if (!config.bucket) return '';
  return `${config.endpoint}/${config.bucket}`;
}

/**
 * Optional older S3-compatible provider (kept so stored file URLs from before
 * DBByte can still be signed and deleted safely).
 */
export function getLegacyS3Config() {
  const endpoint = normalizeEndpoint(process.env.S3_ENDPOINT);
  const accessKeyId = normalizeValue(process.env.S3_ACCESS_KEY);
  const secretAccessKey = normalizeValue(process.env.S3_SECRET_KEY);
  const bucket = normalizeValue(process.env.S3_BUCKET_NAME);
  const region = normalizeValue(process.env.S3_REGION) || 'us-east-1';
  return {
    endpoint,
    accessKeyId,
    secretAccessKey,
    bucket,
    region,
    configured: Boolean(endpoint && accessKeyId && secretAccessKey && bucket),
  };
}

let legacyClient = null;
let legacyClientSignature = '';

export function getLegacyS3Client() {
  const config = getLegacyS3Config();
  if (!config.configured) {
    throw new Error('Legacy S3 storage is not configured');
  }
  const signature = `${config.endpoint}|${config.accessKeyId}|${config.bucket}|${config.region}`;
  if (!legacyClient || legacyClientSignature !== signature) {
    legacyClient = new S3Client({
      region: config.region,
      endpoint: config.endpoint,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
      forcePathStyle: true,
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumValidation: 'WHEN_REQUIRED',
    });
    legacyClientSignature = signature;
  }
  return legacyClient;
}

export function getLegacyStorageBaseUrl() {
  const config = getLegacyS3Config();
  if (!config.endpoint || !config.bucket) return '';
  return `${config.endpoint}/${config.bucket}`;
}

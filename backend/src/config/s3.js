import { S3Client } from '@aws-sdk/client-s3';

const DEFAULT_TIGRIS_REGION = 'auto';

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

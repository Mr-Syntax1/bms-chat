import { S3Client } from '@aws-sdk/client-s3';

function normalizeEndpoint(value) {
  return String(value || '').trim().replace(/\/+$/, '');
}

function normalizeValue(value) {
  return String(value || '').trim();
}

/**
 * DBByte S3-compatible configuration.
 * DBByte's S3 secret access key is the API key created in the dashboard
 * (the REST API and S3 API share the same credential pair).
 */
export function getDbbyteConfig() {
  const endpoint = normalizeEndpoint(process.env.DBBYTE_ENDPOINT);
  const accessKeyId = normalizeValue(process.env.DBBYTE_ACCESS_KEY_ID);
  const secretAccessKey = normalizeValue(process.env.DBBYTE_API_KEY);
  const bucket = normalizeValue(process.env.DBBYTE_BUCKET_NAME);
  return {
    endpoint,
    accessKeyId,
    secretAccessKey,
    bucket,
    region: 'auto',
    configured: Boolean(endpoint && accessKeyId && secretAccessKey && bucket),
  };
}

let primaryClient = null;
let primaryClientSignature = '';

export function getS3Client() {
  const config = getDbbyteConfig();
  if (!config.configured) {
    throw new Error('DBByte storage is not configured');
  }
  const signature = `${config.endpoint}|${config.accessKeyId}|${config.bucket}`;
  if (!primaryClient || primaryClientSignature !== signature) {
    primaryClient = new S3Client({
      region: config.region,
      endpoint: config.endpoint,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
      forcePathStyle: true,
      // Keep presigned URLs free of SDK-added checksum parameters.
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumValidation: 'WHEN_REQUIRED',
    });
    primaryClientSignature = signature;
  }
  return primaryClient;
}

export function getBucketName() {
  return getDbbyteConfig().bucket;
}

export function getDbbyteStorageBaseUrl() {
  const config = getDbbyteConfig();
  if (!config.endpoint || !config.bucket) return '';
  return `${config.endpoint}/${config.bucket}`;
}

/**
 * Optional legacy S3-compatible provider (kept so existing stored file URLs
 * can still be deleted safely after the DBByte migration).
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

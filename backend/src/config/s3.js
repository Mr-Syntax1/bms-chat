import { S3Client } from '@aws-sdk/client-s3';

export const s3Client = new S3Client({
  region: process.env.S3_REGION,
  endpoint: process.env.S3_ENDPOINT,
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY,
    secretAccessKey: process.env.S3_SECRET_KEY,
  },
  forcePathStyle: true, //  برای ابر همراهی حتماً باید true باشد
  // جلوگیری از افزوده‌شدن خودکار checksum به presigned URL
  // (نسخه‌های جدید SDK این پارامترها را اضافه می‌کنند و آپلود مرورگر را می‌شکنند)
  requestChecksumCalculation: 'WHEN_REQUIRED',
  responseChecksumValidation: 'WHEN_REQUIRED',
});

export const BUCKET_NAME = process.env.S3_BUCKET_NAME;
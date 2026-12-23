import crypto from 'node:crypto';
import path from 'node:path';
import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { env, isR2Configured } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';

let r2Client = null;

function getR2Client() {
  if (!r2Client) {
    r2Client = new S3Client({
      region: 'auto',
      endpoint: `https://${env.r2.accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: env.r2.accessKeyId,
        secretAccessKey: env.r2.secretAccessKey,
      },
    });
  }
  return r2Client;
}

/**
 * Upload a file buffer to Cloudflare R2 under incidents/<uuid>-<filename>.
 */
export const uploadAttachment = async (buffer, { originalName, mimeType }) => {
  if (!isR2Configured()) {
    throw new AppError(
      'Cloudflare R2 is not configured. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, and R2_BUCKET_NAME in server/.env.',
      503
    );
  }

  const safeBase = path.basename(originalName).replace(/[^a-zA-Z0-9._-]/g, '_');
  const objectKey = `incidents/${crypto.randomUUID()}-${safeBase}`;

  try {
    await getR2Client().send(
      new PutObjectCommand({
        Bucket: env.r2.bucketName,
        Key: objectKey,
        Body: buffer,
        ContentType: mimeType,
      })
    );
  } catch (error) {
    throw new AppError(`Cloudflare R2 upload failed: ${error.message}`, 502);
  }

  const publicBase =
    env.r2.publicUrl ||
    `https://${env.r2.accountId}.r2.cloudflarestorage.com/${env.r2.bucketName}`;

  return {
    url: `${publicBase}/${objectKey}`,
    publicId: objectKey,
    resourceType: mimeType.startsWith('image/') ? 'image' : 'raw',
  };
};

/**
 * Delete an object from Cloudflare R2 by its object key.
 */
export const deleteAttachment = async (objectKey) => {
  if (!isR2Configured() || !objectKey) {
    return;
  }

  await getR2Client().send(
    new DeleteObjectCommand({
      Bucket: env.r2.bucketName,
      Key: objectKey,
    })
  );
};

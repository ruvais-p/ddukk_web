import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import fs from 'node:fs/promises';
import path from 'node:path';

interface R2Config {
  bucket: string;
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  publicUrl?: string;
}

const globalForR2 = globalThis as unknown as {
  r2Client?: S3Client;
  r2Signature?: string;
};

export function getR2Config(): R2Config | null {
  const bucket = process.env.R2_BUCKET?.trim();
  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const publicUrl = process.env.R2_PUBLIC_URL?.trim().replace(/\/+$/, '');

  if (!bucket || !accountId || !accessKeyId || !secretAccessKey) {
    return null;
  }

  return { bucket, accountId, accessKeyId, secretAccessKey, publicUrl };
}

export function isObjectStorageEnabled(): boolean {
  return getR2Config() !== null;
}

function getR2Client(): { client: S3Client; config: R2Config } | null {
  const config = getR2Config();
  if (!config) return null;

  const signature = `${config.accountId}:${config.accessKeyId}:${config.bucket}`;
  if (!globalForR2.r2Client || globalForR2.r2Signature !== signature) {
    globalForR2.r2Client = new S3Client({
      region: 'auto',
      endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
    });
    globalForR2.r2Signature = signature;
  }

  return { client: globalForR2.r2Client, config };
}

export function resolveUploadLocation(targetDir: string, fileName: string) {
  const resolvedTargetDir = path.isAbsolute(targetDir)
    ? path.resolve(targetDir)
    : path.resolve(/*turbopackIgnore: true*/ process.cwd(), targetDir);
  const uploadsRoot = path.resolve(/*turbopackIgnore: true*/ process.cwd(), 'public', 'uploads');

  if (
    resolvedTargetDir !== uploadsRoot &&
    !resolvedTargetDir.startsWith(`${uploadsRoot}${path.sep}`)
  ) {
    throw new Error('Upload target must be inside public/uploads.');
  }

  const safeFileName = path.basename(fileName);
  if (!safeFileName || safeFileName === '.' || safeFileName === '..') {
    throw new Error('Invalid upload file name.');
  }

  const absolutePath = path.join(resolvedTargetDir, safeFileName);
  const publicDir = path.resolve(process.cwd(), 'public');
  const rel = path.relative(publicDir, absolutePath).replace(/\\/g, '/');
  const relativePath = rel.startsWith('/') ? rel : `/${rel}`;
  const objectKey = relativePath.replace(/^\/+/, '');

  return {
    relativePath,
    objectKey,
    absolutePath,
    fileName: safeFileName,
  };
}

export async function saveBufferToUploads(options: {
  buffer: Buffer;
  targetDir: string;
  fileName: string;
  contentType: string;
  exclusive?: boolean;
}): Promise<{
  relativePath: string;
  absolutePath: string;
  fileName: string;
  size: number;
}> {
  const location = resolveUploadLocation(options.targetDir, options.fileName);
  const r2 = getR2Client();

  if (r2) {
    await r2.client.send(
      new PutObjectCommand({
        Bucket: r2.config.bucket,
        Key: location.objectKey,
        Body: options.buffer,
        ContentType: options.contentType,
        CacheControl: 'public, max-age=31536000, immutable',
      })
    );
  } else {
    await fs.mkdir(path.dirname(location.absolutePath), { recursive: true });
    await fs.writeFile(
      location.absolutePath,
      options.buffer,
      options.exclusive ? { flag: 'wx' } : undefined
    );
  }

  return {
    relativePath: location.relativePath,
    absolutePath: location.absolutePath,
    fileName: location.fileName,
    size: options.buffer.length,
  };
}

export async function deleteRemoteUploadObject(objectKey: string): Promise<void> {
  const r2 = getR2Client();
  if (!r2) return;

  const cleanKey = objectKey.replace(/^\/+/, '');
  if (!cleanKey.startsWith('uploads/')) return;

  await r2.client.send(
    new DeleteObjectCommand({
      Bucket: r2.config.bucket,
      Key: cleanKey,
    })
  );
}

export async function getRemoteUploadObject(objectKey: string): Promise<{
  stream: ReadableStream<Uint8Array>;
  contentType?: string;
  contentLength?: number;
} | null> {
  const r2 = getR2Client();
  if (!r2) return null;

  const cleanKey = objectKey.replace(/^\/+/, '');
  if (!cleanKey.startsWith('uploads/')) return null;

  try {
    const response = await r2.client.send(
      new GetObjectCommand({
        Bucket: r2.config.bucket,
        Key: cleanKey,
      })
    );

    if (!response.Body) return null;

    const stream =
      typeof response.Body.transformToWebStream === 'function'
        ? (response.Body.transformToWebStream() as ReadableStream<Uint8Array>)
        : (response.Body as unknown as ReadableStream<Uint8Array>);

    return {
      stream,
      contentType: response.ContentType,
      contentLength:
        typeof response.ContentLength === 'number' ? response.ContentLength : undefined,
    };
  } catch (error) {
    const errObj = error as { name?: string; $metadata?: { httpStatusCode?: number } };
    if (errObj?.name === 'NoSuchKey' || errObj?.$metadata?.httpStatusCode === 404) {
      return null;
    }
    throw error;
  }
}

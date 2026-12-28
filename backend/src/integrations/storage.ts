import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import jwt from 'jsonwebtoken';
import type { Env } from '../config/env';

export interface UploadTicket {
  uploadUrl: string;
  headers: Record<string, string>;
}

export interface ObjectStorage {
  createUpload(key: string, contentType: string, size: number): Promise<UploadTicket>;
  publicUrl(key: string): string;
}

const TICKET_TTL_SECONDS = 300;

class S3Storage implements ObjectStorage {
  private readonly client: S3Client;

  constructor(
    private readonly bucket: string,
    region: string,
    private readonly baseUrl: string,
  ) {
    this.client = new S3Client({ region });
  }

  async createUpload(key: string, contentType: string, size: number) {
    // Type and size are signed, so S3 rejects an upload that differs from what was approved.
    const uploadUrl = await getSignedUrl(
      this.client,
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        ContentType: contentType,
        ContentLength: size,
        CacheControl: 'public, max-age=31536000, immutable',
      }),
      {
        expiresIn: TICKET_TTL_SECONDS,
        signableHeaders: new Set(['content-type', 'content-length', 'cache-control']),
      },
    );
    return {
      uploadUrl,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    };
  }

  publicUrl(key: string) {
    return `${this.baseUrl.replace(/\/$/, '')}/${key}`;
  }
}

interface LocalTicket {
  key: string;
  contentType: string;
  size: number;
}

/** Development stand-in for S3 that keeps files on disk behind the same signed-upload flow. */
export class LocalStorage implements ObjectStorage {
  constructor(
    private readonly directory: string,
    private readonly apiUrl: string,
    private readonly secret: string,
  ) {}

  createUpload(key: string, contentType: string, size: number) {
    const ticket = jwt.sign({ key, contentType, size }, this.secret, {
      algorithm: 'HS256',
      audience: 'upload',
      expiresIn: TICKET_TTL_SECONDS,
    });
    return Promise.resolve({
      uploadUrl: `${this.apiUrl}/local-storage/${ticket}`,
      headers: { 'Content-Type': contentType },
    });
  }

  publicUrl(key: string) {
    return `${this.apiUrl}/local-storage/${key}`;
  }

  verifyTicket(token: string): LocalTicket {
    return jwt.verify(token, this.secret, {
      algorithms: ['HS256'],
      audience: 'upload',
    }) as unknown as LocalTicket;
  }

  async save(key: string, content: Buffer) {
    const target = path.join(this.root, key);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, content);
  }

  get root() {
    return path.resolve(this.directory);
  }
}

export function createStorage(env: Env): ObjectStorage {
  if (env.S3_BUCKET && env.S3_REGION && env.S3_PUBLIC_URL) {
    return new S3Storage(env.S3_BUCKET, env.S3_REGION, env.S3_PUBLIC_URL);
  }
  return new LocalStorage(env.LOCAL_UPLOAD_DIR, env.API_PUBLIC_URL, env.JWT_SECRET);
}

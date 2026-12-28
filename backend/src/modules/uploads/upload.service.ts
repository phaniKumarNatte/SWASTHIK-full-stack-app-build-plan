import { randomUUID } from 'node:crypto';
import { AppError } from '../../common/errors/app-error';
import type { AuthContext } from '../../common/http/types';
import type { ObjectStorage } from '../../integrations/storage';
import type { CreateUploadBody } from './upload.validation';

const EXTENSION = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' } as const;

export class UploadService {
  constructor(private readonly storage: ObjectStorage) {}

  async create(auth: AuthContext, { contentType, size }: CreateUploadBody) {
    const key = `uploads/${auth.userPublicId}/${randomUUID()}.${EXTENSION[contentType]}`;
    const ticket = await this.storage.createUpload(key, contentType, size);
    return { key, ...ticket, publicUrl: this.storage.publicUrl(key) };
  }

  /** People may only attach files they uploaded themselves. */
  assertOwned(key: string, auth: AuthContext) {
    const pattern = new RegExp(`^uploads/${auth.userPublicId}/[0-9a-f-]{36}\\.(jpg|png|webp)$`);
    if (!pattern.test(key)) throw AppError.badRequest('Unknown image');
  }

  url(key: string): string;
  url(key: string | null): string | null;
  url(key: string | null) {
    return key ? this.storage.publicUrl(key) : null;
  }
}

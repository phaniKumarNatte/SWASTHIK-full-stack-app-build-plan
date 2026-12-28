import { api } from '../api/client';
import type { UploadTicket } from '../api/types';

export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export type PhotoType = (typeof PHOTO_TYPES)[number];

export const isPhotoType = (type: string): type is PhotoType =>
  (PHOTO_TYPES as readonly string[]).includes(type);

/** Sends a photo straight to storage and returns the key to attach to a record. */
export async function uploadPhoto(blob: Blob, contentType: PhotoType): Promise<string> {
  const ticket = await api.post<UploadTicket>('/uploads', { contentType, size: blob.size });
  const response = await fetch(ticket.uploadUrl, {
    method: 'PUT',
    headers: ticket.headers as Record<string, string>,
    body: blob,
  });
  if (!response.ok) throw new Error(`Upload failed with status ${response.status}`);
  return ticket.key;
}

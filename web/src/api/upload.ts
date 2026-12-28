import axios from 'axios';
import { api } from './client';
import { ApiError, toApiError } from './errors';

const TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const IMAGE_ACCEPT = TYPES.join(',');
const MAX_BYTES = 5 * 1024 * 1024;

export interface UploadedImage {
  key: string;
  url: string;
}

export async function uploadImage(file: File): Promise<UploadedImage> {
  const contentType = TYPES.find((type) => type === file.type);
  if (!contentType) throw new ApiError(0, 'IMAGE_TYPE', 'Choose a JPG, PNG or WebP image');
  if (file.size > MAX_BYTES) throw new ApiError(0, 'IMAGE_SIZE', 'Images can be up to 5 MB');
  const ticket = await api.post('/uploads', { body: { contentType, size: file.size } });
  try {
    // Straight to storage: our cookies and headers must not go with it.
    await axios.put(ticket.uploadUrl, file, { headers: ticket.headers, timeout: 60_000 });
  } catch (error) {
    throw toApiError(error);
  }
  return { key: ticket.key, url: ticket.publicUrl };
}

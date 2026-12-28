import { z } from 'zod';

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export const createUploadBody = z.object({
  contentType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  size: z.number().int().positive().max(MAX_IMAGE_BYTES, 'Images can be up to 5 MB'),
});
export type CreateUploadBody = z.output<typeof createUploadBody>;

export const uploadTicketDto = z
  .object({
    key: z.string(),
    uploadUrl: z.string(),
    headers: z.record(z.string(), z.string()),
    publicUrl: z.string(),
  })
  .meta({ id: 'UploadTicket' });

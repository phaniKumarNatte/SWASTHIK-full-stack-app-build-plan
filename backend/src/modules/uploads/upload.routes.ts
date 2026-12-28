import express, { Router } from 'express';
import { AppError } from '../../common/errors/app-error';
import { ApiRouter } from '../../common/http/api-router';
import type { RateLimiter } from '../../common/middleware/rate-limit';
import type { LocalStorage } from '../../integrations/storage';
import type { UploadController } from './upload.controller';
import { createUploadBody, MAX_IMAGE_BYTES, uploadTicketDto } from './upload.validation';

export function uploadRoutes(c: UploadController, limiter: RateLimiter): ApiRouter {
  const api = new ApiRouter('Uploads');
  api.post('/uploads', {
    summary: 'Get a short-lived URL for uploading one image',
    access: 'user',
    body: createUploadBody,
    response: uploadTicketDto,
    status: 201,
    before: [limiter({ name: 'uploads', windowMs: 60 * 60_000, max: 100 })],
    handler: c.create,
  });
  return api;
}

const SIGNATURES: Record<string, (bytes: Buffer) => boolean> = {
  'image/jpeg': (bytes) => bytes.subarray(0, 3).toString('hex') === 'ffd8ff',
  'image/png': (bytes) => bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a',
  'image/webp': (bytes) =>
    bytes.subarray(0, 4).toString() === 'RIFF' && bytes.subarray(8, 12).toString() === 'WEBP',
};

/** Accepts and serves files in development, when S3 is not configured. */
export function localStorageRoutes(storage: LocalStorage): Router {
  const router = Router();
  router.put(
    '/:ticket',
    express.raw({ type: Object.keys(SIGNATURES), limit: MAX_IMAGE_BYTES }),
    async (req, res) => {
      let ticket;
      try {
        ticket = storage.verifyTicket(String(req.params.ticket));
      } catch {
        throw AppError.forbidden('This upload link has expired');
      }
      const content: unknown = req.body;
      if (
        !Buffer.isBuffer(content) ||
        content.length !== ticket.size ||
        !SIGNATURES[ticket.contentType]?.(content)
      ) {
        throw AppError.badRequest('The file does not match the approved upload');
      }
      await storage.save(ticket.key, content);
      res.status(200).end();
    },
  );
  router.use(
    express.static(storage.root, {
      index: false,
      setHeaders: (res) => res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin'),
    }),
  );
  return router;
}

import type { RequestHandler } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import type { Redis } from 'ioredis';
import { RedisStore, type RedisReply } from 'rate-limit-redis';
import { AppError } from '../errors/app-error';
import { hashToken } from '../utils/tokens';

interface Limit {
  name: string;
  windowMs: number;
  max: number;
  /** Counts per submitted account identifier instead of per IP address. */
  byIdentifier?: boolean;
}

export type RateLimiter = (limit: Limit) => RequestHandler;

export function createRateLimiter(redis: Redis): RateLimiter {
  return ({ name, windowMs, max, byIdentifier }) =>
    rateLimit({
      windowMs,
      limit: max,
      standardHeaders: 'draft-7',
      legacyHeaders: false,
      // Prefer serving requests over an outage when Redis is briefly unavailable.
      passOnStoreError: true,
      store: new RedisStore({
        prefix: `rate:${name}:`,
        sendCommand: (command: string, ...args: string[]) =>
          redis.call(command, ...args) as Promise<RedisReply>,
      }),
      keyGenerator: (req) => {
        const identifier: unknown = (req.body as { identifier?: unknown } | undefined)?.identifier;
        if (byIdentifier && typeof identifier === 'string') {
          return hashToken(identifier.toLowerCase().replace(/\s/g, ''));
        }
        // Many mobile customers share one carrier IP, so signed-in users are counted individually.
        return req.auth ? `user-${req.auth.userId}` : ipKeyGenerator(req.ip ?? '');
      },
      handler: (_req, _res, next) =>
        next(new AppError(429, 'RATE_LIMITED', 'Too many attempts. Please try again later.')),
    });
}

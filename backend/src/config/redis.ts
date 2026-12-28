import { Redis } from 'ioredis';
import { env } from './env';
import { logger } from './logger';

/** Requests fail fast when Redis is down; workers wait for it to return, as BullMQ requires. */
export function createRedis(use: 'requests' | 'worker' = 'requests'): Redis {
  const redis = new Redis(env.REDIS_URL, {
    maxRetriesPerRequest: use === 'worker' ? null : 1,
    lazyConnect: true,
  });
  redis.on('error', (err: Error) => logger.error({ err }, 'redis connection error'));
  return redis;
}

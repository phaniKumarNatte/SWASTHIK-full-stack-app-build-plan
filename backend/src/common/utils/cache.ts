import type { Redis } from 'ioredis';
import type { Logger } from 'pino';

/** Read-through JSON cache. If Redis fails, requests fall back to the database. */
export class Cache {
  constructor(
    private readonly redis: Redis,
    private readonly logger: Logger,
  ) {}

  async remember<T>(key: string, ttlSeconds: number, load: () => Promise<T>): Promise<T> {
    try {
      const hit = await this.redis.get(`cache:${key}`);
      if (hit) return JSON.parse(hit) as T;
    } catch (err) {
      this.logger.warn({ err, key }, 'cache read failed');
    }
    const value = await load();
    try {
      await this.redis.set(`cache:${key}`, JSON.stringify(value), 'EX', ttlSeconds);
    } catch (err) {
      this.logger.warn({ err, key }, 'cache write failed');
    }
    return value;
  }

  async forget(...keys: string[]): Promise<void> {
    try {
      await this.redis.del(keys.map((key) => `cache:${key}`));
    } catch (err) {
      this.logger.warn({ err, keys }, 'cache invalidation failed');
    }
  }
}

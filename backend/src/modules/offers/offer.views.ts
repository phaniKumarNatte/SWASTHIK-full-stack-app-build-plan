import type { Redis } from 'ioredis';
import type { Logger } from 'pino';

const PENDING = 'views:pending';
const FLUSHING = 'views:flushing';

/** Buffers view counts in Redis so browsing never writes to, or locks, the offers table. */
export class OfferViews {
  constructor(
    private readonly redis: Redis,
    private readonly logger: Logger,
  ) {}

  record(offerId: number) {
    this.redis
      .hincrby(PENDING, String(offerId), 1)
      .catch((err: unknown) => this.logger.warn({ err }, 'view not counted'));
  }

  /** Hands the buffered counts to `write`. A failed flush is retried on the next run. */
  async flush(write: (views: Map<number, number>) => Promise<void>) {
    if (!(await this.redis.exists(FLUSHING))) {
      if (!(await this.redis.exists(PENDING))) return;
      await this.redis.rename(PENDING, FLUSHING);
    }
    const counts = await this.redis.hgetall(FLUSHING);
    await write(new Map(Object.entries(counts).map(([id, n]) => [Number(id), Number(n)])));
    await this.redis.del(FLUSHING);
  }
}

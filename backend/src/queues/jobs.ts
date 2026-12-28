import { Queue } from 'bullmq';
import type { Redis } from 'ioredis';
import type { LinkMessage } from '../integrations/messaging';

export const QUEUE_NAME = 'swasthik';

export type NotificationType =
  | 'new_deal'
  | 'offer_expiring'
  | 'medical_camp'
  | 'saved_store_update'
  | 'announcement'
  | 'account';

export type Audience =
  | { kind: 'users'; userIds: number[] }
  | { kind: 'everyone' }
  | { kind: 'business-savers'; businessId: number }
  | { kind: 'offer-savers'; offerId: number }
  | {
      kind: 'nearby';
      latitude: number;
      longitude: number;
      radiusM: number;
      /** Skips people already told through the business they saved. */
      excludeSaversOf?: number;
    };

export interface Campaign {
  /** Identifies the event; a user is notified at most once per key, even across retries. */
  dedupeKey: string;
  type: NotificationType;
  title: string;
  body: string;
  data?: Record<string, string>;
  audience: Audience;
}

export interface JobPayloads {
  'send-message': LinkMessage;
  notify: Campaign;
  'push-campaign': { dedupeKey: string; afterId: number };
  'offer-live': { offerId: number };
  'expire-offers': Record<string, never>;
  'flush-views': Record<string, never>;
  'remind-expiring': Record<string, never>;
  cleanup: Record<string, never>;
}

export type JobName = keyof JobPayloads;

export interface JobQueue {
  add<N extends JobName>(
    name: N,
    payload: JobPayloads[N],
    options?: { jobId?: string; delayMs?: number },
  ): Promise<void>;
}

export function createQueue(connection: Redis) {
  const queue = new Queue(QUEUE_NAME, {
    connection,
    defaultJobOptions: {
      attempts: 5,
      backoff: { type: 'exponential', delay: 5000 },
      removeOnComplete: { age: 86_400, count: 5000 },
      removeOnFail: { age: 14 * 86_400 },
    },
  });
  const jobs: JobQueue = {
    async add(name, payload, options = {}) {
      await queue.add(name, payload, {
        ...(options.jobId && { jobId: options.jobId }),
        ...(options.delayMs && { delay: Math.max(options.delayMs, 0) }),
        // Completed messages hold sign-in links, so they are not kept in Redis.
        ...(name === 'send-message' && { removeOnComplete: true, removeOnFail: { age: 3600 } }),
      });
    },
  };
  return { queue, jobs };
}

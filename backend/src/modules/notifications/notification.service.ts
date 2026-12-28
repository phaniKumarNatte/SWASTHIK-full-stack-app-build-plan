import { randomUUID } from 'node:crypto';
import type { PageQuery } from '../../common/http/schemas';
import type { AuthContext } from '../../common/http/types';
import { byId, toPage } from '../../common/utils/cursor';
import type { Notification } from '../../database/models';
import type { PushSender } from '../../integrations/push';
import type { Campaign, JobQueue } from '../../queues/jobs';
import type { Actor, AuditService } from '../admin/audit.service';
import type { LocationService } from '../locations/location.service';
import type { NotificationRepository } from './notification.repository';
import type { BroadcastBody } from './notification.validation';

const AUDIENCE_BATCH = 1000;
const PUSH_BATCH = 200;
const MAX_MESSAGES_PER_SEND = 500;
const AREA_RADIUS_M = 30_000;

interface Dependencies {
  repository: NotificationRepository;
  locations: LocationService;
  push: PushSender;
  audit: AuditService;
  jobs: JobQueue;
}

export class NotificationService {
  constructor(private readonly deps: Dependencies) {}

  async list(auth: AuthContext, query: PageQuery) {
    const rows = await this.deps.repository.list(auth.userId, query);
    const page = toPage(rows, query.limit, byId);
    return { ...page, items: page.items.map(toDto) };
  }

  async unread(auth: AuthContext) {
    return { count: await this.deps.repository.countUnread(auth.userId) };
  }

  async markRead(auth: AuthContext, id?: string) {
    await this.deps.repository.markRead(auth.userId, id);
  }

  async broadcast(actor: Actor, { title, body, areaSlug }: BroadcastBody) {
    const area = areaSlug ? await this.deps.locations.requireArea(areaSlug) : null;
    const id = randomUUID();
    await this.deps.jobs.add('notify', {
      dedupeKey: `broadcast-${id}`,
      type: 'announcement',
      title,
      body,
      audience: area
        ? {
            kind: 'nearby',
            latitude: area.latitude,
            longitude: area.longitude,
            radiusM: AREA_RADIUS_M,
          }
        : { kind: 'everyone' },
    });
    await this.deps.audit.record(
      actor,
      'notification.broadcast',
      { type: 'notification', id },
      { title, areaSlug },
    );
  }

  /** Worker step 1: writes in-app notifications, then queues their push delivery. */
  async deliverCampaign(campaign: Campaign) {
    let afterUserId = 0;
    for (;;) {
      const userIds = await this.deps.repository.audience(
        campaign.audience,
        campaign.type,
        afterUserId,
        AUDIENCE_BATCH,
      );
      if (userIds.length > 0) await this.deps.repository.createMany(campaign, userIds);
      if (userIds.length < AUDIENCE_BATCH) break;
      afterUserId = userIds.at(-1) ?? afterUserId;
    }
    await this.queuePush(campaign.dedupeKey, 0);
  }

  /** Worker step 2: one batch per job, so a retry repeats at most that batch. */
  async pushCampaign(dedupeKey: string, afterId: number) {
    const { repository, push } = this.deps;
    const batch = await repository.campaignBatch(dedupeKey, afterId, PUSH_BATCH);
    const last = batch.at(-1);
    if (!last) return;

    const byUser = new Map(batch.map((row) => [row.userId, row]));
    const devices = await repository.deviceTokens([...byUser.keys()]);
    const messages = devices.flatMap((device) => {
      const row = byUser.get(device.userId);
      return row
        ? [
            {
              token: device.token,
              title: row.title,
              body: row.body,
              data: { ...toStrings(row.data), notificationId: row.publicId },
            },
          ]
        : [];
    });
    for (let start = 0; start < messages.length; start += MAX_MESSAGES_PER_SEND) {
      const dead = await push.send(messages.slice(start, start + MAX_MESSAGES_PER_SEND));
      if (dead.length > 0) await repository.removeDeviceTokens(dead);
    }
    if (batch.length === PUSH_BATCH) await this.queuePush(dedupeKey, last.id);
  }

  private queuePush(dedupeKey: string, afterId: number) {
    return this.deps.jobs.add(
      'push-campaign',
      { dedupeKey, afterId },
      { jobId: `push-${dedupeKey}-${afterId}` },
    );
  }
}

const toStrings = (data: Record<string, unknown> | null) =>
  Object.fromEntries(Object.entries(data ?? {}).map(([key, value]) => [key, String(value)]));

function toDto(row: Notification) {
  const { screen, id } = row.data ?? {};
  return {
    id: row.publicId,
    type: row.type,
    title: row.title,
    body: row.body,
    target: typeof screen === 'string' && typeof id === 'string' ? { screen, id } : null,
    isRead: !!row.readAt,
    createdAt: row.createdAt.toISOString(),
  };
}

import { z } from 'zod';
import { pageOf, timestamp } from '../../common/http/schemas';

export const notificationDto = z
  .object({
    id: z.string(),
    type: z.enum([
      'new_deal',
      'offer_expiring',
      'medical_camp',
      'saved_store_update',
      'announcement',
      'account',
    ]),
    title: z.string(),
    body: z.string(),
    /** Where tapping the notification leads. */
    target: z.object({ screen: z.string(), id: z.string() }).nullable(),
    isRead: z.boolean(),
    createdAt: timestamp,
  })
  .meta({ id: 'Notification' });

export const notificationPage = pageOf(notificationDto, 'NotificationPage');
export const unreadDto = z.object({ count: z.number() }).meta({ id: 'UnreadCount' });

export const broadcastBody = z.object({
  title: z.string().trim().min(3, 'Enter a title').max(150),
  body: z.string().trim().min(3, 'Enter a message').max(500),
  /** Omit to reach everyone. */
  areaSlug: z.string().max(80).nullable().default(null),
});
export type BroadcastBody = z.output<typeof broadcastBody>;

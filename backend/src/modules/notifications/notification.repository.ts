import { Op, QueryTypes, type Sequelize } from 'sequelize';
import type { PageQuery } from '../../common/http/schemas';
import { decodeIdCursor } from '../../common/utils/cursor';
import { DeviceToken, Notification } from '../../database/models';
import type { Audience, Campaign, NotificationType } from '../../queues/jobs';

/** The user setting that must be on for each kind of notification. */
const PREFERENCE: Partial<Record<NotificationType, string>> = {
  new_deal: 'p.notify_flash_deals',
  offer_expiring: 'p.notify_flash_deals',
  medical_camp: 'p.notify_medical_camps',
  saved_store_update: 'p.notify_saved_stores',
};

export class NotificationRepository {
  constructor(private readonly sequelize: Sequelize) {}

  list(userId: number, { cursor, limit }: PageQuery) {
    const before = decodeIdCursor(cursor);
    return Notification.findAll({
      where: { userId, ...(before && { id: { [Op.lt]: before } }) },
      order: [['id', 'DESC']],
      limit: limit + 1,
    });
  }

  countUnread(userId: number) {
    return Notification.count({ where: { userId, readAt: null } });
  }

  markRead(userId: number, publicId?: string) {
    return Notification.update(
      { readAt: new Date() },
      { where: { userId, readAt: null, ...(publicId && { publicId }) } },
    );
  }

  async audience(
    audience: Audience,
    type: NotificationType,
    afterUserId: number,
    limit: number,
  ): Promise<number[]> {
    const preference = PREFERENCE[type];
    const where = [
      `u.status = 'active'`,
      'u.id > :afterUserId',
      ...(preference ? [`${preference} = 1`] : []),
      ...audienceConditions(audience),
    ];
    const rows = await this.sequelize.query<{ id: number }>(
      `SELECT u.id FROM users u LEFT JOIN user_preferences p ON p.user_id = u.id
       WHERE ${where.join(' AND ')} ORDER BY u.id LIMIT :limit`,
      {
        type: QueryTypes.SELECT,
        replacements: { excludeSaversOf: null, ...audience, afterUserId, limit },
      },
    );
    return rows.map((row) => row.id);
  }

  /** The unique (user, dedupe key) index drops anyone a previous attempt already reached. */
  async createMany(campaign: Campaign, userIds: number[]) {
    await Notification.bulkCreate(
      userIds.map((userId) => ({
        userId,
        type: campaign.type,
        title: campaign.title,
        body: campaign.body,
        data: campaign.data ?? null,
        dedupeKey: campaign.dedupeKey,
      })),
      { ignoreDuplicates: true },
    );
  }

  campaignBatch(dedupeKey: string, afterId: number, limit: number) {
    return Notification.findAll({
      where: { dedupeKey, id: { [Op.gt]: afterId } },
      order: [['id', 'ASC']],
      limit,
    });
  }

  /** Devices of these users whose session is still signed in. */
  deviceTokens(userIds: number[]) {
    return DeviceToken.findAll({
      where: { userId: userIds },
      include: [
        {
          association: 'session',
          attributes: [],
          required: true,
          where: { revokedAt: null, expiresAt: { [Op.gt]: new Date() } },
        },
      ],
    });
  }

  deleteOlderThan(days: number) {
    return Notification.destroy({
      where: { createdAt: { [Op.lt]: new Date(Date.now() - days * 86_400_000) } },
    });
  }

  removeDeviceTokens(tokens: string[]) {
    return DeviceToken.destroy({ where: { token: tokens } });
  }
}

function audienceConditions(audience: Audience): string[] {
  switch (audience.kind) {
    case 'everyone':
      return [];
    case 'users':
      return ['u.id IN (:userIds)'];
    case 'business-savers':
      return [
        'EXISTS (SELECT 1 FROM saved_businesses s WHERE s.user_id = u.id AND s.business_id = :businessId)',
      ];
    case 'offer-savers':
      return [
        'EXISTS (SELECT 1 FROM saved_offers s WHERE s.user_id = u.id AND s.offer_id = :offerId)',
      ];
    case 'nearby':
      return [
        `EXISTS (SELECT 1 FROM user_locations l WHERE l.user_id = u.id AND l.is_default = 1
           AND ST_Distance_Sphere(POINT(l.longitude, l.latitude), POINT(:longitude, :latitude)) <= :radiusM)`,
        ...(audience.excludeSaversOf
          ? [
              // Only people the savers campaign actually reaches, i.e. with that setting on.
              `NOT (COALESCE(p.notify_saved_stores, 1) = 1 AND EXISTS (SELECT 1 FROM saved_businesses s
                 WHERE s.user_id = u.id AND s.business_id = :excludeSaversOf))`,
            ]
          : []),
      ];
  }
}

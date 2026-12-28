import {
  type CreationAttributes,
  Op,
  QueryTypes,
  type Sequelize,
  type Transaction,
  type WhereOptions,
} from 'sequelize';
import type { PageQuery } from '../../common/http/schemas';
import { decodeCursor, decodeIdCursor } from '../../common/utils/cursor';
import { searchTerms } from '../../common/utils/search';
import {
  Business,
  BusinessHours,
  BusinessImage,
  BusinessOwner,
  SavedBusiness,
} from '../../database/models';
import { nearbyReplacements, nearbySql } from '../../database/spatial';
import type { OpeningSlot } from '../../common/utils/opening-hours';
import type { BusinessListQuery } from './business.validation';

const DEFAULT_RADIUS_KM = 25;

const DETAILS = [
  { association: 'category' as const, paranoid: false },
  { association: 'area' as const },
  { association: 'hours' as const, separate: true },
  {
    association: 'images' as const,
    separate: true,
    order: [['sortOrder', 'ASC'] as [string, string]],
  },
];

export interface RankedId {
  id: number;
  sortValue: number;
  distance: number | null;
}

export class BusinessRepository {
  constructor(private readonly sequelize: Sequelize) {}

  transaction<T>(work: (tx: Transaction) => Promise<T>) {
    return this.sequelize.transaction(work);
  }

  /** Approved businesses, nearest first when a location is given, otherwise newest first. */
  async search(query: BusinessListQuery): Promise<RankedId[]> {
    const origin =
      query.latitude !== undefined && query.longitude !== undefined
        ? { latitude: query.latitude, longitude: query.longitude }
        : undefined;
    const cursor = decodeCursor(query.cursor);
    const terms = query.q ? searchTerms(query.q) : undefined;
    const where = [`b.status = 'approved'`, 'b.deleted_at IS NULL'];
    if (origin) where.push(nearbySql.withinBox('b.location'));
    if (query.category) where.push('(c.slug = :category OR parent.slug = :category)');
    if (terms) {
      where.push(
        terms.fullText
          ? '(MATCH(b.name, b.description) AGAINST (:fullText IN BOOLEAN MODE) OR c.name LIKE :like)'
          : '(b.name LIKE :like OR c.name LIKE :like)',
      );
    }
    const having = [
      ...(origin ? ['distance <= :radiusM'] : []),
      ...(cursor
        ? [
            origin
              ? '(sortValue > :cursorValue OR (sortValue = :cursorValue AND b.id > :cursorId))'
              : 'b.id < :cursorId',
          ]
        : []),
    ];
    const distance = origin ? nearbySql.distance('b.location') : 'NULL';
    return this.sequelize.query<RankedId>(
      `SELECT b.id AS id, ${distance} AS distance, ${origin ? distance : '0'} AS sortValue
       FROM businesses b
       JOIN categories c ON c.id = b.category_id
       LEFT JOIN categories parent ON parent.id = c.parent_id
       WHERE ${where.join(' AND ')}
       ${having.length ? `HAVING ${having.join(' AND ').replaceAll('b.id', 'id')}` : ''}
       ORDER BY ${origin ? 'sortValue ASC, id ASC' : 'id DESC'}
       LIMIT :limit`,
      {
        type: QueryTypes.SELECT,
        replacements: {
          ...(origin && nearbyReplacements(origin, (query.radiusKm ?? DEFAULT_RADIUS_KM) * 1000)),
          category: query.category ?? null,
          fullText: terms?.fullText ?? null,
          like: terms?.like ?? null,
          cursorValue: cursor?.[0] ?? null,
          cursorId: cursor?.[1] ?? null,
          limit: query.limit + 1,
        },
      },
    );
  }

  async findManyById(ids: number[]) {
    if (ids.length === 0) return [];
    const rows = await Business.findAll({ where: { id: ids }, include: DETAILS });
    const byId = new Map(rows.map((row) => [row.id, row]));
    return ids.flatMap((id) => byId.get(id) ?? []);
  }

  findApproved(publicId: string) {
    return Business.findOne({ where: { publicId, status: 'approved' }, include: DETAILS });
  }

  findByPublicId(publicId: string) {
    return Business.findOne({ where: { publicId }, include: DETAILS });
  }

  listOwned(userId: number) {
    return Business.findAll({
      include: [
        ...DETAILS,
        { association: 'owners', where: { id: userId }, attributes: ['id'], required: true },
      ],
      order: [['id', 'ASC']],
    });
  }

  findOwned(publicId: string, userId: number) {
    return Business.findOne({
      where: { publicId },
      include: [
        ...DETAILS,
        { association: 'owners', where: { id: userId }, attributes: ['id'], required: true },
      ],
    });
  }

  countOwned(userId: number) {
    return BusinessOwner.count({ where: { userId } });
  }

  async ownerIds(businessId: number) {
    const rows = await BusinessOwner.findAll({ where: { businessId } });
    return rows.map((row) => row.userId);
  }

  listForAdmin(
    query: PageQuery & { status?: Business['status'] | undefined; q?: string | undefined },
  ) {
    const before = decodeIdCursor(query.cursor);
    const where: WhereOptions<Business> = {
      ...(query.status && { status: query.status }),
      ...(query.q && { name: { [Op.substring]: query.q } }),
      ...(before && { id: { [Op.lt]: before } }),
    };
    return Business.findAll({
      where,
      include: DETAILS,
      order: [['id', 'DESC']],
      limit: query.limit + 1,
    });
  }

  async create(values: CreationAttributes<Business>, ownerId: number, tx: Transaction) {
    const business = await Business.create(values, { transaction: tx });
    await BusinessOwner.create({ businessId: business.id, userId: ownerId }, { transaction: tx });
    return business;
  }

  async replaceHours(businessId: number, slots: OpeningSlot[]) {
    await this.transaction(async (tx) => {
      await BusinessHours.destroy({ where: { businessId }, transaction: tx });
      await BusinessHours.bulkCreate(
        slots.map((slot) => ({ ...slot, businessId })),
        { transaction: tx },
      );
    });
  }

  async addImage(businessId: number, imageKey: string, max: number) {
    return this.transaction(async (tx) => {
      await Business.findByPk(businessId, { lock: tx.LOCK.UPDATE, transaction: tx });
      const count = await BusinessImage.count({ where: { businessId }, transaction: tx });
      if (count >= max) return false;
      await BusinessImage.create({ businessId, imageKey, sortOrder: count }, { transaction: tx });
      return true;
    });
  }

  removeImage(businessId: number, id: number) {
    return BusinessImage.destroy({ where: { businessId, id } });
  }

  async savedIds(userId: number | undefined, businessIds: number[]) {
    if (!userId || businessIds.length === 0) return new Set<number>();
    const rows = await SavedBusiness.findAll({ where: { userId, businessId: businessIds } });
    return new Set(rows.map((row) => row.businessId));
  }

  async stats(businessId: number, days: number) {
    const replacements = { businessId, days };
    const [totals] = await this.sequelize.query<{
      activeOffers: number;
      views: number;
      saves: number;
      redemptions: number;
      couponsIssued: number;
    }>(
      `SELECT
         COALESCE(SUM(status = 'active' AND expires_at > UTC_TIMESTAMP(3)), 0) AS activeOffers,
         COALESCE(SUM(view_count), 0) AS views,
         COALESCE(SUM(save_count), 0) AS saves,
         (SELECT COUNT(*) FROM coupon_redemptions r WHERE r.business_id = :businessId) AS redemptions,
         (SELECT COUNT(*) FROM coupons c JOIN offers o2 ON o2.id = c.offer_id
          WHERE o2.business_id = :businessId) AS couponsIssued
       FROM offers WHERE business_id = :businessId AND deleted_at IS NULL`,
      { type: QueryTypes.SELECT, replacements },
    );
    const daily = await this.sequelize.query<{ date: string; count: number }>(
      `SELECT DATE_FORMAT(CONVERT_TZ(redeemed_at, '+00:00', '+05:30'), '%Y-%m-%d') AS date,
              COUNT(*) AS count
       FROM coupon_redemptions
       WHERE business_id = :businessId AND redeemed_at >= UTC_TIMESTAMP() - INTERVAL :days DAY
       GROUP BY date ORDER BY date`,
      { type: QueryTypes.SELECT, replacements },
    );
    return { totals, daily };
  }
}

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
import { Offer, OfferImage, SavedOffer } from '../../database/models';
import { nearbyReplacements, nearbySql } from '../../database/spatial';
import type { RankedId } from '../businesses/business.repository';
import type { OfferListQuery } from './offer.validation';

const DEFAULT_RADIUS_KM = 25;
export const ENDING_SOON_HOURS = 48;

const DETAILS = [
  { association: 'category' as const, paranoid: false },
  {
    association: 'images' as const,
    separate: true,
    order: [['sortOrder', 'ASC'] as [string, string]],
  },
  {
    association: 'business' as const,
    required: true,
    include: [
      { association: 'category' as const, paranoid: false },
      { association: 'hours' as const, separate: true },
    ],
  },
];

/** The single definition of "customers can see this offer". Joins `offers o` and `businesses b`. */
export const LIVE_OFFER_SQL = `o.status = 'active' AND o.starts_at <= UTC_TIMESTAMP(3)
  AND o.expires_at > UTC_TIMESTAMP(3) AND o.deleted_at IS NULL
  AND b.status = 'approved' AND b.deleted_at IS NULL`;

const SORTS = {
  all: { value: '0', direction: 'DESC' },
  popular: { value: '(o.redemption_count * 3 + o.save_count)', direction: 'DESC' },
  ending_soon: { value: 'UNIX_TIMESTAMP(o.expires_at)', direction: 'ASC' },
  nearby: { value: nearbySql.distance('b.location'), direction: 'ASC' },
} as const;

export class OfferRepository {
  constructor(private readonly sequelize: Sequelize) {}

  transaction<T>(work: (tx: Transaction) => Promise<T>) {
    return this.sequelize.transaction(work);
  }

  async search(query: OfferListQuery): Promise<RankedId[]> {
    const { filter } = query;
    const origin =
      query.latitude !== undefined && query.longitude !== undefined
        ? { latitude: query.latitude, longitude: query.longitude }
        : undefined;
    const limitRadius = origin && (filter === 'nearby' || query.radiusKm !== undefined);
    const terms = query.q ? searchTerms(query.q) : undefined;
    const cursor = decodeCursor(query.cursor);
    const sort = SORTS[filter];
    const compare = sort.direction === 'ASC' ? '>' : '<';

    const where = [LIVE_OFFER_SQL];
    if (limitRadius) where.push(nearbySql.withinBox('b.location'));
    if (filter === 'ending_soon') {
      where.push('o.expires_at <= UTC_TIMESTAMP(3) + INTERVAL :endingSoonHours HOUR');
    }
    if (query.category) where.push('(c.slug = :category OR parent.slug = :category)');
    if (query.businessId) where.push('b.public_id = :businessId');
    if (terms) {
      where.push(
        terms.fullText
          ? `(MATCH(o.title, o.description) AGAINST (:fullText IN BOOLEAN MODE)
              OR MATCH(b.name, b.description) AGAINST (:fullText IN BOOLEAN MODE)
              OR c.name LIKE :like)`
          : '(o.title LIKE :like OR b.name LIKE :like OR c.name LIKE :like)',
      );
    }
    const having = [
      ...(limitRadius ? ['distance <= :radiusM'] : []),
      ...(cursor
        ? [
            `(sortValue ${compare} :cursorValue OR (sortValue = :cursorValue AND id ${compare} :cursorId))`,
          ]
        : []),
    ];
    return this.sequelize.query<RankedId>(
      `SELECT o.id AS id, ${origin ? nearbySql.distance('b.location') : 'NULL'} AS distance,
              ${sort.value} AS sortValue
       FROM offers o
       JOIN businesses b ON b.id = o.business_id
       JOIN categories c ON c.id = o.category_id
       LEFT JOIN categories parent ON parent.id = c.parent_id
       WHERE ${where.join(' AND ')}
       ${having.length ? `HAVING ${having.join(' AND ')}` : ''}
       ORDER BY sortValue ${sort.direction}, id ${sort.direction}
       LIMIT :limit`,
      {
        type: QueryTypes.SELECT,
        replacements: {
          ...(origin && nearbyReplacements(origin, (query.radiusKm ?? DEFAULT_RADIUS_KM) * 1000)),
          endingSoonHours: ENDING_SOON_HOURS,
          category: query.category ?? null,
          businessId: query.businessId ?? null,
          fullText: terms?.fullText ?? null,
          like: terms?.like ?? null,
          cursorValue: cursor?.[0] ?? null,
          cursorId: cursor?.[1] ?? null,
          limit: query.limit + 1,
        },
      },
    );
  }

  /** Loads offers with their display associations, preserving the order of `ids`. */
  async findManyById(ids: number[]) {
    if (ids.length === 0) return [];
    const rows = await Offer.findAll({ where: { id: ids }, include: DETAILS });
    const byId = new Map(rows.map((row) => [row.id, row]));
    return ids.flatMap((id) => byId.get(id) ?? []);
  }

  findById(id: number) {
    return Offer.findByPk(id, { include: DETAILS });
  }

  findByPublicId(publicId: string) {
    return Offer.findOne({ where: { publicId }, include: DETAILS });
  }

  findOwned(publicId: string, userId: number) {
    const [category, images, business] = DETAILS;
    return Offer.findOne({
      where: { publicId },
      include: [
        category!,
        images!,
        {
          ...business!,
          include: [
            { association: 'category', paranoid: false },
            { association: 'owners', where: { id: userId }, attributes: ['id'], required: true },
          ],
        },
      ],
    });
  }

  listManaged(
    query: PageQuery & {
      status?: Offer['status'] | undefined;
      q?: string | undefined;
      businessId?: number;
    },
  ) {
    const before = decodeIdCursor(query.cursor);
    const now = new Date();
    // The expiry job runs every minute; reading the date keeps the filter exact in between.
    const status: WhereOptions<Offer> =
      query.status === 'expired'
        ? { [Op.or]: [{ status: 'expired' }, { status: 'active', expiresAt: { [Op.lte]: now } }] }
        : query.status === 'active'
          ? { status: 'active', expiresAt: { [Op.gt]: now } }
          : query.status
            ? { status: query.status }
            : {};
    return Offer.findAll({
      where: {
        [Op.and]: [
          status,
          query.businessId ? { businessId: query.businessId } : {},
          query.q ? { title: { [Op.substring]: query.q } } : {},
          before ? { id: { [Op.lt]: before } } : {},
        ],
      },
      include: DETAILS,
      order: [['id', 'DESC']],
      limit: query.limit + 1,
    });
  }

  async create(values: CreationAttributes<Offer>, imageKeys: string[]) {
    return this.transaction(async (tx) => {
      const offer = await Offer.create(values, { transaction: tx });
      await this.writeImages(offer.id, imageKeys, tx);
      return offer;
    });
  }

  /** Locks the row so the redemption count cannot move while limits are being changed. */
  async update(
    id: number,
    change: (locked: Offer) => Partial<CreationAttributes<Offer>>,
    imageKeys: string[],
  ) {
    await this.transaction(async (tx) => {
      const offer = await Offer.findByPk(id, {
        lock: tx.LOCK.UPDATE,
        transaction: tx,
        rejectOnEmpty: true,
      });
      await offer.update(change(offer), { transaction: tx });
      await OfferImage.destroy({ where: { offerId: id }, transaction: tx });
      await this.writeImages(id, imageKeys, tx);
    });
  }

  private writeImages(offerId: number, imageKeys: string[], tx: Transaction) {
    return OfferImage.bulkCreate(
      imageKeys.map((imageKey, sortOrder) => ({ offerId, imageKey, sortOrder })),
      { transaction: tx },
    );
  }

  async savedIds(userId: number | undefined, offerIds: number[]) {
    if (!userId || offerIds.length === 0) return new Set<number>();
    const rows = await SavedOffer.findAll({ where: { userId, offerId: offerIds } });
    return new Set(rows.map((row) => row.offerId));
  }

  async markExpired() {
    const [count] = await Offer.update(
      { status: 'expired' },
      {
        where: { status: { [Op.in]: ['active', 'paused'] }, expiresAt: { [Op.lte]: new Date() } },
      },
    );
    return count;
  }

  async addViews(views: Map<number, number>) {
    for (const [id, count] of views) {
      await Offer.increment({ viewCount: count }, { where: { id }, silent: true });
    }
  }

  /** Live offers ending within a day that at least one person has saved. */
  findExpiringSaved() {
    return this.sequelize.query<{
      id: number;
      publicId: string;
      title: string;
      businessName: string;
      expiresAt: Date;
    }>(
      `SELECT o.id, o.public_id AS publicId, o.title, b.name AS businessName,
              o.expires_at AS expiresAt
       FROM offers o JOIN businesses b ON b.id = o.business_id
       WHERE ${LIVE_OFFER_SQL} AND o.expires_at <= UTC_TIMESTAMP(3) + INTERVAL 24 HOUR
         AND EXISTS (SELECT 1 FROM saved_offers s WHERE s.offer_id = o.id)`,
      { type: QueryTypes.SELECT },
    );
  }
}

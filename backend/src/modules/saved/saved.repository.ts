import { literal, QueryTypes, type Sequelize } from 'sequelize';
import type { PageQuery } from '../../common/http/schemas';
import { decodeCursor } from '../../common/utils/cursor';
import { Offer, SavedBusiness, SavedOffer } from '../../database/models';

interface SavedRow {
  id: number;
  savedAt: number;
}

export class SavedRepository {
  constructor(private readonly sequelize: Sequelize) {}

  /** The counter moves only when a row is really added or removed, so repeats are harmless. */
  async saveOffer(userId: number, offerId: number) {
    await this.sequelize.transaction(async (transaction) => {
      const [, created] = await SavedOffer.findOrCreate({
        where: { userId, offerId },
        transaction,
      });
      if (created) {
        await Offer.increment('saveCount', { where: { id: offerId }, silent: true, transaction });
      }
    });
  }

  async removeOffer(userId: number, offerId: number) {
    await this.sequelize.transaction(async (transaction) => {
      const removed = await SavedOffer.destroy({ where: { userId, offerId }, transaction });
      if (removed > 0) {
        await Offer.update(
          { saveCount: literal('GREATEST(save_count, 1) - 1') },
          { where: { id: offerId }, silent: true, paranoid: false, transaction },
        );
      }
    });
  }

  async saveBusiness(userId: number, businessId: number) {
    await SavedBusiness.findOrCreate({ where: { userId, businessId } });
  }

  async removeBusiness(userId: number, businessId: number) {
    await SavedBusiness.destroy({ where: { userId, businessId } });
  }

  listOffers(userId: number, query: PageQuery) {
    return this.list(
      `SELECT s.offer_id AS id, UNIX_TIMESTAMP(s.created_at) AS savedAt FROM saved_offers s
       JOIN offers o ON o.id = s.offer_id AND o.deleted_at IS NULL
       JOIN businesses b ON b.id = o.business_id AND b.deleted_at IS NULL AND b.status = 'approved'
       WHERE s.user_id = :userId`,
      userId,
      query,
    );
  }

  listBusinesses(userId: number, query: PageQuery) {
    return this.list(
      `SELECT s.business_id AS id, UNIX_TIMESTAMP(s.created_at) AS savedAt FROM saved_businesses s
       JOIN businesses b ON b.id = s.business_id AND b.deleted_at IS NULL AND b.status = 'approved'
       WHERE s.user_id = :userId`,
      userId,
      query,
    );
  }

  private list(select: string, userId: number, { cursor, limit }: PageQuery) {
    const after = decodeCursor(cursor);
    return this.sequelize.query<SavedRow>(
      `${select}
       ${after ? 'HAVING savedAt < :value OR (savedAt = :value AND id < :id)' : ''}
       ORDER BY savedAt DESC, id DESC LIMIT :limit`,
      {
        type: QueryTypes.SELECT,
        replacements: {
          userId,
          value: after?.[0] ?? null,
          id: after?.[1] ?? null,
          limit: limit + 1,
        },
      },
    );
  }
}

import { Op, type Sequelize, type Transaction, type WhereOptions } from 'sequelize';
import { decodeIdCursor } from '../../common/utils/cursor';
import { Coupon, Offer, User } from '../../database/models';
import type { CouponListQuery } from './coupon.validation';

const WITH_OFFER = {
  association: 'offer' as const,
  paranoid: false,
  required: true,
  include: [{ association: 'business' as const, paranoid: false, required: true }],
};

export class CouponRepository {
  constructor(private readonly sequelize: Sequelize) {}

  transaction<T>(work: (tx: Transaction) => Promise<T>) {
    return this.sequelize.transaction(work);
  }

  findUser(id: number) {
    return User.findByPk(id, { rejectOnEmpty: true });
  }

  /** Every issue and redemption locks the offer first, then the coupon, which avoids deadlocks. */
  lockOffer(where: WhereOptions<Offer>, tx: Transaction) {
    return Offer.findOne({
      where,
      include: [{ association: 'business', required: true }],
      lock: { level: tx.LOCK.UPDATE, of: Offer },
      transaction: tx,
    });
  }

  lockCoupon(id: number, tx: Transaction) {
    return Coupon.findByPk(id, {
      lock: tx.LOCK.UPDATE,
      transaction: tx,
      rejectOnEmpty: true,
    });
  }

  findByCode(code: string) {
    return Coupon.findOne({
      where: { code },
      include: [WITH_OFFER, { association: 'user' }],
    });
  }

  listForOffer(userId: number, offerId: number, tx: Transaction) {
    return Coupon.findAll({
      where: { userId, offerId },
      order: [['sequenceNo', 'ASC']],
      transaction: tx,
    });
  }

  create(
    values: { userId: number; offerId: number; sequenceNo: number; code: string },
    tx: Transaction,
  ) {
    return Coupon.create(values, { transaction: tx });
  }

  list(userId: number, query: CouponListQuery) {
    const before = decodeIdCursor(query.cursor);
    const now = new Date();
    const status: WhereOptions<Coupon> =
      query.status === 'redeemed'
        ? { status: 'redeemed' }
        : query.status === 'active'
          ? { status: 'issued', '$offer.expires_at$': { [Op.gt]: now } }
          : query.status === 'expired'
            ? { status: 'issued', '$offer.expires_at$': { [Op.lte]: now } }
            : { status: { [Op.ne]: 'void' } };
    return Coupon.findAll({
      where: { [Op.and]: [{ userId }, status, before ? { id: { [Op.lt]: before } } : {}] },
      include: [WITH_OFFER],
      order: [['id', 'DESC']],
      limit: query.limit + 1,
    });
  }
}

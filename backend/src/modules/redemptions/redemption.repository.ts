import { type CreationAttributes, Op, type Transaction } from 'sequelize';
import type { PageQuery } from '../../common/http/schemas';
import { decodeIdCursor } from '../../common/utils/cursor';
import { CouponRedemption } from '../../database/models';

export class RedemptionRepository {
  create(values: CreationAttributes<CouponRedemption>, tx: Transaction) {
    return CouponRedemption.create(values, { transaction: tx });
  }

  list({ cursor, limit }: PageQuery, businessId?: number) {
    const before = decodeIdCursor(cursor);
    return CouponRedemption.findAll({
      where: {
        ...(businessId && { businessId }),
        ...(before && { id: { [Op.lt]: before } }),
      },
      include: [
        { association: 'coupon' },
        { association: 'offer', paranoid: false },
        { association: 'business', paranoid: false },
      ],
      order: [['id', 'DESC']],
      limit: limit + 1,
    });
  }
}

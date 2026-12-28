import {
  type CreationOptional,
  DataTypes,
  type InferAttributes,
  type InferCreationAttributes,
  Model,
  type NonAttribute,
  type Sequelize,
} from 'sequelize';
import type { Coupon } from './coupons.model';
import type { Offer } from './offers.model';
import type { Business } from './businesses.model';

export class CouponRedemption extends Model<
  InferAttributes<CouponRedemption>,
  InferCreationAttributes<CouponRedemption>
> {
  declare id: CreationOptional<number>;
  declare publicId: CreationOptional<string>;
  declare couponId: number;
  declare offerId: number;
  declare businessId: number;
  declare redeemedBy: CreationOptional<number | null>;
  declare billAmount: CreationOptional<number | null>;
  declare redeemedAt: Date;

  // Present only when the query includes the association.
  declare coupon?: NonAttribute<Coupon>;
  declare offer?: NonAttribute<Offer>;
  declare business?: NonAttribute<Business>;
}

export function initCouponRedemption(sequelize: Sequelize): void {
  CouponRedemption.init(
    {
      id: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
      },
      publicId: { type: DataTypes.UUID, allowNull: false, defaultValue: DataTypes.UUIDV4 },
      couponId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
      offerId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
      businessId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
      redeemedBy: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
      billAmount: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
      redeemedAt: { type: DataTypes.DATE(3), allowNull: false },
    },
    { sequelize, tableName: 'coupon_redemptions', timestamps: false },
  );
}

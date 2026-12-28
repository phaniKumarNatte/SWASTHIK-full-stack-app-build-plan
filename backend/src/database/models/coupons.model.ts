import {
  type CreationOptional,
  DataTypes,
  type InferAttributes,
  type InferCreationAttributes,
  Model,
  type NonAttribute,
  type Sequelize,
} from 'sequelize';
import type { Offer } from './offers.model';
import type { User } from './users.model';

export class Coupon extends Model<InferAttributes<Coupon>, InferCreationAttributes<Coupon>> {
  declare id: CreationOptional<number>;
  declare publicId: CreationOptional<string>;
  declare offerId: number;
  declare userId: CreationOptional<number | null>;
  declare sequenceNo: CreationOptional<number>;
  declare code: string;
  declare status: CreationOptional<'issued' | 'redeemed' | 'void'>;
  declare redeemedAt: CreationOptional<Date | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  // Present only when the query includes the association.
  declare offer?: NonAttribute<Offer>;
  declare user?: NonAttribute<User | null>;
}

export function initCoupon(sequelize: Sequelize): void {
  Coupon.init(
    {
      id: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
      },
      publicId: { type: DataTypes.UUID, allowNull: false, defaultValue: DataTypes.UUIDV4 },
      offerId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
      userId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
      sequenceNo: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
      code: { type: DataTypes.STRING(16), allowNull: false },
      status: {
        type: DataTypes.ENUM('issued', 'redeemed', 'void'),
        allowNull: false,
        defaultValue: 'issued',
      },
      redeemedAt: { type: DataTypes.DATE(3), allowNull: true },
      createdAt: { type: DataTypes.DATE(3), allowNull: false },
      updatedAt: { type: DataTypes.DATE(3), allowNull: false },
    },
    { sequelize, tableName: 'coupons' },
  );
}

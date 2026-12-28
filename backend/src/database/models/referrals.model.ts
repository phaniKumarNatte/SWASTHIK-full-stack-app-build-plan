import {
  type CreationOptional,
  DataTypes,
  type InferAttributes,
  type InferCreationAttributes,
  Model,
  type Sequelize,
} from 'sequelize';

export class Referral extends Model<InferAttributes<Referral>, InferCreationAttributes<Referral>> {
  declare id: CreationOptional<number>;
  declare referrerId: number;
  declare referredId: number;
  declare createdAt: CreationOptional<Date>;
}

export function initReferral(sequelize: Sequelize): void {
  Referral.init(
    {
      id: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
      },
      referrerId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
      referredId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
      createdAt: { type: DataTypes.DATE(3), allowNull: false },
    },
    { sequelize, tableName: 'referrals', updatedAt: false },
  );
}

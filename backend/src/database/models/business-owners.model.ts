import {
  type CreationOptional,
  DataTypes,
  type InferAttributes,
  type InferCreationAttributes,
  Model,
  type Sequelize,
} from 'sequelize';

export class BusinessOwner extends Model<
  InferAttributes<BusinessOwner>,
  InferCreationAttributes<BusinessOwner>
> {
  declare businessId: number;
  declare userId: number;
  declare createdAt: CreationOptional<Date>;
}

export function initBusinessOwner(sequelize: Sequelize): void {
  BusinessOwner.init(
    {
      businessId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, primaryKey: true },
      userId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, primaryKey: true },
      createdAt: { type: DataTypes.DATE(3), allowNull: false },
    },
    { sequelize, tableName: 'business_owners', updatedAt: false },
  );
}

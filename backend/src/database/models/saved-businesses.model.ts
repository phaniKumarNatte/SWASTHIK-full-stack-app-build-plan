import {
  type CreationOptional,
  DataTypes,
  type InferAttributes,
  type InferCreationAttributes,
  Model,
  type Sequelize,
} from 'sequelize';

export class SavedBusiness extends Model<
  InferAttributes<SavedBusiness>,
  InferCreationAttributes<SavedBusiness>
> {
  declare userId: number;
  declare businessId: number;
  declare createdAt: CreationOptional<Date>;
}

export function initSavedBusiness(sequelize: Sequelize): void {
  SavedBusiness.init(
    {
      userId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, primaryKey: true },
      businessId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, primaryKey: true },
      createdAt: { type: DataTypes.DATE(3), allowNull: false },
    },
    { sequelize, tableName: 'saved_businesses', updatedAt: false },
  );
}

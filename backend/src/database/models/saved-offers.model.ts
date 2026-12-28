import {
  type CreationOptional,
  DataTypes,
  type InferAttributes,
  type InferCreationAttributes,
  Model,
  type Sequelize,
} from 'sequelize';

export class SavedOffer extends Model<
  InferAttributes<SavedOffer>,
  InferCreationAttributes<SavedOffer>
> {
  declare userId: number;
  declare offerId: number;
  declare createdAt: CreationOptional<Date>;
}

export function initSavedOffer(sequelize: Sequelize): void {
  SavedOffer.init(
    {
      userId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, primaryKey: true },
      offerId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, primaryKey: true },
      createdAt: { type: DataTypes.DATE(3), allowNull: false },
    },
    { sequelize, tableName: 'saved_offers', updatedAt: false },
  );
}

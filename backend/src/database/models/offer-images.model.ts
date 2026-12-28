import {
  type CreationOptional,
  DataTypes,
  type InferAttributes,
  type InferCreationAttributes,
  Model,
  type Sequelize,
} from 'sequelize';

export class OfferImage extends Model<
  InferAttributes<OfferImage>,
  InferCreationAttributes<OfferImage>
> {
  declare id: CreationOptional<number>;
  declare offerId: number;
  declare imageKey: string;
  declare sortOrder: CreationOptional<number>;
  declare createdAt: CreationOptional<Date>;
}

export function initOfferImage(sequelize: Sequelize): void {
  OfferImage.init(
    {
      id: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
      },
      offerId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
      imageKey: { type: DataTypes.STRING(255), allowNull: false },
      sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      createdAt: { type: DataTypes.DATE(3), allowNull: false },
    },
    { sequelize, tableName: 'offer_images', updatedAt: false },
  );
}

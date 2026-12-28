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
import type { Category } from './categories.model';

export class Banner extends Model<InferAttributes<Banner>, InferCreationAttributes<Banner>> {
  declare id: CreationOptional<number>;
  declare publicId: CreationOptional<string>;
  declare offerId: CreationOptional<number | null>;
  declare categoryId: CreationOptional<number | null>;
  declare title: string;
  declare subtitle: CreationOptional<string | null>;
  declare ctaLabel: CreationOptional<string>;
  declare imageKey: CreationOptional<string | null>;
  declare sortOrder: CreationOptional<number>;
  declare isActive: CreationOptional<boolean>;
  declare startsAt: CreationOptional<Date | null>;
  declare endsAt: CreationOptional<Date | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  // Present only when the query includes the association.
  declare offer?: NonAttribute<Offer | null>;
  declare category?: NonAttribute<Category | null>;
}

export function initBanner(sequelize: Sequelize): void {
  Banner.init(
    {
      id: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
      },
      publicId: { type: DataTypes.UUID, allowNull: false, defaultValue: DataTypes.UUIDV4 },
      offerId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
      categoryId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
      title: { type: DataTypes.STRING(100), allowNull: false },
      subtitle: { type: DataTypes.STRING(150), allowNull: true },
      ctaLabel: { type: DataTypes.STRING(30), allowNull: false, defaultValue: 'Shop Now' },
      imageKey: { type: DataTypes.STRING(255), allowNull: true },
      sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      startsAt: { type: DataTypes.DATE(3), allowNull: true },
      endsAt: { type: DataTypes.DATE(3), allowNull: true },
      createdAt: { type: DataTypes.DATE(3), allowNull: false },
      updatedAt: { type: DataTypes.DATE(3), allowNull: false },
    },
    { sequelize, tableName: 'banners' },
  );
}

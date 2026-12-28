import {
  type CreationOptional,
  DataTypes,
  type InferAttributes,
  type InferCreationAttributes,
  Model,
  type NonAttribute,
  type Sequelize,
} from 'sequelize';
import type { Business } from './businesses.model';
import type { Category } from './categories.model';
import type { OfferImage } from './offer-images.model';

export class Offer extends Model<InferAttributes<Offer>, InferCreationAttributes<Offer>> {
  declare id: CreationOptional<number>;
  declare publicId: CreationOptional<string>;
  declare businessId: number;
  declare categoryId: number;
  declare createdBy: CreationOptional<number | null>;
  declare title: string;
  declare description: string;
  declare discountType: 'percentage' | 'flat' | 'other';
  declare discountValue: CreationOptional<number | null>;
  declare discountLabel: string;
  declare minBillAmount: CreationOptional<number | null>;
  declare appliesDineIn: CreationOptional<boolean>;
  declare appliesTakeaway: CreationOptional<boolean>;
  declare appliesInStore: CreationOptional<boolean>;
  declare terms: string[];
  declare status: CreationOptional<'draft' | 'active' | 'paused' | 'expired'>;
  declare startsAt: Date;
  declare expiresAt: Date;
  declare maxRedemptions: CreationOptional<number | null>;
  declare perUserLimit: CreationOptional<number>;
  declare redemptionCount: CreationOptional<number>;
  declare saveCount: CreationOptional<number>;
  declare viewCount: CreationOptional<number>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  declare deletedAt: CreationOptional<Date | null>;

  // Present only when the query includes the association.
  declare business?: NonAttribute<Business>;
  declare category?: NonAttribute<Category>;
  declare images?: NonAttribute<OfferImage[]>;
}

export function initOffer(sequelize: Sequelize): void {
  Offer.init(
    {
      id: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
      },
      publicId: { type: DataTypes.UUID, allowNull: false, defaultValue: DataTypes.UUIDV4 },
      businessId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
      categoryId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
      createdBy: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
      title: { type: DataTypes.STRING(150), allowNull: false },
      description: { type: DataTypes.TEXT, allowNull: false },
      discountType: { type: DataTypes.ENUM('percentage', 'flat', 'other'), allowNull: false },
      discountValue: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
      discountLabel: { type: DataTypes.STRING(40), allowNull: false },
      minBillAmount: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
      appliesDineIn: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      appliesTakeaway: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      appliesInStore: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      terms: { type: DataTypes.JSON, allowNull: false },
      status: {
        type: DataTypes.ENUM('draft', 'active', 'paused', 'expired'),
        allowNull: false,
        defaultValue: 'draft',
      },
      startsAt: { type: DataTypes.DATE(3), allowNull: false },
      expiresAt: { type: DataTypes.DATE(3), allowNull: false },
      maxRedemptions: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
      perUserLimit: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
      redemptionCount: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      saveCount: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      viewCount: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      createdAt: { type: DataTypes.DATE(3), allowNull: false },
      updatedAt: { type: DataTypes.DATE(3), allowNull: false },
      deletedAt: { type: DataTypes.DATE(3), allowNull: true },
    },
    { sequelize, tableName: 'offers', paranoid: true },
  );
}

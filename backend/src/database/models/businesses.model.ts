import {
  type CreationOptional,
  DataTypes,
  type InferAttributes,
  type InferCreationAttributes,
  Model,
  type NonAttribute,
  type Sequelize,
} from 'sequelize';
import type { Category } from './categories.model';
import type { Area } from './areas.model';
import type { BusinessHours } from './business-hours.model';
import type { BusinessImage } from './business-images.model';
import type { User } from './users.model';

export class Business extends Model<InferAttributes<Business>, InferCreationAttributes<Business>> {
  declare id: CreationOptional<number>;
  declare publicId: CreationOptional<string>;
  declare categoryId: number;
  declare areaId: number;
  declare name: string;
  declare description: CreationOptional<string | null>;
  declare phone: string;
  declare email: CreationOptional<string | null>;
  declare website: CreationOptional<string | null>;
  declare address: string;
  declare pincode: string;
  declare latitude: number;
  declare longitude: number;
  declare logoKey: CreationOptional<string | null>;
  declare coverKey: CreationOptional<string | null>;
  declare status: CreationOptional<'pending' | 'approved' | 'rejected' | 'suspended'>;
  declare statusReason: CreationOptional<string | null>;
  declare reviewedBy: CreationOptional<number | null>;
  declare reviewedAt: CreationOptional<Date | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  declare deletedAt: CreationOptional<Date | null>;

  // Present only when the query includes the association.
  declare category?: NonAttribute<Category>;
  declare area?: NonAttribute<Area>;
  declare hours?: NonAttribute<BusinessHours[]>;
  declare images?: NonAttribute<BusinessImage[]>;
  declare owners?: NonAttribute<User[]>;
}

export function initBusiness(sequelize: Sequelize): void {
  Business.init(
    {
      id: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
      },
      publicId: { type: DataTypes.UUID, allowNull: false, defaultValue: DataTypes.UUIDV4 },
      categoryId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
      areaId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
      name: { type: DataTypes.STRING(150), allowNull: false },
      description: { type: DataTypes.TEXT, allowNull: true },
      phone: { type: DataTypes.STRING(16), allowNull: false },
      email: { type: DataTypes.STRING(254), allowNull: true },
      website: { type: DataTypes.STRING(255), allowNull: true },
      address: { type: DataTypes.STRING(255), allowNull: false },
      pincode: { type: DataTypes.CHAR(6), allowNull: false },
      latitude: { type: DataTypes.DECIMAL(9, 6), allowNull: false },
      longitude: { type: DataTypes.DECIMAL(9, 6), allowNull: false },
      logoKey: { type: DataTypes.STRING(255), allowNull: true },
      coverKey: { type: DataTypes.STRING(255), allowNull: true },
      status: {
        type: DataTypes.ENUM('pending', 'approved', 'rejected', 'suspended'),
        allowNull: false,
        defaultValue: 'pending',
      },
      statusReason: { type: DataTypes.STRING(500), allowNull: true },
      reviewedBy: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
      reviewedAt: { type: DataTypes.DATE(3), allowNull: true },
      createdAt: { type: DataTypes.DATE(3), allowNull: false },
      updatedAt: { type: DataTypes.DATE(3), allowNull: false },
      deletedAt: { type: DataTypes.DATE(3), allowNull: true },
    },
    { sequelize, tableName: 'businesses', paranoid: true },
  );
}

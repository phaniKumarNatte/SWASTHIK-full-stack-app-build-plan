import {
  type CreationOptional,
  DataTypes,
  type InferAttributes,
  type InferCreationAttributes,
  Model,
  type NonAttribute,
  type Sequelize,
} from 'sequelize';
import type { Area } from './areas.model';

export class UserLocation extends Model<
  InferAttributes<UserLocation>,
  InferCreationAttributes<UserLocation>
> {
  declare id: CreationOptional<number>;
  declare publicId: CreationOptional<string>;
  declare userId: number;
  declare areaId: CreationOptional<number | null>;
  declare label: string;
  declare latitude: number;
  declare longitude: number;
  declare isDefault: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  // Present only when the query includes the association.
  declare area?: NonAttribute<Area | null>;
}

export function initUserLocation(sequelize: Sequelize): void {
  UserLocation.init(
    {
      id: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
      },
      publicId: { type: DataTypes.UUID, allowNull: false, defaultValue: DataTypes.UUIDV4 },
      userId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
      areaId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
      label: { type: DataTypes.STRING(80), allowNull: false },
      latitude: { type: DataTypes.DECIMAL(9, 6), allowNull: false },
      longitude: { type: DataTypes.DECIMAL(9, 6), allowNull: false },
      isDefault: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      createdAt: { type: DataTypes.DATE(3), allowNull: false },
      updatedAt: { type: DataTypes.DATE(3), allowNull: false },
    },
    { sequelize, tableName: 'user_locations' },
  );
}

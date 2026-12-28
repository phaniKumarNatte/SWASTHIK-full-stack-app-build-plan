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

export class HealthcareEvent extends Model<
  InferAttributes<HealthcareEvent>,
  InferCreationAttributes<HealthcareEvent>
> {
  declare id: CreationOptional<number>;
  declare publicId: CreationOptional<string>;
  declare businessId: CreationOptional<number | null>;
  declare areaId: number;
  declare createdBy: CreationOptional<number | null>;
  declare eventType: 'medical_camp' | 'op_schedule';
  declare title: string;
  declare description: CreationOptional<string | null>;
  declare organizerName: string;
  declare doctorName: CreationOptional<string | null>;
  declare contactPhone: CreationOptional<string | null>;
  declare isFree: CreationOptional<boolean>;
  declare address: string;
  declare latitude: number;
  declare longitude: number;
  declare imageKey: CreationOptional<string | null>;
  declare status: CreationOptional<'draft' | 'published' | 'cancelled'>;
  declare startsAt: Date;
  declare endsAt: Date;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  declare deletedAt: CreationOptional<Date | null>;

  // Present only when the query includes the association.
  declare area?: NonAttribute<Area>;
}

export function initHealthcareEvent(sequelize: Sequelize): void {
  HealthcareEvent.init(
    {
      id: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
      },
      publicId: { type: DataTypes.UUID, allowNull: false, defaultValue: DataTypes.UUIDV4 },
      businessId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
      areaId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
      createdBy: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
      eventType: { type: DataTypes.ENUM('medical_camp', 'op_schedule'), allowNull: false },
      title: { type: DataTypes.STRING(150), allowNull: false },
      description: { type: DataTypes.TEXT, allowNull: true },
      organizerName: { type: DataTypes.STRING(150), allowNull: false },
      doctorName: { type: DataTypes.STRING(150), allowNull: true },
      contactPhone: { type: DataTypes.STRING(16), allowNull: true },
      isFree: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      address: { type: DataTypes.STRING(255), allowNull: false },
      latitude: { type: DataTypes.DECIMAL(9, 6), allowNull: false },
      longitude: { type: DataTypes.DECIMAL(9, 6), allowNull: false },
      imageKey: { type: DataTypes.STRING(255), allowNull: true },
      status: {
        type: DataTypes.ENUM('draft', 'published', 'cancelled'),
        allowNull: false,
        defaultValue: 'draft',
      },
      startsAt: { type: DataTypes.DATE(3), allowNull: false },
      endsAt: { type: DataTypes.DATE(3), allowNull: false },
      createdAt: { type: DataTypes.DATE(3), allowNull: false },
      updatedAt: { type: DataTypes.DATE(3), allowNull: false },
      deletedAt: { type: DataTypes.DATE(3), allowNull: true },
    },
    { sequelize, tableName: 'healthcare_events', paranoid: true },
  );
}

import {
  type CreationOptional,
  DataTypes,
  type InferAttributes,
  type InferCreationAttributes,
  Model,
  type Sequelize,
} from 'sequelize';

export class Notification extends Model<
  InferAttributes<Notification>,
  InferCreationAttributes<Notification>
> {
  declare id: CreationOptional<number>;
  declare publicId: CreationOptional<string>;
  declare userId: number;
  declare type:
    | 'new_deal'
    | 'offer_expiring'
    | 'medical_camp'
    | 'saved_store_update'
    | 'announcement'
    | 'account';
  declare title: string;
  declare body: string;
  declare data: CreationOptional<Record<string, unknown> | null>;
  declare dedupeKey: CreationOptional<string | null>;
  declare readAt: CreationOptional<Date | null>;
  declare createdAt: CreationOptional<Date>;
}

export function initNotification(sequelize: Sequelize): void {
  Notification.init(
    {
      id: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
      },
      publicId: { type: DataTypes.UUID, allowNull: false, defaultValue: DataTypes.UUIDV4 },
      userId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
      type: {
        type: DataTypes.ENUM(
          'new_deal',
          'offer_expiring',
          'medical_camp',
          'saved_store_update',
          'announcement',
          'account',
        ),
        allowNull: false,
      },
      title: { type: DataTypes.STRING(150), allowNull: false },
      body: { type: DataTypes.STRING(500), allowNull: false },
      data: { type: DataTypes.JSON, allowNull: true },
      dedupeKey: { type: DataTypes.STRING(120), allowNull: true },
      readAt: { type: DataTypes.DATE(3), allowNull: true },
      createdAt: { type: DataTypes.DATE(3), allowNull: false },
    },
    { sequelize, tableName: 'notifications', updatedAt: false },
  );
}

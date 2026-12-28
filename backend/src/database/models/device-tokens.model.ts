import {
  type CreationOptional,
  DataTypes,
  type InferAttributes,
  type InferCreationAttributes,
  Model,
  type Sequelize,
} from 'sequelize';

export class DeviceToken extends Model<
  InferAttributes<DeviceToken>,
  InferCreationAttributes<DeviceToken>
> {
  declare id: CreationOptional<number>;
  declare userId: number;
  declare sessionId: number;
  declare token: string;
  declare platform: 'android' | 'ios';
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export function initDeviceToken(sequelize: Sequelize): void {
  DeviceToken.init(
    {
      id: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
      },
      userId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
      sessionId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
      token: { type: DataTypes.STRING(512), allowNull: false },
      platform: { type: DataTypes.ENUM('android', 'ios'), allowNull: false },
      createdAt: { type: DataTypes.DATE(3), allowNull: false },
      updatedAt: { type: DataTypes.DATE(3), allowNull: false },
    },
    { sequelize, tableName: 'device_tokens' },
  );
}

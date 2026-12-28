import {
  type CreationOptional,
  DataTypes,
  type InferAttributes,
  type InferCreationAttributes,
  Model,
  type NonAttribute,
  type Sequelize,
} from 'sequelize';
import type { User } from './users.model';

export class UserSession extends Model<
  InferAttributes<UserSession>,
  InferCreationAttributes<UserSession>
> {
  declare id: CreationOptional<number>;
  declare publicId: CreationOptional<string>;
  declare userId: number;
  declare clientType: 'mobile' | 'web';
  declare userAgent: CreationOptional<string | null>;
  declare ipAddress: CreationOptional<string | null>;
  declare lastUsedAt: Date;
  declare expiresAt: Date;
  declare revokedAt: CreationOptional<Date | null>;
  declare revokedReason: CreationOptional<
    'logout' | 'password_changed' | 'token_reuse' | 'admin' | null
  >;
  declare createdAt: CreationOptional<Date>;

  // Present only when the query includes the association.
  declare user?: NonAttribute<User>;
}

export function initUserSession(sequelize: Sequelize): void {
  UserSession.init(
    {
      id: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
      },
      publicId: { type: DataTypes.UUID, allowNull: false, defaultValue: DataTypes.UUIDV4 },
      userId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
      clientType: { type: DataTypes.ENUM('mobile', 'web'), allowNull: false },
      userAgent: { type: DataTypes.STRING(512), allowNull: true },
      ipAddress: { type: DataTypes.STRING(45), allowNull: true },
      lastUsedAt: { type: DataTypes.DATE(3), allowNull: false },
      expiresAt: { type: DataTypes.DATE(3), allowNull: false },
      revokedAt: { type: DataTypes.DATE(3), allowNull: true },
      revokedReason: {
        type: DataTypes.ENUM('logout', 'password_changed', 'token_reuse', 'admin'),
        allowNull: true,
      },
      createdAt: { type: DataTypes.DATE(3), allowNull: false },
    },
    { sequelize, tableName: 'user_sessions', updatedAt: false },
  );
}

import {
  type CreationOptional,
  DataTypes,
  type InferAttributes,
  type InferCreationAttributes,
  Model,
  type NonAttribute,
  type Sequelize,
} from 'sequelize';
import type { Role } from './roles.model';
import type { UserPreferences } from './user-preferences.model';

export class User extends Model<InferAttributes<User>, InferCreationAttributes<User>> {
  declare id: CreationOptional<number>;
  declare publicId: CreationOptional<string>;
  declare fullName: string;
  declare email: CreationOptional<string | null>;
  declare phone: CreationOptional<string | null>;
  declare passwordHash: CreationOptional<string | null>;
  declare emailVerifiedAt: CreationOptional<Date | null>;
  declare phoneVerifiedAt: CreationOptional<Date | null>;
  declare avatarKey: CreationOptional<string | null>;
  declare status: CreationOptional<'active' | 'suspended'>;
  declare referralCode: string;
  declare lastLoginAt: CreationOptional<Date | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  // Present only when the query includes the association.
  declare roles?: NonAttribute<Role[]>;
  declare preferences?: NonAttribute<UserPreferences>;
}

export function initUser(sequelize: Sequelize): void {
  User.init(
    {
      id: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
      },
      publicId: { type: DataTypes.UUID, allowNull: false, defaultValue: DataTypes.UUIDV4 },
      fullName: { type: DataTypes.STRING(120), allowNull: false },
      email: { type: DataTypes.STRING(254), allowNull: true },
      phone: { type: DataTypes.STRING(16), allowNull: true },
      passwordHash: { type: DataTypes.STRING(255), allowNull: true },
      emailVerifiedAt: { type: DataTypes.DATE(3), allowNull: true },
      phoneVerifiedAt: { type: DataTypes.DATE(3), allowNull: true },
      avatarKey: { type: DataTypes.STRING(255), allowNull: true },
      status: {
        type: DataTypes.ENUM('active', 'suspended'),
        allowNull: false,
        defaultValue: 'active',
      },
      referralCode: { type: DataTypes.STRING(12), allowNull: false },
      lastLoginAt: { type: DataTypes.DATE(3), allowNull: true },
      createdAt: { type: DataTypes.DATE(3), allowNull: false },
      updatedAt: { type: DataTypes.DATE(3), allowNull: false },
    },
    { sequelize, tableName: 'users' },
  );
}

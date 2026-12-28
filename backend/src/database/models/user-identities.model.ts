import {
  type CreationOptional,
  DataTypes,
  type InferAttributes,
  type InferCreationAttributes,
  Model,
  type Sequelize,
} from 'sequelize';

export class UserIdentity extends Model<
  InferAttributes<UserIdentity>,
  InferCreationAttributes<UserIdentity>
> {
  declare id: CreationOptional<number>;
  declare userId: number;
  declare provider: 'google' | 'apple';
  declare providerUserId: string;
  declare createdAt: CreationOptional<Date>;
}

export function initUserIdentity(sequelize: Sequelize): void {
  UserIdentity.init(
    {
      id: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
      },
      userId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
      provider: { type: DataTypes.ENUM('google', 'apple'), allowNull: false },
      providerUserId: { type: DataTypes.STRING(191), allowNull: false },
      createdAt: { type: DataTypes.DATE(3), allowNull: false },
    },
    { sequelize, tableName: 'user_identities', updatedAt: false },
  );
}

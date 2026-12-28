import {
  type CreationOptional,
  DataTypes,
  type InferAttributes,
  type InferCreationAttributes,
  Model,
  type Sequelize,
} from 'sequelize';

export class UserPreferences extends Model<
  InferAttributes<UserPreferences>,
  InferCreationAttributes<UserPreferences>
> {
  declare userId: number;
  declare language: CreationOptional<'en' | 'te' | 'hi'>;
  declare notifyFlashDeals: CreationOptional<boolean>;
  declare notifyMedicalCamps: CreationOptional<boolean>;
  declare notifySavedStores: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export function initUserPreferences(sequelize: Sequelize): void {
  UserPreferences.init(
    {
      userId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, primaryKey: true },
      language: { type: DataTypes.ENUM('en', 'te', 'hi'), allowNull: false, defaultValue: 'en' },
      notifyFlashDeals: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      notifyMedicalCamps: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      notifySavedStores: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      createdAt: { type: DataTypes.DATE(3), allowNull: false },
      updatedAt: { type: DataTypes.DATE(3), allowNull: false },
    },
    { sequelize, tableName: 'user_preferences' },
  );
}

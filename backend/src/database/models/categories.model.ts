import {
  type CreationOptional,
  DataTypes,
  type InferAttributes,
  type InferCreationAttributes,
  Model,
  type NonAttribute,
  type Sequelize,
} from 'sequelize';

export class Category extends Model<InferAttributes<Category>, InferCreationAttributes<Category>> {
  declare id: CreationOptional<number>;
  declare parentId: CreationOptional<number | null>;
  declare slug: string;
  declare name: string;
  declare nameTe: CreationOptional<string | null>;
  declare nameHi: CreationOptional<string | null>;
  declare icon: string;
  declare sortOrder: CreationOptional<number>;
  declare isActive: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  declare deletedAt: CreationOptional<Date | null>;

  // Present only when the query includes the association.
  declare parent?: NonAttribute<Category | null>;
}

export function initCategory(sequelize: Sequelize): void {
  Category.init(
    {
      id: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
      },
      parentId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
      slug: { type: DataTypes.STRING(80), allowNull: false },
      name: { type: DataTypes.STRING(80), allowNull: false },
      nameTe: { type: DataTypes.STRING(80), allowNull: true },
      nameHi: { type: DataTypes.STRING(80), allowNull: true },
      icon: { type: DataTypes.STRING(50), allowNull: false },
      sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      createdAt: { type: DataTypes.DATE(3), allowNull: false },
      updatedAt: { type: DataTypes.DATE(3), allowNull: false },
      deletedAt: { type: DataTypes.DATE(3), allowNull: true },
    },
    { sequelize, tableName: 'categories', paranoid: true },
  );
}

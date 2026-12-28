import {
  type CreationOptional,
  DataTypes,
  type InferAttributes,
  type InferCreationAttributes,
  Model,
  type Sequelize,
} from 'sequelize';

export class BusinessImage extends Model<
  InferAttributes<BusinessImage>,
  InferCreationAttributes<BusinessImage>
> {
  declare id: CreationOptional<number>;
  declare businessId: number;
  declare imageKey: string;
  declare sortOrder: CreationOptional<number>;
  declare createdAt: CreationOptional<Date>;
}

export function initBusinessImage(sequelize: Sequelize): void {
  BusinessImage.init(
    {
      id: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
      },
      businessId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
      imageKey: { type: DataTypes.STRING(255), allowNull: false },
      sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      createdAt: { type: DataTypes.DATE(3), allowNull: false },
    },
    { sequelize, tableName: 'business_images', updatedAt: false },
  );
}

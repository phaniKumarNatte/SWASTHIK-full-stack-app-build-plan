import {
  type CreationOptional,
  DataTypes,
  type InferAttributes,
  type InferCreationAttributes,
  Model,
  type Sequelize,
} from 'sequelize';

export class BusinessHours extends Model<
  InferAttributes<BusinessHours>,
  InferCreationAttributes<BusinessHours>
> {
  declare id: CreationOptional<number>;
  declare businessId: number;
  declare dayOfWeek: number;
  declare opensAt: string;
  declare closesAt: string;
}

export function initBusinessHours(sequelize: Sequelize): void {
  BusinessHours.init(
    {
      id: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
      },
      businessId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
      dayOfWeek: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false },
      opensAt: { type: DataTypes.TIME, allowNull: false },
      closesAt: { type: DataTypes.TIME, allowNull: false },
    },
    { sequelize, tableName: 'business_hours', timestamps: false },
  );
}

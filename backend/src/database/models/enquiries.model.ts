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
import type { Business } from './businesses.model';
import type { Offer } from './offers.model';

export class Enquiry extends Model<InferAttributes<Enquiry>, InferCreationAttributes<Enquiry>> {
  declare id: CreationOptional<number>;
  declare publicId: CreationOptional<string>;
  declare userId: number;
  declare businessId: number;
  declare offerId: CreationOptional<number | null>;
  declare message: string;
  declare reply: CreationOptional<string | null>;
  declare repliedAt: CreationOptional<Date | null>;
  declare status: CreationOptional<'open' | 'replied' | 'closed'>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  // Present only when the query includes the association.
  declare user?: NonAttribute<User>;
  declare business?: NonAttribute<Business>;
  declare offer?: NonAttribute<Offer | null>;
}

export function initEnquiry(sequelize: Sequelize): void {
  Enquiry.init(
    {
      id: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
      },
      publicId: { type: DataTypes.UUID, allowNull: false, defaultValue: DataTypes.UUIDV4 },
      userId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
      businessId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
      offerId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
      message: { type: DataTypes.STRING(1000), allowNull: false },
      reply: { type: DataTypes.STRING(1000), allowNull: true },
      repliedAt: { type: DataTypes.DATE(3), allowNull: true },
      status: {
        type: DataTypes.ENUM('open', 'replied', 'closed'),
        allowNull: false,
        defaultValue: 'open',
      },
      createdAt: { type: DataTypes.DATE(3), allowNull: false },
      updatedAt: { type: DataTypes.DATE(3), allowNull: false },
    },
    { sequelize, tableName: 'enquiries' },
  );
}

import {
  type CreationOptional,
  DataTypes,
  type InferAttributes,
  type InferCreationAttributes,
  Model,
  type Sequelize,
} from 'sequelize';

export class VerificationToken extends Model<
  InferAttributes<VerificationToken>,
  InferCreationAttributes<VerificationToken>
> {
  declare id: CreationOptional<number>;
  declare userId: number;
  declare purpose: 'password_reset' | 'verify_email' | 'verify_phone';
  declare destination: string;
  declare tokenHash: string;
  declare expiresAt: Date;
  declare usedAt: CreationOptional<Date | null>;
  declare createdAt: CreationOptional<Date>;
}

export function initVerificationToken(sequelize: Sequelize): void {
  VerificationToken.init(
    {
      id: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
      },
      userId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
      purpose: {
        type: DataTypes.ENUM('password_reset', 'verify_email', 'verify_phone'),
        allowNull: false,
      },
      destination: { type: DataTypes.STRING(254), allowNull: false },
      tokenHash: { type: DataTypes.CHAR(64), allowNull: false },
      expiresAt: { type: DataTypes.DATE(3), allowNull: false },
      usedAt: { type: DataTypes.DATE(3), allowNull: true },
      createdAt: { type: DataTypes.DATE(3), allowNull: false },
    },
    { sequelize, tableName: 'verification_tokens', updatedAt: false },
  );
}

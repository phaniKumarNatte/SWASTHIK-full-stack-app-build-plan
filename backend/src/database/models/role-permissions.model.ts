import {
  DataTypes,
  type InferAttributes,
  type InferCreationAttributes,
  Model,
  type Sequelize,
} from 'sequelize';

export class RolePermission extends Model<
  InferAttributes<RolePermission>,
  InferCreationAttributes<RolePermission>
> {
  declare roleId: number;
  declare permissionId: number;
}

export function initRolePermission(sequelize: Sequelize): void {
  RolePermission.init(
    {
      roleId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, primaryKey: true },
      permissionId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, primaryKey: true },
    },
    { sequelize, tableName: 'role_permissions', timestamps: false },
  );
}

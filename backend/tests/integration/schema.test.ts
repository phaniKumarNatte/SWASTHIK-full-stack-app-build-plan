import type { Sequelize } from 'sequelize';
import { createSequelize } from '../../src/database/sequelize';

interface ColumnInfo {
  tableName: string;
  columnName: string;
  isNullable: 'YES' | 'NO';
  columnType: string;
}

// Maintained by MySQL and queried with raw SQL, so deliberately absent from the models.
const DATABASE_ONLY = new Set(['businesses.location', 'healthcare_events.location']);

describe('models match the migrated schema', () => {
  let sequelize: Sequelize;
  beforeAll(() => {
    sequelize = createSequelize();
  });
  afterAll(() => sequelize.close());

  it('has the same tables, columns, nullability and enum values', async () => {
    const [rows] = await sequelize.query(
      `SELECT TABLE_NAME AS tableName, COLUMN_NAME AS columnName,
              IS_NULLABLE AS isNullable, COLUMN_TYPE AS columnType
       FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME <> 'SequelizeMeta'`,
    );
    const describeColumn = (nullable: boolean, enumValues?: readonly string[]) =>
      `${nullable ? 'null' : 'not null'}${enumValues ? ` enum(${enumValues.join()})` : ''}`;

    const actual = Object.fromEntries(
      (rows as ColumnInfo[])
        .map((row) => {
          const values = row.columnType.startsWith('enum(')
            ? row.columnType.slice(5, -1).replaceAll("'", '').split(',')
            : undefined;
          return [
            `${row.tableName}.${row.columnName}`,
            describeColumn(row.isNullable === 'YES', values),
          ] as const;
        })
        .filter(([key]) => !DATABASE_ONLY.has(key)),
    );

    const expected = Object.fromEntries(
      Object.values(sequelize.models).flatMap((model) =>
        Object.values(model.getAttributes()).map((attribute) => [
          `${model.tableName}.${attribute.field}`,
          describeColumn(
            attribute.allowNull !== false,
            (attribute.type as { values?: string[] }).values,
          ),
        ]),
      ),
    );

    expect(Object.keys(expected).length).toBeGreaterThan(200);
    expect(expected).toEqual(actual);
  });
});

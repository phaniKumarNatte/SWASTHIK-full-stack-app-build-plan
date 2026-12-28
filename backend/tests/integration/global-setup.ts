import dotenv from 'dotenv';
import { Redis } from 'ioredis';
import mysql from 'mysql2/promise';

const REFERENCE = [
  'SequelizeMeta',
  'roles',
  'permissions',
  'role_permissions',
  'categories',
  'areas',
];

/** Removes everything earlier runs created, keeping the seeded reference data. */
export default async function setup() {
  const { parsed: env = {} } = dotenv.config({ path: '.env.test', quiet: true });
  if (!env.DB_NAME?.endsWith('_test')) throw new Error('Refusing to clear a non-test database');

  const db = await mysql.createConnection({
    host: env.DB_HOST!,
    port: Number(env.DB_PORT),
    user: env.DB_USER!,
    password: env.DB_PASSWORD!,
    database: env.DB_NAME,
    allowPublicKeyRetrieval: true,
  } as mysql.ConnectionOptions);
  const [tables] = await db.query<mysql.RowDataPacket[]>(
    'SELECT TABLE_NAME AS name FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME NOT IN (?)',
    [REFERENCE],
  );
  await db.query('SET FOREIGN_KEY_CHECKS = 0');
  for (const { name } of tables) await db.query('DELETE FROM ??', [name]);
  await db.query('SET FOREIGN_KEY_CHECKS = 1');
  await db.query("DELETE FROM categories WHERE slug LIKE 'test-%'");
  await db.query("DELETE FROM areas WHERE slug LIKE 'test-%'");
  await db.end();

  const redis = new Redis(env.REDIS_URL!);
  await redis.flushdb();
  await redis.quit();
}

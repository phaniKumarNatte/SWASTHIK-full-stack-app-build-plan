import { readFileSync } from 'node:fs';
import { Sequelize, Transaction } from 'sequelize';
import { env } from '../config/env';
import { logger } from '../config/logger';
import { initModels } from './models';

/** Verified TLS, or an unencrypted connection that env.ts only permits outside production. */
function transportOptions() {
  if (!env.DB_SSL) return { allowPublicKeyRetrieval: true };
  const ca = env.DB_SSL_CA_FILE && readFileSync(env.DB_SSL_CA_FILE, 'utf8');
  return { ssl: { rejectUnauthorized: true, ...(ca && { ca }) } };
}

/** Creates the connection pool and registers every model. The schema is owned by migrations. */
export function createSequelize(): Sequelize {
  const sequelize = new Sequelize(env.DB_NAME, env.DB_USER, env.DB_PASSWORD, {
    dialect: 'mysql',
    host: env.DB_HOST,
    port: env.DB_PORT,
    timezone: '+00:00',
    pool: { max: env.DB_POOL_MAX, min: 0, acquire: 15_000, idle: 10_000 },
    dialectOptions: { decimalNumbers: true, ...transportOptions() },
    // MySQL's default, REPEATABLE READ, takes gap locks that deadlock unrelated inserts. Code that
    // must exclude others locks specific rows with FOR UPDATE instead.
    isolationLevel: Transaction.ISOLATION_LEVELS.READ_COMMITTED,
    define: { underscored: true },
    logging: (sql) => logger.trace({ sql }, 'sql'),
  });
  initModels(sequelize);
  return sequelize;
}

// Connection settings for sequelize-cli. Reads the same variables as src/config/env.ts.
const fs = require('node:fs');
const path = require('node:path');

const nodeEnv = process.env.NODE_ENV ?? 'development';
require('dotenv').config({
  path: path.resolve(__dirname, '../..', nodeEnv === 'test' ? '.env.test' : '.env'),
  quiet: true,
});

const useSsl = process.env.DB_SSL !== 'false';
if (nodeEnv === 'production' && !useSsl) throw new Error('DB_SSL must be true in production');

const caFile = process.env.DB_SSL_CA_FILE;

const connection = {
  dialect: 'mysql',
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT ?? 3306),
  database: process.env.DB_NAME,
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  timezone: '+00:00',
  dialectOptions: useSsl
    ? { ssl: { rejectUnauthorized: true, ...(caFile && { ca: fs.readFileSync(caFile, 'utf8') }) } }
    : { allowPublicKeyRetrieval: true },
};

module.exports = { development: connection, test: connection, production: connection };

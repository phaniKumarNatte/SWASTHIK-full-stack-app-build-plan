import { writeFileSync } from 'node:fs';
import type { Redis } from 'ioredis';
import { API_PREFIX } from '../app';
import { buildOpenApi } from '../common/http/openapi';
import { env } from '../config/env';
import { logger } from '../config/logger';
import { createContainer } from '../container';
import { createSequelize } from '../database/sequelize';
import { createGeocoder, createGoogleVerifier } from '../integrations/google';
import { createPushSender } from '../integrations/push';
import { createStorage } from '../integrations/storage';

// Writes openapi.json for the client type generators. Nothing connects to MySQL or Redis.
const offline = { call: () => Promise.resolve('') } as unknown as Redis;

const { routers } = createContainer({
  env,
  logger,
  sequelize: createSequelize(),
  redis: offline,
  jobs: { add: () => Promise.resolve() },
  storage: createStorage(env),
  push: createPushSender(env, logger),
  google: createGoogleVerifier(env),
  geocoder: createGeocoder(env),
});
const document = buildOpenApi(
  routers.flatMap((router) => router.definitions),
  API_PREFIX,
);
writeFileSync('openapi.json', `${JSON.stringify(document, null, 2)}\n`);
process.exit(0);

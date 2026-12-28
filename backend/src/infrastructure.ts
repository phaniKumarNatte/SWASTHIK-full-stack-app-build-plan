import { env } from './config/env';
import { logger } from './config/logger';
import { createRedis } from './config/redis';
import type { Infrastructure } from './container';
import { createSequelize } from './database/sequelize';
import { createGeocoder, createGoogleVerifier } from './integrations/google';
import { createPushSender } from './integrations/push';
import { createStorage } from './integrations/storage';
import { createQueue } from './queues/jobs';

/** Connects to MySQL and Redis and creates the real integrations. */
export async function connectInfrastructure() {
  const sequelize = createSequelize();
  const redis = createRedis();
  await Promise.all([sequelize.authenticate(), redis.connect()]);
  const { queue, jobs } = createQueue(redis);

  const infra: Infrastructure = {
    env,
    logger,
    sequelize,
    redis,
    jobs,
    storage: createStorage(env),
    push: createPushSender(env, logger),
    google: createGoogleVerifier(env),
    geocoder: createGeocoder(env),
  };
  return {
    infra,
    queue,
    close: async () => {
      await queue.close();
      await Promise.allSettled([sequelize.close(), redis.quit()]);
    },
  };
}

const SHUTDOWN_TIMEOUT_MS = 10_000;

/** Runs `stop` once on SIGTERM or SIGINT, then exits. */
export function onShutdown(stop: () => Promise<void>) {
  let stopping = false;
  const handle = (signal: string) => {
    if (stopping) return;
    stopping = true;
    logger.info({ signal }, 'shutting down');
    setTimeout(() => {
      logger.error('shutdown timed out');
      process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS).unref();
    stop().then(
      () => process.exit(0),
      (err: unknown) => {
        logger.error({ err }, 'shutdown failed');
        process.exit(1);
      },
    );
  };
  process.on('SIGTERM', handle);
  process.on('SIGINT', handle);
}

export function runMain(main: () => Promise<void>) {
  main().catch((err: unknown) => {
    logger.fatal({ err }, 'startup failed');
    process.exit(1);
  });
}

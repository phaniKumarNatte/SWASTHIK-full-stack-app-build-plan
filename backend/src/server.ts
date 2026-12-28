import { createApp } from './app';
import { connectInfrastructure, onShutdown, runMain } from './infrastructure';

runMain(async () => {
  const { infra, close } = await connectInfrastructure();
  const { env, logger, sequelize, redis } = infra;

  const app = createApp({
    ...infra,
    healthChecks: { database: () => sequelize.authenticate(), redis: () => redis.ping() },
  });
  const server = app.listen(env.PORT, (err?: Error) => {
    if (err) {
      logger.fatal({ err }, 'could not start HTTP server');
      process.exit(1);
    }
    logger.info({ port: env.PORT }, 'API listening');
  });

  onShutdown(async () => {
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
      server.closeIdleConnections();
    });
    await close();
  });
});

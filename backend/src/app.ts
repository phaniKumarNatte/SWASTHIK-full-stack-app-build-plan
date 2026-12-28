import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { buildOpenApi } from './common/http/openapi';
import { errorHandler, notFoundHandler } from './common/middleware/error-handler';
import { requestContext } from './common/middleware/request-context';
import { createContainer, type Infrastructure } from './container';
import { LocalStorage } from './integrations/storage';
import { authenticate } from './modules/auth/authenticate';
import { type HealthCheck, healthRoutes } from './modules/health/health.routes';
import { localStorageRoutes } from './modules/uploads/upload.routes';

export interface AppDependencies extends Infrastructure {
  healthChecks: Record<string, HealthCheck>;
}

export const API_PREFIX = '/api/v1';

export function createApp({ healthChecks, ...infra }: AppDependencies): Express {
  const { env, logger, storage } = infra;
  const container = createContainer(infra);
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', env.TRUST_PROXY);

  app.use(requestContext(logger));
  app.use(helmet());
  app.use('/health', healthRoutes(healthChecks));
  app.use(cors({ origin: env.CORS_ORIGINS, credentials: true }));
  if (storage instanceof LocalStorage) app.use('/local-storage', localStorageRoutes(storage));

  if (env.NODE_ENV !== 'production') {
    const document = buildOpenApi(
      container.routers.flatMap((router) => router.definitions),
      `${env.API_PUBLIC_URL}${API_PREFIX}`,
    );
    app.get('/openapi.json', (_req, res) => {
      res.json(document);
    });
    app.use('/docs', swaggerUi.serve, swaggerUi.setup(document));
  }

  app.use(
    API_PREFIX,
    express.json({ limit: '100kb' }),
    cookieParser(),
    authenticate(container.auth),
    container.limiter({ name: 'global', windowMs: 60_000, max: 300 }),
    ...container.routers.map((router) => router.router),
  );

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

import express from 'express';
import request from 'supertest';
import { createRedis } from '../../src/config/redis';
import { createSequelize } from '../../src/database/sequelize';
import { healthRoutes } from '../../src/modules/health/health.routes';

it('is ready when the real MySQL and Redis respond', async () => {
  const sequelize = createSequelize();
  const redis = createRedis();
  try {
    await redis.connect();
    const app = express().use(
      healthRoutes({ database: () => sequelize.authenticate(), redis: () => redis.ping() }),
    );
    const res = await request(app).get('/ready');
    expect(res.body).toEqual({ status: 'ok', checks: { database: 'up', redis: 'up' } });
  } finally {
    await sequelize.close();
    redis.disconnect();
  }
});

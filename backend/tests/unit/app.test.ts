import pino from 'pino';
import request from 'supertest';
import type { Redis } from 'ioredis';
import { parseEnv } from '../../src/config/env';
import { createApp } from '../../src/app';
import type { Infrastructure } from '../../src/container';

const build = (healthChecks = {}) =>
  createApp({
    // Only routes that never reach a service are used here.
    ...({} as Infrastructure),
    env: { ...parseEnv(process.env), CORS_ORIGINS: ['http://allowed.test'] },
    logger: pino({ level: 'silent' }),
    redis: { call: () => Promise.resolve('sha') } as unknown as Redis,
    healthChecks,
  });

describe('HTTP foundation', () => {
  it('returns a structured 404 carrying the request ID', async () => {
    const res = await request(build()).get('/nope').set('X-Request-Id', 'client-id-123');
    expect(res.status).toBe(404);
    expect(res.headers['x-request-id']).toBe('client-id-123');
    expect(res.body).toEqual({
      error: { code: 'NOT_FOUND', message: 'Route not found', requestId: 'client-id-123' },
    });
  });

  it('replaces an unsafe incoming request ID', async () => {
    const res = await request(build()).get('/nope').set('X-Request-Id', 'bad id {inject}');
    expect(res.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('rejects malformed JSON as a client error', async () => {
    const res = await request(build())
      .post('/api/v1/auth/login')
      .set('Content-Type', 'application/json')
      .send('{bad');
    expect(res.status).toBe(400);
  });

  it('allows only configured CORS origins and sets security headers', async () => {
    const allowed = await request(build())
      .get('/openapi.json')
      .set('Origin', 'http://allowed.test');
    const denied = await request(build()).get('/openapi.json').set('Origin', 'http://evil.test');
    expect(allowed.headers['access-control-allow-origin']).toBe('http://allowed.test');
    expect(denied.headers['access-control-allow-origin']).toBeUndefined();
    expect(allowed.headers['x-content-type-options']).toBe('nosniff');
  });

  it('reports a failing dependency without leaking its error', async () => {
    const res = await request(
      build({
        database: () => Promise.reject(new Error('secret host')),
        redis: () => Promise.resolve(),
      }),
    ).get('/health/ready');
    expect(res.status).toBe(503);
    expect(res.body).toEqual({
      status: 'unavailable',
      checks: { database: 'down', redis: 'up' },
    });
  });
});

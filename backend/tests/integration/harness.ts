import { randomInt, randomUUID } from 'node:crypto';
import pino from 'pino';
import request from 'supertest';
import { createApp } from '../../src/app';
import { AppError } from '../../src/common/errors/app-error';
import { parseEnv } from '../../src/config/env';
import { createRedis } from '../../src/config/redis';
import { createContainer, type Infrastructure } from '../../src/container';
import { createSequelize } from '../../src/database/sequelize';
import type { PushMessage } from '../../src/integrations/push';
import type { LinkMessage } from '../../src/integrations/messaging';
import { createStorage } from '../../src/integrations/storage';
import type { JobName, JobPayloads } from '../../src/queues/jobs';
import { createProcessor } from '../../src/workers/processor';

export const PASSWORD = 'correct horse 1';
export const API = '/api/v1';

interface QueuedJob {
  name: JobName;
  payload: JobPayloads[JobName];
  delayMs: number;
}

/** The real application on real MySQL and Redis, with only third-party services replaced. */
export async function createHarness() {
  const sequelize = createSequelize();
  const redis = createRedis();
  await redis.connect();
  const env = parseEnv(process.env);
  const logger = pino({ level: 'silent' });
  const queued: QueuedJob[] = [];
  const messages: LinkMessage[] = [];
  const pushes: PushMessage[] = [];

  const infra: Infrastructure = {
    env,
    logger,
    sequelize,
    redis,
    jobs: {
      add: (name, payload, options) => {
        queued.push({ name, payload, delayMs: options?.delayMs ?? 0 });
        return Promise.resolve();
      },
    },
    storage: createStorage(env),
    push: {
      send: (batch) => {
        pushes.push(...batch);
        return Promise.resolve([]);
      },
    },
    google: {
      // Tokens in tests look like "google:<subject>:<email>".
      verify: (token) => {
        const [prefix, subject, email] = token.split(':');
        if (prefix !== 'google' || !subject || !email) throw AppError.unauthorized();
        return Promise.resolve({ subject, email, name: 'Google User' });
      },
    },
    geocoder: { find: () => Promise.resolve(null) },
  };
  const app = createApp({ ...infra, healthChecks: {} });
  const process_ = createProcessor(createContainer(infra), {
    send: (message) => {
      messages.push(message);
      return Promise.resolve();
    },
  });

  const newEmail = () => `${randomUUID()}@example.test`;
  const newPhone = () => `9${randomInt(100_000_000, 999_999_999)}`;

  /** Each client gets its own address, so rate limits apply per simulated person. */
  const as = (token?: string) => {
    const ip = `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`;
    const call = (method: 'get' | 'post' | 'put' | 'patch' | 'delete') => (path: string) => {
      const req = request(app)[method](`${API}${path}`).set('X-Forwarded-For', ip);
      return token ? req.set('Authorization', `Bearer ${token}`) : req;
    };
    return {
      get: call('get'),
      post: call('post'),
      put: call('put'),
      patch: call('patch'),
      delete: call('delete'),
    };
  };

  /** Runs queued jobs, including any they queue themselves. Delayed jobs are left alone. */
  const runJobs = async () => {
    for (;;) {
      const index = queued.findIndex((job) => job.delayMs <= 0);
      if (index < 0) return;
      const [job] = queued.splice(index, 1);
      await process_(job!.name, job!.payload);
    }
  };

  const linkToken = async (to: string) => {
    await runJobs();
    const message = messages.findLast((item) => item.to === to);
    return message?.link.split('#token=')[1] ?? '';
  };

  const register = async (options: { verified?: boolean; email?: string } = {}) => {
    const email = options.email ?? newEmail();
    const res = await as()
      .post('/auth/register')
      .send({ fullName: 'Test Person', identifier: email, password: PASSWORD });
    if (res.status !== 201) throw new Error(JSON.stringify(res.body));
    const { accessToken, refreshToken } = (
      res.body as { tokens: { accessToken: string; refreshToken: string } }
    ).tokens;
    if (options.verified !== false) {
      await as()
        .post('/auth/verification/confirm')
        .send({ token: await linkToken(email) })
        .expect(204);
    }
    return { email, accessToken, refreshToken, api: as(accessToken) };
  };

  return {
    app,
    sequelize,
    redis,
    as,
    register,
    runJobs,
    process: process_,
    queued,
    messages,
    pushes,
    linkToken,
    newEmail,
    newPhone,
    close: async () => {
      redis.disconnect();
      await sequelize.close();
    },
  };
}

export type Harness = Awaited<ReturnType<typeof createHarness>>;

/** Grants a role directly, as the command-line tool does for the first administrator. */
export async function grant(h: Harness, email: string, role: string) {
  await h.sequelize.query(
    `INSERT INTO user_roles (user_id, role_id)
     SELECT u.id, r.id FROM users u JOIN roles r ON r.name = :role WHERE u.email = :email`,
    { replacements: { email, role } },
  );
}

export const businessBody = (change: Record<string, unknown> = {}) => ({
  name: 'Api Test Shop',
  categorySlug: 'fashion',
  areaSlug: 'rajahmundry',
  phone: '9876543210',
  address: '1 Test Street',
  pincode: '533101',
  latitude: 17.0005,
  longitude: 81.804,
  ...change,
});

export const offerBody = (change: Record<string, unknown> = {}) => ({
  title: 'Half price shirts',
  description: 'Half price on every shirt in the store.',
  categorySlug: 'fashion',
  discountType: 'percentage',
  discountValue: 50,
  appliesDineIn: false,
  appliesTakeaway: false,
  appliesInStore: true,
  terms: ['One per customer'],
  imageKeys: [],
  startsAt: new Date(Date.now() - 60_000).toISOString(),
  expiresAt: new Date(Date.now() + 5 * 86_400_000).toISOString(),
  ...change,
});

/** A verified owner with an approved business. */
export async function createShop(h: Harness, change: Record<string, unknown> = {}) {
  const [owner, admin] = [await h.register(), await h.register()];
  await grant(h, admin.email, 'admin');
  const created = await owner.api
    .post('/business/businesses')
    .send(businessBody(change))
    .expect(201);
  const businessId = (created.body as { id: string }).id;
  await admin.api
    .post(`/admin/businesses/${businessId}/review`)
    .send({ status: 'approved' })
    .expect(200);
  return { owner, admin, businessId };
}

export async function createLiveOffer(
  shop: Awaited<ReturnType<typeof createShop>>,
  change: Record<string, unknown> = {},
) {
  const created = await shop.owner.api
    .post(`/business/businesses/${shop.businessId}/offers`)
    .send(offerBody(change))
    .expect(201);
  const offerId = (created.body as { id: string }).id;
  await shop.owner.api
    .post(`/business/offers/${offerId}/status`)
    .send({ status: 'active' })
    .expect(200);
  return offerId;
}

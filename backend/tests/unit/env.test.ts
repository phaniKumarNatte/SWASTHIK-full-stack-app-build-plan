import { parseEnv } from '../../src/config/env';

const production = {
  NODE_ENV: 'production',
  DB_HOST: 'db',
  DB_NAME: 'swasthik',
  DB_USER: 'app',
  DB_PASSWORD: 'secret-value',
  DB_SSL: 'true',
  REDIS_URL: 'redis://redis:6379',
  WEB_PUBLIC_URL: 'https://swasthik.example',
  JWT_SECRET: 'a'.repeat(48),
  S3_BUCKET: 'uploads',
  S3_REGION: 'ap-south-1',
  S3_PUBLIC_URL: 'https://cdn.swasthik.example',
};

describe('production configuration', () => {
  it('accepts a complete configuration', () => {
    // Encryption to MySQL is on unless switched off.
    expect(parseEnv({ ...production, DB_SSL: undefined }).DB_SSL).toBe(true);
  });

  it.each([
    ['DB_SSL', 'false'],
    ['S3_BUCKET', ''],
    ['JWT_SECRET', 'replace-with-a-long-random-value-before-use'],
    ['JWT_SECRET', 'short'],
    ['WEB_PUBLIC_URL', 'http://localhost:5173'],
  ])('refuses %s=%s', (name, value) => {
    expect(() => parseEnv({ ...production, [name]: value })).toThrow(name);
  });

  it('never repeats a value in the error', () => {
    const broken = { ...production, JWT_SECRET: 'tooshortsecret' };
    expect(() => parseEnv(broken)).toThrow(/^(?!.*tooshortsecret)/s);
  });
});

it('names missing variables', () => {
  expect(() => parseEnv({})).toThrow(/DB_HOST/);
});

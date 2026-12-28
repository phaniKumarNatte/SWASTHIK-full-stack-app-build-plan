import path from 'node:path';
import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({
  path: path.resolve(process.cwd(), process.env.NODE_ENV === 'test' ? '.env.test' : '.env'),
  quiet: true,
});

const csv = z
  .string()
  .default('')
  .transform((value) =>
    value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean),
  );

/** An integration setting: blank means "not configured". */
const optional = z
  .string()
  .optional()
  .transform((value) => value?.trim() || undefined);

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(4000),
    LOG_LEVEL: z
      .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
      .default('info'),
    CORS_ORIGINS: csv,
    DB_HOST: z.string().min(1),
    DB_PORT: z.coerce.number().int().positive().default(3306),
    DB_NAME: z.string().min(1),
    DB_USER: z.string().min(1),
    DB_PASSWORD: z.string(),
    DB_POOL_MAX: z.coerce.number().int().positive().default(10),
    DB_SSL: z.stringbool().default(true),
    DB_SSL_CA_FILE: z.string().optional(),
    REDIS_URL: z.url(),
    /** Number of reverse proxies in front of the API; decides which client IP is trusted. */
    TRUST_PROXY: z.coerce.number().int().min(0).default(0),
    API_PUBLIC_URL: z.url().default('http://localhost:4000'),
    WEB_PUBLIC_URL: z.url().default('http://localhost:5173'),
    JWT_SECRET: z.string().min(32),
    GOOGLE_CLIENT_IDS: csv,
    GOOGLE_MAPS_API_KEY: optional,
    FIREBASE_SERVICE_ACCOUNT_FILE: optional,
    S3_BUCKET: optional,
    S3_REGION: optional,
    S3_PUBLIC_URL: optional,
    LOCAL_UPLOAD_DIR: z.string().default('storage'),
    SMTP_URL: optional,
    MAIL_FROM: z.string().default('Swasthik <no-reply@localhost>'),
    MSG91_AUTH_KEY: optional,
    MSG91_TEMPLATE_ID: optional,
  })
  .refine((value) => value.NODE_ENV !== 'production' || value.DB_SSL, {
    path: ['DB_SSL'],
    message: 'must be true in production',
  })
  .refine((value) => value.NODE_ENV !== 'production' || !!value.S3_BUCKET, {
    path: ['S3_BUCKET'],
    message: 'is required in production; local disk storage is for development only',
  })
  .refine((value) => value.NODE_ENV !== 'production' || !value.JWT_SECRET.startsWith('replace-'), {
    path: ['JWT_SECRET'],
    message: 'still has the placeholder from .env.example',
  })
  .refine(
    (value) => value.NODE_ENV !== 'production' || value.WEB_PUBLIC_URL.startsWith('https://'),
    { path: ['WEB_PUBLIC_URL'], message: 'must be the public https address in production' },
  )
  .refine((value) => !value.S3_BUCKET || (!!value.S3_REGION && !!value.S3_PUBLIC_URL), {
    path: ['S3_REGION'],
    message: 'S3_REGION and S3_PUBLIC_URL are required with S3_BUCKET',
  });

export type Env = z.infer<typeof envSchema>;

export function parseEnv(source: NodeJS.ProcessEnv): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    // Names and reasons only: never echo values, they may be secrets.
    const details = result.error.issues
      .map((issue) => `  ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${details}`);
  }
  return result.data;
}

export const env = parseEnv(process.env);

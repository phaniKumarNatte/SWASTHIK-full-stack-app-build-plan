import { z } from 'zod';
import { ApiRouter } from '../../common/http/api-router';
import { idParams } from '../../common/http/schemas';
import type { RateLimiter } from '../../common/middleware/rate-limit';
import type { AuthController } from './auth.controller';
import * as v from './auth.validation';

const QUARTER_HOUR = 15 * 60_000;
const HOUR = 60 * 60_000;

export function authRoutes(c: AuthController, limiter: RateLimiter): ApiRouter {
  const api = new ApiRouter('Auth');
  const byIp = limiter({ name: 'auth-ip', windowMs: QUARTER_HOUR, max: 100 });
  const byAccount = limiter({
    name: 'login-account',
    windowMs: QUARTER_HOUR,
    max: 10,
    byIdentifier: true,
  });
  // Each of these can cost an SMS, so they are limited per destination as well.
  const linkByAccount = limiter({
    name: 'reset-account',
    windowMs: HOUR,
    max: 5,
    byIdentifier: true,
  });
  const verifyByUser = limiter({ name: 'verify-user', windowMs: HOUR, max: 5 });

  api.post('/auth/register', {
    summary: 'Create an account',
    access: 'public',
    body: v.registerBody,
    response: v.authResponse,
    status: 201,
    before: [byIp],
    handler: c.register,
  });
  api.post('/auth/login', {
    summary: 'Log in with a mobile number or Gmail ID and password',
    access: 'public',
    body: v.loginBody,
    response: v.authResponse,
    before: [byIp, byAccount],
    handler: c.login,
  });
  api.post('/auth/google', {
    summary: 'Log in or sign up with a Google ID token',
    access: 'public',
    body: v.googleBody,
    response: v.authResponse,
    before: [byIp],
    handler: c.google,
  });
  api.post('/auth/refresh', {
    summary: 'Exchange a refresh token for new tokens',
    access: 'public',
    body: v.refreshBody,
    response: v.authResponse,
    handler: c.refresh,
  });
  api.post('/auth/logout', { summary: 'End this session', access: 'user', handler: c.logout });
  api.get('/auth/sessions', {
    summary: 'List active sessions',
    access: 'user',
    response: z.array(v.sessionDto),
    handler: c.sessions,
  });
  api.delete('/auth/sessions/:id', {
    summary: 'End another session',
    access: 'user',
    params: idParams,
    handler: c.revokeSession,
  });
  api.post('/auth/forgot-password', {
    summary: 'Send a password reset link; succeeds even if no account matches',
    access: 'public',
    body: v.forgotPasswordBody,
    before: [byIp, linkByAccount],
    handler: c.forgotPassword,
  });
  api.post('/auth/reset-password', {
    summary: 'Set a new password using a reset link',
    access: 'public',
    body: v.resetPasswordBody,
    before: [byIp],
    handler: c.resetPassword,
  });
  api.post('/auth/verification', {
    summary: 'Send a verification link to your email or phone',
    access: 'user',
    body: v.verifyRequestBody,
    before: [verifyByUser],
    handler: c.requestVerification,
  });
  api.post('/auth/verification/confirm', {
    summary: 'Confirm a verification link',
    access: 'public',
    body: v.verifyConfirmBody,
    before: [byIp],
    handler: c.confirmVerification,
  });
  return api;
}

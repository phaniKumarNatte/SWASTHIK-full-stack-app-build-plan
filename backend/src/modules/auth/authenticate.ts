import type { RequestHandler } from 'express';
import { AppError } from '../../common/errors/app-error';
import { ACCESS_COOKIE, isWebClient } from './auth.cookies';
import type { AuthService } from './auth.service';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Identifies the caller. A bad credential is remembered rather than thrown, so public routes
 * (such as refreshing an expired session) keep working; protected routes then report it.
 */
export function authenticate(auth: AuthService): RequestHandler {
  return async (req, _res, next) => {
    const cookies = req.cookies as Record<string, string | undefined>;
    const bearer = req.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
    const token = bearer ?? cookies[ACCESS_COOKIE];
    if (token) {
      try {
        if (!bearer && !SAFE_METHODS.has(req.method) && !isWebClient(req)) {
          throw new AppError(403, 'CSRF', 'Request blocked');
        }
        req.auth = await auth.authenticate(token);
      } catch (err) {
        if (!(err instanceof AppError)) throw err;
        req.authError = err;
      }
    }
    next();
  };
}

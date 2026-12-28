import type { CookieOptions, Request, Response } from 'express';
import type { ClientType, IssuedTokens } from './auth.types';

export const ACCESS_COOKIE = 'swasthik_access';
export const REFRESH_COOKIE = 'swasthik_refresh';
const REFRESH_PATH = '/api/v1/auth';

/** Browsers identify themselves with this header. Setting it cross-site needs CORS approval. */
export const isWebClient = (req: Request) => req.get('x-client') === 'web';

export const clientType = (req: Request): ClientType => (isWebClient(req) ? 'web' : 'mobile');

export class AuthCookies {
  private readonly base: CookieOptions;

  constructor(secure: boolean) {
    this.base = { httpOnly: true, secure, sameSite: 'strict' };
  }

  /** Browsers get HttpOnly cookies and no tokens in the body; mobile gets the tokens. */
  respond(req: Request, res: Response, issued: IssuedTokens) {
    res.setHeader('Cache-Control', 'no-store');
    if (!isWebClient(req)) {
      return { tokens: { accessToken: issued.accessToken, refreshToken: issued.refreshToken } };
    }
    const lifetime = issued.remember ? { expires: issued.sessionExpiresAt } : {};
    res.cookie(ACCESS_COOKIE, issued.accessToken, { ...this.base, ...lifetime, path: '/api' });
    res.cookie(REFRESH_COOKIE, issued.refreshToken, {
      ...this.base,
      ...lifetime,
      path: REFRESH_PATH,
    });
    return { tokens: null };
  }

  clear(res: Response) {
    res.clearCookie(ACCESS_COOKIE, { ...this.base, path: '/api' });
    res.clearCookie(REFRESH_COOKIE, { ...this.base, path: REFRESH_PATH });
  }
}

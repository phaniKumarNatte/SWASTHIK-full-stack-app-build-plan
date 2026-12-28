import axios, { type AxiosResponse } from 'axios';
import type { paths } from './schema';
import { toApiError } from './errors';
import type { BodyOf, Method, PathFor, QueryOf, ResponseOf } from './types';

export const http = axios.create({
  baseURL: '/api/v1',
  timeout: 15_000,
  withCredentials: true,
  headers: { 'X-Client': 'web' },
});

const LAST_REFRESH = 'swasthik:last-refresh';
let refreshing: Promise<boolean> | undefined;

function lastRefresh(): number {
  try {
    return Number(localStorage.getItem(LAST_REFRESH) ?? 0);
  } catch {
    return 0;
  }
}

async function refreshOnce(failedAt: number): Promise<boolean> {
  // Another tab renewed the shared cookies while this one waited for the lock.
  if (lastRefresh() > failedAt) return true;
  try {
    await http.post('/auth/refresh');
  } catch {
    return false;
  }
  try {
    localStorage.setItem(LAST_REFRESH, String(Date.now()));
  } catch {
    // Storage is blocked; tabs simply lose the shortcut above.
  }
  return true;
}

/**
 * Renews the session once, however many requests fail together. Refresh tokens are single-use and
 * reuse ends the session, so tabs also take turns through a browser-wide lock.
 */
function refreshSession(failedAt: number): Promise<boolean> {
  refreshing ??= (
    'locks' in navigator
      ? navigator.locks.request('swasthik-refresh', () => refreshOnce(failedAt))
      : refreshOnce(failedAt)
  ).finally(() => {
    refreshing = undefined;
  });
  return refreshing;
}

/** Here a 401 means "wrong credentials", not "expired session". */
const SIGN_IN = new Set(['/auth/login', '/auth/google']);

let onSessionEnd: () => void = () => {};

export function setSessionEndHandler(handler: () => void) {
  onSessionEnd = handler;
}

interface Options<P extends keyof paths, M extends Method> {
  params?: Record<string, string | number>;
  query?: QueryOf<P, M>;
  body?: BodyOf<P, M>;
}

/** Calls an endpoint of the generated contract. Failures are always an ApiError. */
async function call<M extends Method, P extends PathFor<M>>(
  method: M,
  path: P,
  options: Options<P, M> = {},
): Promise<ResponseOf<P, M>> {
  const url = String(path).replace(/\{(\w+)\}/g, (_match, name: string) =>
    encodeURIComponent(String(options.params?.[name] ?? '')),
  );
  const send = (): Promise<AxiosResponse<ResponseOf<P, M>>> =>
    http.request({ method, url, params: options.query, data: options.body });

  const startedAt = Date.now();
  try {
    return (await send()).data;
  } catch (error) {
    const failure = toApiError(error);
    if (failure.status !== 401 || SIGN_IN.has(url)) throw failure;
    if (!(await refreshSession(startedAt))) {
      onSessionEnd();
      throw failure;
    }
  }
  try {
    return (await send()).data;
  } catch (error) {
    throw toApiError(error);
  }
}

const bind =
  <M extends Method>(method: M) =>
  <P extends PathFor<M>>(path: P, options?: Options<P, M>) =>
    call(method, path, options);

export const api = {
  get: bind('get'),
  post: bind('post'),
  put: bind('put'),
  patch: bind('patch'),
  delete: bind('delete'),
};

import axios, { AxiosError, type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios';
import { config } from '../config';
import { type Tokens, tokenStore } from './tokens';
import type { AuthResponse } from './types';

const baseURL = `${config.apiUrl}/api/v1`;
const TIMEOUT_MS = 15_000;

export class ApiError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly status: number | null,
    /** Validation messages keyed by field name. */
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
    this.name = 'ApiError';
  }

  get isOffline() {
    return this.status === null;
  }
}

interface ErrorBody {
  error?: { code: string; message: string; details?: { path: string; message: string }[] };
}

export function toApiError(err: unknown): ApiError {
  if (err instanceof ApiError) return err;
  if (err instanceof AxiosError) {
    const body = (err.response?.data as ErrorBody | undefined)?.error;
    if (body) {
      const fields = Object.fromEntries((body.details ?? []).map((d) => [d.path, d.message]));
      return new ApiError(body.message, body.code, err.response?.status ?? null, fields);
    }
    return err.response
      ? new ApiError('', 'UNKNOWN', err.response.status)
      : new ApiError('', 'OFFLINE', null);
  }
  return new ApiError('', 'UNKNOWN', 0);
}

const http = axios.create({ baseURL, timeout: TIMEOUT_MS });

let onSessionEnd: () => void = () => {};
/** Called when the server has ended the session, so the app can return to Login. */
export const setSessionEndHandler = (handler: () => void) => {
  onSessionEnd = handler;
};

let remembered = true;
export const setRemembered = (value: boolean) => {
  remembered = value;
};

let refreshing: Promise<Tokens | null> | null = null;

/** Refresh tokens are single-use, so simultaneous failures must share one refresh. */
function refreshTokens(): Promise<Tokens | null> {
  refreshing ??= (async () => {
    const tokens = tokenStore.current;
    if (!tokens) return null;
    try {
      const { data } = await axios.post<AuthResponse>(
        `${baseURL}/auth/refresh`,
        { refreshToken: tokens.refreshToken },
        { timeout: TIMEOUT_MS },
      );
      // The user logged out while this was in flight.
      if (tokenStore.current !== tokens || !data.tokens) return null;
      await tokenStore.save(data.tokens, remembered);
      return data.tokens;
    } catch (err) {
      // Only a definite rejection ends the session; losing signal must not log anyone out.
      if (toApiError(err).status !== 401) throw err;
      await tokenStore.clear();
      onSessionEnd();
      return null;
    }
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

http.interceptors.request.use((request) => {
  const token = tokenStore.current?.accessToken;
  if (token) request.headers.set('Authorization', `Bearer ${token}`);
  return request;
});

http.interceptors.response.use(undefined, async (err: unknown) => {
  const request = (err as AxiosError).config as
    (InternalAxiosRequestConfig & { retried?: boolean }) | undefined;
  const sentToken = request?.headers.get('Authorization');
  if ((err as AxiosError).response?.status === 401 && request && sentToken && !request.retried) {
    const latest = tokenStore.current;
    const tokens =
      latest && sentToken !== `Bearer ${latest.accessToken}` ? latest : await refreshTokens();
    if (tokens) {
      request.retried = true;
      return http(request);
    }
  }
  throw err;
});

async function send<T>(options: AxiosRequestConfig): Promise<T> {
  try {
    return (await http.request<T>(options)).data;
  } catch (err) {
    throw toApiError(err);
  }
}

export const api = {
  get: <T>(url: string, params?: object, signal?: AbortSignal) =>
    send<T>({ method: 'get', url, params, ...(signal && { signal }) }),
  post: <T = void>(url: string, data?: object) => send<T>({ method: 'post', url, data }),
  put: <T = void>(url: string, data?: object) => send<T>({ method: 'put', url, data }),
  patch: <T = void>(url: string, data?: object) => send<T>({ method: 'patch', url, data }),
  delete: <T = void>(url: string) => send<T>({ method: 'delete', url }),
};

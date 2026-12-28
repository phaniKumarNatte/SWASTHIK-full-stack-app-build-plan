import axios, { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';

// The client creates its axios instance on import, so the network is replaced first.
type Reply = { status: number; data?: unknown };
let respond: (request: InternalAxiosRequestConfig) => Promise<Reply> | Reply;
axios.defaults.adapter = async (request) => {
  const reply = await respond(request);
  const response = { ...reply, statusText: '', headers: {}, config: request } as AxiosResponse;
  if (reply.status < 400) return response;
  throw new AxiosError('failed', undefined, request, null, response);
};

const { api, setSessionEndHandler, toApiError } =
  require('../api/client') as typeof import('../api/client');
const { tokenStore } = require('../api/tokens') as typeof import('../api/tokens');

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(() => Promise.resolve(null)),
  setItemAsync: jest.fn(() => Promise.resolve()),
  deleteItemAsync: jest.fn(() => Promise.resolve()),
}));

const onSessionEnd = jest.fn();
beforeEach(async () => {
  onSessionEnd.mockReset();
  setSessionEndHandler(onSessionEnd);
  await tokenStore.save({ accessToken: 'old', refreshToken: 'r1' });
});

const isRefresh = (request: InternalAxiosRequestConfig) => request.url?.endsWith('/auth/refresh');
const bearer = (request: InternalAxiosRequestConfig) => request.headers.get('Authorization');

test('simultaneous 401s share one refresh and are retried', async () => {
  let refreshes = 0;
  respond = async (request) => {
    if (isRefresh(request)) {
      refreshes += 1;
      await new Promise((resolve) => setTimeout(resolve, 20));
      return { status: 200, data: { tokens: { accessToken: 'new', refreshToken: 'r2' } } };
    }
    return bearer(request) === 'Bearer new' ? { status: 200, data: 'ok' } : { status: 401 };
  };
  const results = await Promise.all([api.get('/a'), api.get('/b'), api.get('/c')]);
  expect(results).toEqual(['ok', 'ok', 'ok']);
  expect(refreshes).toBe(1);
  expect(tokenStore.current?.refreshToken).toBe('r2');
});

test('a rejected refresh ends the session', async () => {
  respond = () => ({ status: 401 });
  await expect(api.get('/a')).rejects.toMatchObject({ status: 401 });
  expect(onSessionEnd).toHaveBeenCalledTimes(1);
  expect(tokenStore.current).toBeNull();
});

test('losing signal during a refresh does not log anyone out', async () => {
  respond = (request) => {
    if (isRefresh(request)) throw new AxiosError('Network Error', 'ERR_NETWORK', request);
    return { status: 401 };
  };
  const error = toApiError(await api.get('/a').catch((err: unknown) => err));
  expect(error.isOffline).toBe(true);
  expect(onSessionEnd).not.toHaveBeenCalled();
  expect(tokenStore.current).not.toBeNull();
});

test('validation problems are available per field', async () => {
  respond = () => ({
    status: 422,
    data: {
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Check the fields',
        details: [{ path: 'phone', message: 'Already used' }],
      },
    },
  });
  await expect(api.patch('/me/contact', {})).rejects.toMatchObject({
    code: 'VALIDATION_ERROR',
    fields: { phone: 'Already used' },
  });
});

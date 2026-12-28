import { beforeEach, describe, expect, it, vi } from 'vitest';
import { failure, fakeServer } from '../test-helpers';
import { api, setSessionEndHandler } from './client';

const expired = failure(401, 'UNAUTHORIZED', 'Log in');
const sessionEnd = vi.fn();

beforeEach(() => {
  localStorage.clear();
  sessionEnd.mockReset();
  setSessionEndHandler(sessionEnd);
});

describe('session refresh', () => {
  it('refreshes once for several failed requests, then retries each', async () => {
    let fresh = false;
    const calls = fakeServer(async ({ url }) => {
      if (url === '/auth/refresh') {
        await new Promise((resolve) => setTimeout(resolve, 20));
        fresh = true;
        return { status: 200, data: { tokens: null } };
      }
      return fresh ? { status: 200, data: [url] } : expired;
    });
    const results = await Promise.all([api.get('/areas'), api.get('/categories'), api.get('/me')]);
    expect(results).toEqual([['/areas'], ['/categories'], ['/me']]);
    expect(calls.filter(({ url }) => url === '/auth/refresh')).toHaveLength(1);
    expect(calls).toHaveLength(7);
    expect(sessionEnd).not.toHaveBeenCalled();
  });

  it('retries only once', async () => {
    const calls = fakeServer(({ url }) =>
      url === '/auth/refresh' ? { status: 200, data: {} } : expired,
    );
    await expect(api.get('/me')).rejects.toMatchObject({ status: 401 });
    expect(calls.map(({ url }) => url)).toEqual(['/me', '/auth/refresh', '/me']);
  });

  it('ends the session when the refresh is refused', async () => {
    fakeServer(() => expired);
    await expect(api.get('/me')).rejects.toMatchObject({ status: 401 });
    expect(sessionEnd).toHaveBeenCalledOnce();
  });

  it('does not refresh after a wrong password', async () => {
    const calls = fakeServer(() => failure(401, 'INVALID_CREDENTIALS', 'Incorrect login details'));
    const body = { identifier: 'a@gmail.com', password: 'wrong', remember: false };
    await expect(api.post('/auth/login', { body })).rejects.toMatchObject({
      message: 'Incorrect login details',
    });
    expect(calls).toHaveLength(1);
  });
});

it('escapes path parameters', async () => {
  const calls = fakeServer(() => ({ status: 204 }));
  await api.delete('/admin/categories/{slug}', { params: { slug: 'a/b' } });
  expect(calls[0]?.url).toBe('/admin/categories/a%2Fb');
});

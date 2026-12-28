import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
import { vi } from 'vitest';
import { http } from './api/client';
import type { User } from './auth/access';
import { AuthContext } from './auth/auth-context';
import { ToastProvider } from './components/ToastProvider';

export type Reply = { status: number; data?: unknown };
type Handler = (request: { method: string; url: string; body: unknown }) => Reply | Promise<Reply>;

/** Answers requests below axios, so the real client code runs. Returns the calls made. */
export function fakeServer(handler: Handler) {
  const calls: { method: string; url: string; body: unknown }[] = [];
  http.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
    const request = {
      method: config.method ?? 'get',
      url: config.url ?? '',
      body: typeof config.data === 'string' ? (JSON.parse(config.data) as unknown) : undefined,
    };
    calls.push(request);
    const { status, data } = await handler(request);
    const response: AxiosResponse = { status, data, statusText: '', headers: {}, config };
    if (status >= 400) {
      throw new AxiosError('failed', 'ERR_BAD_REQUEST', config, undefined, response);
    }
    return response;
  };
  return calls;
}

export const failure = (
  status: number,
  code: string,
  message: string,
  details?: { path: string; message: string }[],
): Reply => ({
  status,
  data: { error: { code, message, requestId: 'test', ...(details && { details }) } },
});

export const makeUser = (permissions: string[], roles = ['customer']): User => ({
  id: 'u1',
  fullName: 'Test User',
  email: 'test@example.com',
  phone: null,
  emailVerified: true,
  phoneVerified: false,
  hasPassword: true,
  avatarUrl: null,
  referralCode: 'ABCD1234',
  roles,
  permissions,
});

export function Wrapper({
  user,
  path,
  children,
}: {
  user: User | null;
  path: string;
  children: ReactNode;
}) {
  return (
    <ToastProvider>
      <AuthContext
        value={{ user, failed: false, reload: vi.fn(), logout: vi.fn(), clear: vi.fn() }}
      >
        <MemoryRouter initialEntries={[path]}>{children}</MemoryRouter>
      </AuthContext>
    </ToastProvider>
  );
}

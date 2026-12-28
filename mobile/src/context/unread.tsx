import {
  createContext,
  type ReactNode,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { AppState } from 'react-native';
import { api } from '../api/client';
import { useAuth } from './auth';

interface UnreadValue {
  count: number;
  refresh(): void;
}

const UnreadContext = createContext<UnreadValue>({ count: 0, refresh: () => {} });
const POLL_MS = 60_000;

/** Keeps the bell's count current, also when push notifications are not set up. */
export function UnreadProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [state, setState] = useState<{ userId: string | null; count: number }>({
    userId: null,
    count: 0,
  });

  const refresh = useCallback(() => {
    if (!userId) return;
    api
      .get<{ count: number }>('/notifications/unread-count')
      .then(({ count }) => setState({ userId, count }))
      // The bell simply keeps its last value; the notification list shows errors.
      .catch(() => undefined);
  }, [userId]);

  useEffect(() => {
    refresh();
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') refresh();
    }, POLL_MS);
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') refresh();
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [refresh]);

  const count = state.userId === userId ? state.count : 0;
  const value = useMemo(() => ({ count, refresh }), [count, refresh]);
  return <UnreadContext value={value}>{children}</UnreadContext>;
}

export const useUnread = () => use(UnreadContext);

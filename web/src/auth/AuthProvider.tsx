import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { api, setSessionEndHandler } from '../api/client';
import { toApiError } from '../api/errors';
import type { User } from './access';
import { AuthContext } from './auth-context';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>();
  const [failed, setFailed] = useState(false);

  const reload = useCallback(async () => {
    setFailed(false);
    try {
      const me = await api.get('/me');
      setUser(me);
      return me;
    } catch (error) {
      if (toApiError(error).status === 401) setUser(null);
      else setFailed(true);
      return null;
    }
  }, []);

  const clear = useCallback(() => setUser(null), []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch (error) {
      if (toApiError(error).status !== 401) throw error;
    }
    setUser(null);
  }, []);

  useEffect(() => {
    setSessionEndHandler(clear);
    // Loading the session is synchronizing with an external system.
    // oxlint-disable-next-line react/set-state-in-effect
    void reload();
  }, [clear, reload]);

  const state = useMemo(
    () => ({ user, failed, reload, logout, clear }),
    [user, failed, reload, logout, clear],
  );
  return <AuthContext value={state}>{children}</AuthContext>;
}

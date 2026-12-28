import {
  createContext,
  type ReactNode,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { api, setRemembered, setSessionEndHandler } from '../api/client';
import { tokenStore } from '../api/tokens';
import type { AuthResponse, Me, Preferences } from '../api/types';
import { useI18n } from '../i18n';
import { rememberedUser } from './rememberedUser';

interface RegisterInput {
  fullName: string;
  identifier: string;
  password: string;
  referralCode?: string;
}

interface AuthValue {
  /** Null for guests. */
  user: Me | null;
  login(input: { identifier: string; password: string; remember: boolean }): Promise<void>;
  register(input: RegisterInput): Promise<void>;
  loginWithGoogle(idToken: string): Promise<void>;
  logout(): Promise<void>;
  deleteAccount(proof: { password?: string; googleIdToken?: string }): Promise<void>;
  refreshUser(): Promise<Me | null>;
  setUser(user: Me): void;
}

const AuthContext = createContext<AuthValue | null>(null);

interface ProviderProps {
  initialUser: Me | null;
  onSignedOut: () => void;
  children: ReactNode;
}

export function AuthProvider({ initialUser, onSignedOut, children }: ProviderProps) {
  const [user, setUser] = useState(initialUser);
  const { language, setLanguage } = useI18n();
  const signedOut = useRef(onSignedOut);
  useEffect(() => {
    signedOut.current = onSignedOut;
  });

  useEffect(() => {
    void rememberedUser.save(user);
  }, [user]);

  const leave = useCallback(async () => {
    await tokenStore.clear();
    setUser(null);
    signedOut.current();
  }, []);

  useEffect(() => {
    setSessionEndHandler(() => void leave());
    return () => setSessionEndHandler(() => {});
  }, [leave]);

  const value = useMemo<AuthValue>(() => {
    const start = async (request: Promise<AuthResponse>, remember: boolean, isNew = false) => {
      const { tokens } = await request;
      if (!tokens) throw new Error('The server did not return tokens');
      setRemembered(remember);
      await tokenStore.save(tokens, remember);
      setUser(await api.get<Me>('/me'));
      // A new account adopts the language chosen on this phone; an existing one brings its own.
      if (isNew) await api.patch('/me/preferences', { language }).catch(() => undefined);
      else {
        const preferences = await api.get<Preferences>('/me/preferences').catch(() => null);
        if (preferences) setLanguage(preferences.language);
      }
    };
    return {
      user,
      setUser,
      login: (input) => start(api.post<AuthResponse>('/auth/login', input), input.remember),
      register: (input) => start(api.post<AuthResponse>('/auth/register', input), true, true),
      loginWithGoogle: (idToken) =>
        start(api.post<AuthResponse>('/auth/google', { idToken }), true),
      logout: async () => {
        // Leave this phone even when offline; the server session then expires by itself.
        await api.post('/auth/logout').catch(() => undefined);
        await leave();
      },
      deleteAccount: async (proof) => {
        await api.post('/me/delete', proof);
        await leave();
      },
      refreshUser: async () => {
        if (!tokenStore.current) return null;
        const me = await api.get<Me>('/me');
        setUser(me);
        return me;
      },
    };
  }, [user, language, setLanguage, leave]);

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthValue {
  const value = use(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}

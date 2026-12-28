import { createContext, useContext } from 'react';
import type { User } from './access';

export interface AuthState {
  /** Undefined while the session is being checked. */
  user: User | null | undefined;
  /** Set when the check failed for a reason other than being signed out. */
  failed: boolean;
  /** Re-reads the profile, e.g. after logging in or gaining a role. */
  reload: () => Promise<User | null>;
  logout: () => Promise<void>;
  /** Forgets the user locally after the server has already ended the session. */
  clear: () => void;
}

export const AuthContext = createContext<AuthState | null>(null);

export function useAuth(): AuthState {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth needs an AuthProvider');
  return auth;
}

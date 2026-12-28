import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

const KEY = 'swasthik.tokens';

// The browser target is a development preview; released apps use the Keychain / Keystore.
const store =
  Platform.OS === 'web'
    ? {
        get: () => Promise.resolve(window.localStorage.getItem(KEY)),
        set: (value: string) => Promise.resolve(window.localStorage.setItem(KEY, value)),
        clear: () => Promise.resolve(window.localStorage.removeItem(KEY)),
      }
    : {
        get: () => SecureStore.getItemAsync(KEY),
        set: (value: string) => SecureStore.setItemAsync(KEY, value),
        clear: () => SecureStore.deleteItemAsync(KEY),
      };

let current: Tokens | null = null;

export const tokenStore = {
  get current() {
    return current;
  },
  async load() {
    try {
      const saved = await store.get();
      current = saved ? (JSON.parse(saved) as Tokens) : null;
    } catch {
      // Unreadable, for example after restoring a backup to a new phone. Log in again.
      current = null;
    }
    return current;
  },
  /** `remember: false` keeps the login only until the app is closed. */
  async save(tokens: Tokens, remember = true) {
    current = tokens;
    if (remember) await store.set(JSON.stringify(tokens));
    else await store.clear();
  },
  async clear() {
    current = null;
    await store.clear();
  },
};

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Me } from '../api/types';

const KEY = 'swasthik.user';

/** The last known profile, so opening the app without signal does not look like a logout. */
export const rememberedUser = {
  load: async (): Promise<Me | null> => {
    const saved = await AsyncStorage.getItem(KEY).catch(() => null);
    return saved ? (JSON.parse(saved) as Me) : null;
  },
  save: (user: Me | null) =>
    (user ? AsyncStorage.setItem(KEY, JSON.stringify(user)) : AsyncStorage.removeItem(KEY)).catch(
      () => undefined,
    ),
};

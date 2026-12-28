import AsyncStorage from '@react-native-async-storage/async-storage';
import { api, toApiError } from '../api/client';
import { tokenStore } from '../api/tokens';
import type { Me } from '../api/types';
import { loadPlace, type Place } from '../context/location';
import { rememberedUser } from '../context/rememberedUser';
import { type Language, loadLanguage } from '../i18n';

const ONBOARDED_KEY = 'swasthik.onboarded';

export const markOnboarded = () => AsyncStorage.setItem(ONBOARDED_KEY, '1').catch(() => undefined);

export interface Startup {
  language: Language;
  place: Place | null;
  user: Me | null;
  firstScreen: 'Onboarding' | 'Login' | 'Tabs';
}

async function loadUser(): Promise<Me | null> {
  if (!(await tokenStore.load())) return null;
  try {
    return await api.get<Me>('/me');
  } catch (err) {
    if (toApiError(err).status === 401) return null;
    return rememberedUser.load();
  }
}

export async function prepare(): Promise<Startup> {
  const [language, place, user, onboarded] = await Promise.all([
    loadLanguage(),
    loadPlace(),
    loadUser(),
    AsyncStorage.getItem(ONBOARDED_KEY).catch(() => '1'),
  ]);
  const firstScreen = user ? 'Tabs' : onboarded ? 'Login' : 'Onboarding';
  return { language, place, user, firstScreen };
}

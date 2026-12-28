import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import { createContext, type ReactNode, use, useCallback, useMemo, useState } from 'react';
import type { ApiError } from '../api/client';
import type { Category } from '../api/types';
import { en, type Strings } from './en';
import { hi } from './hi';
import { te } from './te';

export type Language = 'en' | 'te' | 'hi';
export type TextKey = keyof Strings;

const DICTIONARIES: Record<Language, Strings> = { en, te, hi };
export const LANGUAGES: { code: Language; name: string }[] = [
  { code: 'en', name: 'English' },
  { code: 'te', name: 'తెలుగు' },
  { code: 'hi', name: 'हिन्दी' },
];
const LOCALES: Record<Language, string> = { en: 'en-IN', te: 'te-IN', hi: 'hi-IN' };
const STORAGE_KEY = 'swasthik.language';

export const isLanguage = (value: unknown): value is Language =>
  typeof value === 'string' && value in DICTIONARIES;

/** The saved choice, otherwise the phone's language when supported. */
export async function loadLanguage(): Promise<Language> {
  const saved = await AsyncStorage.getItem(STORAGE_KEY).catch(() => null);
  if (isLanguage(saved)) return saved;
  const device = getLocales()[0]?.languageCode;
  return isLanguage(device) ? device : 'en';
}

export function translate(
  language: Language,
  key: TextKey,
  values: Record<string, string | number> = {},
) {
  return DICTIONARIES[language][key].replace(/\{(\w+)\}/g, (match, name: string) =>
    name in values ? String(values[name]) : match,
  );
}

function createI18n(language: Language, setLanguage: (language: Language) => void) {
  const locale = LOCALES[language];
  const format = (options: Intl.DateTimeFormatOptions) => {
    const formatter = new Intl.DateTimeFormat(locale, { timeZone: 'Asia/Kolkata', ...options });
    return (iso: string) => formatter.format(new Date(iso));
  };
  const t = (key: TextKey, values?: Record<string, string | number>) =>
    translate(language, key, values);
  return {
    language,
    setLanguage,
    t,
    formatDate: format({ day: 'numeric', month: 'short', year: 'numeric' }),
    formatDateTime: format({ day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }),
    formatTime: format({ hour: 'numeric', minute: '2-digit' }),
    /** 2023-01-01 was a Sunday, matching the API's day 0. */
    dayName: (day: number) =>
      new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' }).format(
        new Date(Date.UTC(2023, 0, 1 + day)),
      ),
    categoryName: (category: Pick<Category, 'name' | 'nameTe' | 'nameHi'>) =>
      (language === 'te' ? category.nameTe : language === 'hi' ? category.nameHi : null) ??
      category.name,
    errorText: (error: ApiError) =>
      error.isOffline ? t('offline') : error.message || t('unknownError'),
  };
}

export type I18n = ReturnType<typeof createI18n>;

const I18nContext = createContext<I18n | null>(null);

export function I18nProvider({ initial, children }: { initial: Language; children: ReactNode }) {
  const [language, setState] = useState(initial);
  const setLanguage = useCallback((next: Language) => {
    setState(next);
    void AsyncStorage.setItem(STORAGE_KEY, next);
  }, []);
  const value = useMemo(() => createI18n(language, setLanguage), [language, setLanguage]);
  return <I18nContext value={value}>{children}</I18nContext>;
}

export function useI18n(): I18n {
  const value = use(I18nContext);
  if (!value) throw new Error('useI18n must be used inside I18nProvider');
  return value;
}

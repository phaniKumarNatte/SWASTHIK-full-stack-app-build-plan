import Constants from 'expo-constants';
import { Platform } from 'react-native';

/** In development the API runs on the same computer that serves the app bundle. */
function developmentApiUrl() {
  const host =
    Platform.OS === 'web' ? window.location.hostname : Constants.expoConfig?.hostUri?.split(':')[0];
  return `http://${host ?? 'localhost'}:4000`;
}

const extra = (Constants.expoConfig?.extra ?? {}) as { androidPush?: boolean; iosPush?: boolean };

export const config = {
  apiUrl: process.env.EXPO_PUBLIC_API_URL || developmentApiUrl(),
  webUrl: process.env.EXPO_PUBLIC_WEB_URL || 'http://localhost:5173',
  supportEmail: process.env.EXPO_PUBLIC_SUPPORT_EMAIL || null,
  googleWebClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || null,
  googleIosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || null,
  pushConfigured: Platform.OS === 'android' ? !!extra.androidPush : !!extra.iosPush,
  version: Constants.expoConfig?.version ?? '1.0.0',
};

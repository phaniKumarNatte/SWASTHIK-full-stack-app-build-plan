import { useEffect } from 'react';
import { PermissionsAndroid, Platform } from 'react-native';
import { api } from '../api/client';
import { config } from '../config';
import { openTarget } from '../navigation/targets';
import { useAuth } from './auth';
import { useToast } from './toast';
import { useUnread } from './unread';

type Data = Record<string, unknown> | undefined;

const openFrom = (data: Data) => {
  if (typeof data?.screen === 'string' && typeof data.id === 'string')
    openTarget({ screen: data.screen, id: data.id });
};

/**
 * Registers this phone for push notifications while someone is logged in. It does nothing in
 * builds without Firebase configuration; the in-app notification list works either way.
 */
export function usePush() {
  const { user } = useAuth();
  const { refresh } = useUnread();
  const toast = useToast();
  const userId = user?.id;

  useEffect(() => {
    if (!userId || Platform.OS === 'web' || !config.pushConfigured) return;
    const platform = Platform.OS;
    const cleanups: (() => void)[] = [];
    let isActive = true;

    const start = async () => {
      // Loaded on demand: the native module exists only in builds that include Firebase.
      const firebase = await import('@react-native-firebase/messaging');
      const messaging = firebase.getMessaging();
      if (platform === 'android') {
        if (Number(Platform.Version) >= 33)
          await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
      } else {
        await firebase.requestPermission(messaging);
      }
      const register = (token: string) =>
        // Tried again on the next app start; alerts still appear in the in-app list.
        api.put('/me/device', { token, platform }).catch(() => undefined);
      const token = await firebase.getToken(messaging);
      if (!isActive) return;
      void register(token);
      cleanups.push(
        firebase.onTokenRefresh(messaging, (next) => void register(next)),
        firebase.onMessage(messaging, (message) => {
          refresh();
          if (message.notification?.title) toast(message.notification.title);
          return Promise.resolve();
        }),
        firebase.onNotificationOpenedApp(messaging, (message) => openFrom(message.data)),
      );
      openFrom((await firebase.getInitialNotification(messaging))?.data);
    };

    start().catch((err: unknown) => console.warn('Push registration failed', err));
    return () => {
      isActive = false;
      cleanups.forEach((cleanup) => cleanup());
    };
  }, [userId, refresh, toast]);
}

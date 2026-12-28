import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect } from 'react';
import { api } from '../api/client';
import type { SavedLocation } from '../api/types';
import { useAuth } from './auth';
import { useLocation } from './location';

/**
 * Deal and health camp alerts are sent by default location. The first area an account uses becomes
 * its default (the area only, never the exact position). After that only the user changes it.
 */
export function useFirstDefaultLocation() {
  const { user } = useAuth();
  const { place } = useLocation();
  const userId = user?.id;

  useEffect(() => {
    if (!userId || !place?.areaSlug || !place.name) return;
    const { areaSlug, name } = place;
    const key = `swasthik.defaultLocation.${userId}`;
    const save = async () => {
      if (await AsyncStorage.getItem(key)) return;
      const saved = await api.get<SavedLocation[]>('/me/locations');
      if (saved.length === 0) {
        const area = (
          await api.get<{ slug: string; latitude: number; longitude: number }[]>('/areas')
        ).find((item) => item.slug === areaSlug);
        if (!area) return;
        await api.post('/me/locations', {
          label: name,
          areaSlug,
          latitude: area.latitude,
          longitude: area.longitude,
          isDefault: true,
        });
      }
      await AsyncStorage.setItem(key, '1');
    };
    // Tried again on the next start.
    save().catch(() => undefined);
  }, [userId, place]);
}

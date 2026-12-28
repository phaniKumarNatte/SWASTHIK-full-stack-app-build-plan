import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ExpoLocation from 'expo-location';
import { createContext, type ReactNode, use, useCallback, useMemo, useState } from 'react';
import type { Area } from '../api/types';

export interface Place {
  /** Null when the position is not near a known area; the UI shows "Current location". */
  name: string | null;
  areaSlug: string | null;
  latitude: number;
  longitude: number;
}

export type LocateResult = 'ok' | 'denied' | 'failed';

const STORAGE_KEY = 'swasthik.place';
const NEAR_AREA_KM = 30;
const LOCATE_TIMEOUT_MS = 12_000;

export async function loadPlace(): Promise<Place | null> {
  try {
    const saved = await AsyncStorage.getItem(STORAGE_KEY);
    return saved ? (JSON.parse(saved) as Place) : null;
  } catch {
    return null;
  }
}

export const placeOf = (area: Area): Place => ({
  name: area.name,
  areaSlug: area.slug,
  latitude: area.latitude,
  longitude: area.longitude,
});

/** Good enough to name the closest town. */
function roughKm(a: { latitude: number; longitude: number }, b: Area) {
  const x = (a.longitude - b.longitude) * Math.cos((a.latitude * Math.PI) / 180);
  return Math.hypot(x, a.latitude - b.latitude) * 111;
}

/** Asks for permission if needed, then reads the phone's position. */
export async function locate(areas: Area[]): Promise<Place | 'denied' | 'failed'> {
  try {
    const { granted } = await ExpoLocation.requestForegroundPermissionsAsync();
    if (!granted) return 'denied';
    const position = await Promise.race([
      ExpoLocation.getCurrentPositionAsync({ accuracy: ExpoLocation.Accuracy.Balanced }),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), LOCATE_TIMEOUT_MS)),
    ]);
    const fix = position ?? (await ExpoLocation.getLastKnownPositionAsync());
    if (!fix) return 'failed';
    const { latitude, longitude } = fix.coords;
    const nearest = areas
      .map((area) => ({ area, km: roughKm({ latitude, longitude }, area) }))
      .sort((a, b) => a.km - b.km)[0];
    const near = nearest && nearest.km <= NEAR_AREA_KM ? nearest.area : null;
    return { name: near?.name ?? null, areaSlug: near?.slug ?? null, latitude, longitude };
  } catch {
    return 'failed';
  }
}

interface LocationValue {
  place: Place | null;
  setPlace(place: Place): void;
  locateMe(areas: Area[]): Promise<LocateResult>;
}

const LocationContext = createContext<LocationValue | null>(null);

export function LocationProvider({
  initial,
  children,
}: {
  initial: Place | null;
  children: ReactNode;
}) {
  const [place, setState] = useState(initial);
  const setPlace = useCallback((next: Place) => {
    setState(next);
    void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }, []);
  const value = useMemo<LocationValue>(
    () => ({
      place,
      setPlace,
      locateMe: async (areas) => {
        const result = await locate(areas);
        if (typeof result === 'string') return result;
        setPlace(result);
        return 'ok';
      },
    }),
    [place, setPlace],
  );
  return <LocationContext value={value}>{children}</LocationContext>;
}

export function useLocation(): LocationValue {
  const value = use(LocationContext);
  if (!value) throw new Error('useLocation must be used inside LocationProvider');
  return value;
}

/** Query parameters for the current place. */
export const originOf = (place: Place | null) =>
  place ? { latitude: place.latitude, longitude: place.longitude } : {};

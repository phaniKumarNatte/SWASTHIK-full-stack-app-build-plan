import type { FieldErrors } from '../api/errors';
import type { PlaceValues } from '../components/PlaceFields';

/** A blank or non-numeric entry is NaN, never zero. */
export const toNumber = (value: string) => (value.trim() === '' ? NaN : Number(value));

export function placeErrors({ latitude, longitude }: PlaceValues): FieldErrors {
  const [lat, lng] = [toNumber(latitude), toNumber(longitude)];
  return {
    ...(!(Math.abs(lat) <= 90) && { latitude: 'Enter a latitude, e.g. 17.0005' }),
    ...(!(Math.abs(lng) <= 180) && { longitude: 'Enter a longitude, e.g. 81.8040' }),
  };
}

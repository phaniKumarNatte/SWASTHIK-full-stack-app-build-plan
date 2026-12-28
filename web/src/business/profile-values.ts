import type { FieldErrors } from '../api/errors';
import type { BodyOf } from '../api/types';
import { placeErrors } from '../lib/validate';
import type { Business } from './business-context';

export interface ProfileValues {
  name: string;
  description: string;
  categorySlug: string;
  areaSlug: string;
  phone: string;
  email: string;
  website: string;
  address: string;
  pincode: string;
  latitude: string;
  longitude: string;
}

export const profileValues = (business?: Business): ProfileValues => ({
  name: business?.name ?? '',
  description: business?.description ?? '',
  categorySlug: business?.categorySlug ?? '',
  areaSlug: business?.areaSlug ?? '',
  phone: business?.phone ?? '',
  email: business?.email ?? '',
  website: business?.website ?? '',
  address: business?.address ?? '',
  pincode: business?.pincode ?? '',
  latitude: business ? String(business.latitude) : '',
  longitude: business ? String(business.longitude) : '',
});

export function validateProfile(values: ProfileValues): FieldErrors {
  return {
    ...(!values.categorySlug && { categorySlug: 'Choose a category' }),
    ...(!values.areaSlug && { areaSlug: 'Choose an area' }),
    ...placeErrors(values),
  };
}

export const toProfileBody = (
  values: ProfileValues,
): NonNullable<BodyOf<'/business/businesses', 'post'>> => ({
  ...values,
  latitude: Number(values.latitude),
  longitude: Number(values.longitude),
});

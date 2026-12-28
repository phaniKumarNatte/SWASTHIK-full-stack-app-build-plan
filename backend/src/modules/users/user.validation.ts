import { z } from 'zod';
import { email, latitude, longitude, password, phone } from '../../common/http/schemas';

export const meDto = z
  .object({
    id: z.string(),
    fullName: z.string(),
    email: z.string().nullable(),
    phone: z.string().nullable(),
    emailVerified: z.boolean(),
    phoneVerified: z.boolean(),
    hasPassword: z.boolean(),
    avatarUrl: z.string().nullable(),
    referralCode: z.string(),
    roles: z.array(z.string()),
    permissions: z.array(z.string()),
  })
  .meta({ id: 'Me' });

export const updateProfileBody = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name').max(120).optional(),
  avatarKey: z.string().max(255).nullable().optional(),
});
export type UpdateProfileBody = z.output<typeof updateProfileBody>;

export const updateContactBody = z
  .object({
    email: email.nullable().optional(),
    phone: phone.nullable().optional(),
    currentPassword: z.string().max(128).optional(),
  })
  .refine((body) => body.email !== undefined || body.phone !== undefined, 'Nothing to update');
export type UpdateContactBody = z.output<typeof updateContactBody>;

export const changePasswordBody = z.object({
  currentPassword: z.string().max(128).optional(),
  newPassword: password,
});
export type ChangePasswordBody = z.output<typeof changePasswordBody>;

export const deleteAccountBody = z.object({
  password: z.string().max(128).optional(),
  googleIdToken: z.string().max(5000).optional(),
});
export type DeleteAccountBody = z.output<typeof deleteAccountBody>;

export const preferencesDto = z
  .object({
    language: z.enum(['en', 'te', 'hi']),
    notifyFlashDeals: z.boolean(),
    notifyMedicalCamps: z.boolean(),
    notifySavedStores: z.boolean(),
  })
  .meta({ id: 'Preferences' });
export const updatePreferencesBody = preferencesDto.partial().meta({ id: 'UpdatePreferences' });
export type UpdatePreferencesBody = z.output<typeof updatePreferencesBody>;

export const savedLocationDto = z
  .object({
    id: z.string(),
    label: z.string(),
    areaSlug: z.string().nullable(),
    latitude: z.number(),
    longitude: z.number(),
    isDefault: z.boolean(),
  })
  .meta({ id: 'SavedLocation' });
export const saveLocationBody = z.object({
  label: z.string().trim().min(1).max(80),
  areaSlug: z.string().max(80).nullable().default(null),
  latitude,
  longitude,
  isDefault: z.boolean().default(false),
});
export type SaveLocationBody = z.output<typeof saveLocationBody>;

export const deviceBody = z.object({
  token: z.string().min(20).max(512),
  platform: z.enum(['android', 'ios']),
});
export type DeviceBody = z.output<typeof deviceBody>;

export const referralDto = z
  .object({ code: z.string(), invitedCount: z.number(), shareUrl: z.string() })
  .meta({ id: 'ReferralSummary' });

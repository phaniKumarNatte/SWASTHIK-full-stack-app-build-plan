import { z } from 'zod';
import { ApiRouter } from '../../common/http/api-router';
import { idParams } from '../../common/http/schemas';
import type { RateLimiter } from '../../common/middleware/rate-limit';
import type { UserController } from './user.controller';
import * as v from './user.validation';

export function userRoutes(c: UserController, limiter: RateLimiter): ApiRouter {
  const api = new ApiRouter('Account');
  const access = 'user' as const;
  // These accept the current password, so they must not allow unlimited guessing.
  const sensitive = [limiter({ name: 'account-sensitive', windowMs: 15 * 60_000, max: 20 })];

  api.get('/me', { summary: 'My profile', access, response: v.meDto, handler: c.me });
  api.patch('/me', {
    summary: 'Update my name or photo',
    access,
    body: v.updateProfileBody,
    response: v.meDto,
    handler: c.updateProfile,
  });
  api.patch('/me/contact', {
    summary: 'Change my mobile number or Gmail ID',
    access,
    body: v.updateContactBody,
    response: v.meDto,
    before: sensitive,
    handler: c.updateContact,
  });
  api.post('/me/password', {
    summary: 'Change my password and sign out other devices',
    access,
    body: v.changePasswordBody,
    before: sensitive,
    handler: c.changePassword,
  });
  api.post('/me/delete', {
    summary: 'Permanently delete my account and data',
    access,
    body: v.deleteAccountBody,
    before: sensitive,
    handler: c.deleteAccount,
  });
  api.get('/me/preferences', {
    summary: 'My language and notification settings',
    access,
    response: v.preferencesDto,
    handler: c.preferences,
  });
  api.patch('/me/preferences', {
    summary: 'Update my settings',
    access,
    body: v.updatePreferencesBody,
    response: v.preferencesDto,
    handler: c.updatePreferences,
  });
  const locations = z.array(v.savedLocationDto);
  api.get('/me/locations', {
    summary: 'My saved locations',
    access,
    response: locations,
    handler: c.locations,
  });
  api.post('/me/locations', {
    summary: 'Save a location',
    access,
    body: v.saveLocationBody,
    response: locations,
    status: 201,
    handler: c.createLocation,
  });
  api.put('/me/locations/:id', {
    summary: 'Edit a saved location',
    access,
    params: idParams,
    body: v.saveLocationBody,
    response: locations,
    handler: c.updateLocation,
  });
  api.delete('/me/locations/:id', {
    summary: 'Remove a saved location',
    access,
    params: idParams,
    handler: c.deleteLocation,
  });
  api.put('/me/device', {
    summary: 'Register this device for push notifications',
    access,
    body: v.deviceBody,
    handler: c.registerDevice,
  });
  api.get('/me/referral', {
    summary: 'My invitation code and count',
    access,
    response: v.referralDto,
    handler: c.referral,
  });
  return api;
}

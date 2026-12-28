import type { Schemas } from '../api/types';

export type User = Schemas['Me'];

export type AdminPermission =
  | 'activity.view'
  | 'users.manage'
  | 'admins.manage'
  | 'businesses.review'
  | 'categories.manage'
  | 'offers.moderate'
  | 'banners.manage'
  | 'healthcare.manage'
  | 'redemptions.view'
  | 'notifications.send';

export const can = (user: User | null, permission: AdminPermission) =>
  user?.permissions.includes(permission) ?? false;

export const hasAdminAccess = (user: User) =>
  user.permissions.some((permission) => permission !== 'business.operate');

export const homeFor = (user: User) => (hasAdminAccess(user) ? '/admin' : '/business');

/** Only paths inside this site; "//evil.example" and "/\evil" are other sites to a browser. */
export const safeNext = (next: string | null) =>
  next && /^\/(?![/\\])/.test(next) ? next : undefined;

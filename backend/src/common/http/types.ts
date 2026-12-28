import type { Request, Response } from 'express';
import type { z } from 'zod';

export type RoleName = 'customer' | 'business_owner' | 'admin' | 'super_admin';

export type PermissionName =
  | 'users.manage'
  | 'admins.manage'
  | 'businesses.review'
  | 'categories.manage'
  | 'offers.moderate'
  | 'banners.manage'
  | 'healthcare.manage'
  | 'redemptions.view'
  | 'notifications.send'
  | 'activity.view'
  | 'business.operate';

export interface AuthContext {
  userId: number;
  userPublicId: string;
  sessionId: number;
  roles: ReadonlySet<string>;
  permissions: ReadonlySet<string>;
}

/** Who may call a route. `optional` identifies the user when signed in but allows guests. */
export type Access = 'public' | 'optional' | 'user' | PermissionName;

export type AuthFor<A extends Access> = A extends 'public' | 'optional'
  ? AuthContext | undefined
  : AuthContext;

export interface RequestContext<B = unknown, Q = unknown, P = unknown, A = AuthContext> {
  body: B;
  query: Q;
  params: P;
  auth: A;
  meta: RequestMeta;
  req: Request;
  res: Response;
}

export interface RequestMeta {
  ip: string;
  requestId: string;
  userAgent: string | undefined;
}

/** Shorthands for controller methods. */
export type UserRequest<B = unknown, Q = unknown, P = unknown> = RequestContext<B, Q, P>;
export type GuestRequest<B = unknown, Q = unknown, P = unknown> = RequestContext<
  B,
  Q,
  P,
  AuthContext | undefined
>;

export type Schema = z.ZodType;

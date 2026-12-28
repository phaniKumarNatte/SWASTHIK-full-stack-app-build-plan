import { z } from 'zod';
import { pageOf, pageQuery, timestamp } from '../../common/http/schemas';

export const adminUserDto = z
  .object({
    id: z.string(),
    fullName: z.string(),
    email: z.string().nullable(),
    phone: z.string().nullable(),
    status: z.enum(['active', 'suspended']),
    roles: z.array(z.string()),
    lastLoginAt: timestamp.nullable(),
    createdAt: timestamp,
  })
  .meta({ id: 'AdminUser' });
export const adminUserPage = pageOf(adminUserDto, 'AdminUserPage');

export const adminUserQuery = pageQuery.extend({
  q: z.string().trim().max(80).optional(),
  role: z.enum(['customer', 'business_owner', 'admin', 'super_admin']).optional(),
  status: z.enum(['active', 'suspended']).optional(),
});
export type AdminUserQuery = z.output<typeof adminUserQuery>;

export const userStatusBody = z.object({ status: z.enum(['active', 'suspended']) });
export type UserStatusBody = z.output<typeof userStatusBody>;

export const adminRoleBody = z.object({ role: z.enum(['none', 'admin', 'super_admin']) });
export type AdminRoleBody = z.output<typeof adminRoleBody>;

export const auditLogDto = z
  .object({
    id: z.number(),
    actorName: z.string().nullable(),
    action: z.string(),
    entityType: z.string(),
    entityId: z.string().nullable(),
    metadata: z.record(z.string(), z.unknown()).nullable(),
    createdAt: timestamp,
  })
  .meta({ id: 'AuditLog' });
export const auditLogPage = pageOf(auditLogDto, 'AuditLogPage');

export const platformStatsDto = z
  .object({
    users: z.number(),
    newUsersThisWeek: z.number(),
    approvedBusinesses: z.number(),
    pendingBusinesses: z.number(),
    liveOffers: z.number(),
    upcomingEvents: z.number(),
    redemptions: z.number(),
    redemptionsToday: z.number(),
  })
  .meta({ id: 'PlatformStats' });
export type PlatformStats = z.output<typeof platformStatsDto>;

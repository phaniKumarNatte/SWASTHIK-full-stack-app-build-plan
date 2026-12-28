import { ApiRouter } from '../../common/http/api-router';
import { idParams, pageQuery } from '../../common/http/schemas';
import type { AdminController } from './admin.controller';
import * as v from './admin.validation';

export function adminRoutes(c: AdminController): ApiRouter {
  const api = new ApiRouter('Administration');
  api.get('/admin/stats', {
    summary: 'Platform totals',
    access: 'activity.view',
    response: v.platformStatsDto,
    handler: c.stats,
  });
  api.get('/admin/users', {
    summary: 'Search users',
    access: 'users.manage',
    query: v.adminUserQuery,
    response: v.adminUserPage,
    handler: c.listUsers,
  });
  api.post('/admin/users/:id/status', {
    summary: 'Suspend or restore a user',
    access: 'users.manage',
    params: idParams,
    body: v.userStatusBody,
    response: v.adminUserDto,
    handler: c.setUserStatus,
  });
  api.put('/admin/users/:id/admin-role', {
    summary: 'Grant or revoke admin access',
    access: 'admins.manage',
    params: idParams,
    body: v.adminRoleBody,
    response: v.adminUserDto,
    handler: c.setAdminRole,
  });
  api.get('/admin/audit-logs', {
    summary: 'Recent activity',
    access: 'activity.view',
    query: pageQuery,
    response: v.auditLogPage,
    handler: c.auditLogs,
  });
  return api;
}

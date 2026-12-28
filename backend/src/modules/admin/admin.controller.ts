import type { IdParams, PageQuery } from '../../common/http/schemas';
import type { UserRequest } from '../../common/http/types';
import type { AdminService } from './admin.service';
import type { AdminRoleBody, AdminUserQuery, UserStatusBody } from './admin.validation';

export class AdminController {
  constructor(private readonly service: AdminService) {}

  stats = () => this.service.stats();
  listUsers = ({ query }: UserRequest<unknown, AdminUserQuery>) => this.service.listUsers(query);
  setUserStatus = ({ auth, meta, body, params }: UserRequest<UserStatusBody, unknown, IdParams>) =>
    this.service.setUserStatus(params.id, { auth, meta }, body);
  setAdminRole = ({ auth, meta, body, params }: UserRequest<AdminRoleBody, unknown, IdParams>) =>
    this.service.setAdminRole(params.id, { auth, meta }, body);
  auditLogs = ({ query }: UserRequest<unknown, PageQuery>) => this.service.auditLogs(query);
}

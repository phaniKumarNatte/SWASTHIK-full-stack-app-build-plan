import { AppError } from '../../common/errors/app-error';
import type { PageQuery } from '../../common/http/schemas';
import { byId, toPage } from '../../common/utils/cursor';
import type { AuditLog, User } from '../../database/models';
import type { AuthRepository } from '../auth/auth.repository';
import type { AdminRepository } from './admin.repository';
import type { AdminUserQuery, AdminRoleBody, UserStatusBody } from './admin.validation';
import type { Actor, AuditService } from './audit.service';

export class AdminService {
  constructor(
    private readonly repository: AdminRepository,
    private readonly authRepository: AuthRepository,
    private readonly audit: AuditService,
  ) {}

  stats() {
    return this.repository.stats();
  }

  async listUsers(query: AdminUserQuery) {
    const page = toPage(await this.repository.listUsers(query), query.limit, byId);
    return { ...page, items: page.items.map(toUserDto) };
  }

  async setUserStatus(id: string, actor: Actor, { status }: UserStatusBody) {
    return this.repository.transaction(async (tx) => {
      const user = await this.repository.findUser(id, tx);
      if (!user) throw AppError.notFound('User not found');
      if (user.id === actor.auth.userId) throw AppError.conflict('You cannot suspend yourself');
      if (hasAdminRole(user) && !actor.auth.permissions.has('admins.manage')) {
        throw AppError.forbidden('Only a super admin can change another administrator');
      }
      await user.update({ status }, { transaction: tx });
      if (status === 'suspended') {
        await this.authRepository.revokeSessions({ userId: user.id }, 'admin', tx);
      }
      await this.audit.record(actor, `user.${status}`, { type: 'user', id }, undefined, tx);
      return toUserDto(user);
    });
  }

  async setAdminRole(id: string, actor: Actor, { role }: AdminRoleBody) {
    await this.repository.transaction(async (tx) => {
      const superAdmins = await this.repository.countRole('super_admin', tx);
      const user = await this.repository.findUser(id, tx);
      if (!user) throw AppError.notFound('User not found');
      const isSuperAdmin = user.roles?.some((r) => r.name === 'super_admin');
      if (isSuperAdmin && role !== 'super_admin' && superAdmins <= 1) {
        throw AppError.conflict('There must be at least one super admin');
      }
      await this.repository.revokeRoles(user.id, ['admin', 'super_admin'], tx);
      if (role !== 'none') await this.authRepository.grantRole(user.id, role, tx);
      await this.audit.record(actor, 'user.role', { type: 'user', id }, { role }, tx);
    });
    return toUserDto((await this.repository.findUser(id))!);
  }

  async auditLogs(query: PageQuery) {
    const page = toPage(await this.repository.listAuditLogs(query), query.limit, byId);
    return { ...page, items: page.items.map(toAuditDto) };
  }
}

const hasAdminRole = (user: User) =>
  user.roles?.some((role) => role.name === 'admin' || role.name === 'super_admin') ?? false;

const toUserDto = (user: User) => ({
  id: user.publicId,
  fullName: user.fullName,
  email: user.email,
  phone: user.phone,
  status: user.status,
  roles: (user.roles ?? []).map((role) => role.name),
  lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
  createdAt: user.createdAt.toISOString(),
});

const toAuditDto = (row: AuditLog) => ({
  id: row.id,
  actorName: row.actor?.fullName ?? null,
  action: row.action,
  entityType: row.entityType,
  entityId: row.entityId,
  metadata: row.metadata,
  createdAt: row.createdAt.toISOString(),
});

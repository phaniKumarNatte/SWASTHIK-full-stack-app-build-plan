import { Op, QueryTypes, type Sequelize, type Transaction, type WhereOptions } from 'sequelize';
import type { PageQuery } from '../../common/http/schemas';
import { decodeIdCursor } from '../../common/utils/cursor';
import { AuditLog, Role, User, UserRole } from '../../database/models';
import { LIVE_OFFER_SQL } from '../offers/offer.repository';
import type { AdminUserQuery, PlatformStats } from './admin.validation';

const WITH_ROLES = [{ association: 'roles' as const }];

export class AdminRepository {
  constructor(private readonly sequelize: Sequelize) {}

  transaction<T>(work: (tx: Transaction) => Promise<T>) {
    return this.sequelize.transaction(work);
  }

  async stats(): Promise<PlatformStats> {
    const [row] = await this.sequelize.query<PlatformStats>(
      `SELECT
        (SELECT COUNT(*) FROM users) AS users,
        (SELECT COUNT(*) FROM users WHERE created_at > UTC_TIMESTAMP() - INTERVAL 7 DAY) AS newUsersThisWeek,
        (SELECT COUNT(*) FROM businesses WHERE status = 'approved' AND deleted_at IS NULL) AS approvedBusinesses,
        (SELECT COUNT(*) FROM businesses WHERE status = 'pending' AND deleted_at IS NULL) AS pendingBusinesses,
        (SELECT COUNT(*) FROM offers o JOIN businesses b ON b.id = o.business_id WHERE ${LIVE_OFFER_SQL}) AS liveOffers,
        (SELECT COUNT(*) FROM healthcare_events WHERE status = 'published' AND ends_at > UTC_TIMESTAMP() AND deleted_at IS NULL) AS upcomingEvents,
        (SELECT COUNT(*) FROM coupon_redemptions) AS redemptions,
        (SELECT COUNT(*) FROM coupon_redemptions
          WHERE redeemed_at >= DATE(UTC_TIMESTAMP() + INTERVAL 330 MINUTE) - INTERVAL 330 MINUTE) AS redemptionsToday`,
      { type: QueryTypes.SELECT },
    );
    return row!;
  }

  async listUsers(query: AdminUserQuery) {
    const before = decodeIdCursor(query.cursor);
    const where: WhereOptions<User> = {
      ...(query.status && { status: query.status }),
      ...(before && { id: { [Op.lt]: before } }),
      ...(query.q && {
        [Op.or]: (['fullName', 'email', 'phone'] as const).map((field) => ({
          [field]: { [Op.substring]: query.q },
        })),
      }),
      ...(query.role && {
        [Op.and]: this.sequelize.literal(
          `EXISTS (SELECT 1 FROM user_roles ur JOIN roles r ON r.id = ur.role_id
             WHERE ur.user_id = \`User\`.\`id\` AND r.name = ${this.sequelize.escape(query.role)})`,
        ),
      }),
    };
    const rows = await User.findAll({
      where,
      attributes: ['id'],
      order: [['id', 'DESC']],
      limit: query.limit + 1,
    });
    // Roles are loaded separately so the join cannot disturb the page size.
    return User.findAll({
      where: { id: rows.map((row) => row.id) },
      include: WITH_ROLES,
      order: [['id', 'DESC']],
    });
  }

  findUser(publicId: string, tx?: Transaction) {
    return User.findOne({ where: { publicId }, include: WITH_ROLES, transaction: tx ?? null });
  }

  /** Locks the role so two super admins cannot demote each other at the same moment. */
  async countRole(name: string, tx: Transaction) {
    const role = await Role.findOne({
      where: { name },
      lock: tx.LOCK.UPDATE,
      transaction: tx,
      rejectOnEmpty: true,
    });
    return UserRole.count({ where: { roleId: role.id }, transaction: tx });
  }

  async revokeRoles(userId: number, names: string[], tx: Transaction) {
    const roles = await Role.findAll({ where: { name: names }, transaction: tx });
    await UserRole.destroy({
      where: { userId, roleId: roles.map((role) => role.id) },
      transaction: tx,
    });
  }

  listAuditLogs({ cursor, limit }: PageQuery) {
    const before = decodeIdCursor(cursor);
    return AuditLog.findAll({
      where: before ? { id: { [Op.lt]: before } } : {},
      include: [{ association: 'actor' }],
      order: [['id', 'DESC']],
      limit: limit + 1,
    });
  }
}

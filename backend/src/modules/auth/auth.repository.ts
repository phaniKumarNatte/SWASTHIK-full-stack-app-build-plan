import { Op, QueryTypes, type Sequelize } from 'sequelize';
import type { AuthContext } from '../../common/http/types';
import {
  RefreshToken,
  Role,
  User,
  UserIdentity,
  UserPreferences,
  UserRole,
  UserSession,
  VerificationToken,
} from '../../database/models';
import type { ClientType, Identifier, Tx } from './auth.types';

type VerificationPurpose = VerificationToken['purpose'];

export class AuthRepository {
  constructor(private readonly sequelize: Sequelize) {}

  transaction<T>(work: (tx: Tx) => Promise<T>): Promise<T> {
    return this.sequelize.transaction(work);
  }

  /** Session, user, roles and permissions in one query; runs on every authenticated request. */
  async loadContext(sessionPublicId: string): Promise<AuthContext | undefined> {
    const rows = await this.sequelize.query<{
      sessionId: number;
      userId: number;
      userPublicId: string;
      role: string | null;
      permission: string | null;
    }>(
      `SELECT s.id AS sessionId, u.id AS userId, u.public_id AS userPublicId,
              r.name AS role, p.name AS permission
       FROM user_sessions s
       JOIN users u ON u.id = s.user_id AND u.status = 'active'
       LEFT JOIN user_roles ur ON ur.user_id = u.id
       LEFT JOIN roles r ON r.id = ur.role_id
       LEFT JOIN role_permissions rp ON rp.role_id = r.id
       LEFT JOIN permissions p ON p.id = rp.permission_id
       WHERE s.public_id = :sessionPublicId AND s.revoked_at IS NULL
         AND s.expires_at > UTC_TIMESTAMP(3)`,
      { type: QueryTypes.SELECT, replacements: { sessionPublicId } },
    );
    const [first] = rows;
    if (!first) return undefined;
    return {
      userId: first.userId,
      userPublicId: first.userPublicId,
      sessionId: first.sessionId,
      roles: new Set(rows.flatMap((row) => row.role ?? [])),
      permissions: new Set(rows.flatMap((row) => row.permission ?? [])),
    };
  }

  findByIdentifier({ kind, value }: Identifier, tx?: Tx) {
    return User.findOne({ where: { [kind]: value }, transaction: tx ?? null });
  }

  findUser(id: number, tx?: Tx) {
    return User.findByPk(id, { transaction: tx ?? null, ...(tx && { lock: tx.LOCK.UPDATE }) });
  }

  findIdentity(provider: UserIdentity['provider'], providerUserId: string, tx: Tx) {
    return UserIdentity.findOne({ where: { provider, providerUserId }, transaction: tx });
  }

  addIdentity(userId: number, provider: UserIdentity['provider'], providerUserId: string, tx: Tx) {
    return UserIdentity.create({ userId, provider, providerUserId }, { transaction: tx });
  }

  async createUser(
    values: Pick<User, 'fullName' | 'referralCode'> &
      Partial<Pick<User, 'email' | 'phone' | 'passwordHash' | 'emailVerifiedAt'>>,
    tx: Tx,
  ) {
    const user = await User.create(values, { transaction: tx });
    await UserPreferences.create({ userId: user.id }, { transaction: tx });
    await this.grantRole(user.id, 'customer', tx);
    return user;
  }

  async grantRole(userId: number, name: string, tx?: Tx) {
    const role = await Role.findOne({
      where: { name },
      rejectOnEmpty: true,
      transaction: tx ?? null,
    });
    await UserRole.findOrCreate({
      where: { userId, roleId: role.id },
      ...(tx && { transaction: tx }),
    });
  }

  createSession(
    values: {
      userId: number;
      clientType: ClientType;
      userAgent: string | null;
      ipAddress: string;
      expiresAt: Date;
    },
    tx: Tx,
  ) {
    return UserSession.create({ ...values, lastUsedAt: new Date() }, { transaction: tx });
  }

  addRefreshToken(sessionId: number, tokenHash: string, expiresAt: Date, tx: Tx) {
    return RefreshToken.create({ sessionId, tokenHash, expiresAt }, { transaction: tx });
  }

  /** Locks the token so two simultaneous refreshes cannot both rotate it. */
  findRefreshToken(tokenHash: string, tx: Tx) {
    return RefreshToken.findOne({
      where: { tokenHash },
      include: [
        {
          association: 'session',
          required: true,
          include: [{ association: 'user', required: true }],
        },
      ],
      lock: { level: tx.LOCK.UPDATE, of: RefreshToken },
      transaction: tx,
    });
  }

  /** Deletes credentials that have been useless for a week. Tokens go with their session. */
  async deleteStale() {
    const cutoff = new Date(Date.now() - 7 * 86_400_000);
    await UserSession.destroy({
      where: { [Op.or]: [{ expiresAt: { [Op.lt]: cutoff } }, { revokedAt: { [Op.lt]: cutoff } }] },
    });
    await VerificationToken.destroy({ where: { expiresAt: { [Op.lt]: cutoff } } });
  }

  listSessions(userId: number) {
    return UserSession.findAll({
      where: { userId, revokedAt: null, expiresAt: { [Op.gt]: new Date() } },
      order: [['lastUsedAt', 'DESC']],
    });
  }

  async revokeSessions(
    where: { userId: number; publicId?: string; id?: number; exceptId?: number },
    reason: NonNullable<UserSession['revokedReason']>,
    tx?: Tx,
  ): Promise<number> {
    const { exceptId, ...match } = where;
    const [count] = await UserSession.update(
      { revokedAt: new Date(), revokedReason: reason },
      {
        where: { ...match, revokedAt: null, ...(exceptId && { id: { [Op.ne]: exceptId } }) },
        transaction: tx ?? null,
      },
    );
    return count;
  }

  /** Replaces any earlier unused token of the same purpose. */
  async createVerificationToken(
    values: {
      userId: number;
      purpose: VerificationPurpose;
      destination: string;
      tokenHash: string;
      expiresAt: Date;
    },
    tx: Tx,
  ) {
    await VerificationToken.destroy({
      where: { userId: values.userId, purpose: values.purpose, usedAt: null },
      transaction: tx,
    });
    await VerificationToken.create(values, { transaction: tx });
  }

  /** Marks a valid token as used and returns it; a token can only succeed once. */
  async consumeVerificationToken(tokenHash: string, purposes: VerificationPurpose[], tx: Tx) {
    const token = await VerificationToken.findOne({
      where: { tokenHash, purpose: purposes, usedAt: null, expiresAt: { [Op.gt]: new Date() } },
      lock: tx.LOCK.UPDATE,
      transaction: tx,
    });
    await token?.update({ usedAt: new Date() }, { transaction: tx });
    return token;
  }
}

import jwt from 'jsonwebtoken';
import type { Logger } from 'pino';
import { AppError } from '../../common/errors/app-error';
import type { AuthContext, RequestMeta } from '../../common/http/types';
import { hashToken, randomCode, randomToken } from '../../common/utils/tokens';
import type { User } from '../../database/models';
import type { GoogleIdentityVerifier } from '../../integrations/google';
import type { JobQueue } from '../../queues/jobs';
import type { ReferralRepository } from '../users/referral.repository';
import type { AuthRepository } from './auth.repository';
import type { ClientType, Identifier, IssuedTokens, Tx } from './auth.types';
import type { GoogleBody, LoginBody, RegisterBody } from './auth.validation';
import { checkPassword, hashPassword } from './passwords';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
export const ACCESS_TTL_MS = 15 * MINUTE;
const SESSION_TTL_MS = 30 * DAY;
const SHORT_SESSION_TTL_MS = DAY;
const RESET_TTL_MS = 30 * MINUTE;
const VERIFY_TTL_MS = DAY;

interface Dependencies {
  repository: AuthRepository;
  referrals: ReferralRepository;
  google: GoogleIdentityVerifier;
  jobs: JobQueue;
  jwtSecret: string;
  logger: Logger;
  webUrl: string;
}

export class AuthService {
  constructor(private readonly deps: Dependencies) {}

  async authenticate(accessToken: string): Promise<AuthContext> {
    let sessionId: unknown;
    try {
      const claims = jwt.verify(accessToken, this.deps.jwtSecret, {
        algorithms: ['HS256'],
        audience: 'access',
      });
      sessionId = typeof claims === 'object' ? claims.sid : undefined;
    } catch {
      throw AppError.unauthorized('Your session has expired');
    }
    const context =
      typeof sessionId === 'string' && (await this.deps.repository.loadContext(sessionId));
    if (!context) throw AppError.unauthorized('Your session has ended. Please log in again.');
    return context;
  }

  async register(body: RegisterBody, client: ClientType, meta: RequestMeta) {
    const { repository, referrals } = this.deps;
    if (await repository.findByIdentifier(body.identifier)) throw alreadyRegistered();
    const passwordHash = await hashPassword(body.password);
    const { user, tokens } = await repository.transaction(async (tx) => {
      const created = await repository.createUser(
        {
          fullName: body.fullName,
          referralCode: randomCode(8),
          passwordHash,
          [body.identifier.kind]: body.identifier.value,
        },
        tx,
      );
      if (body.referralCode) await referrals.record(body.referralCode, created.id, tx);
      return { user: created, tokens: await this.startSession(created, client, true, meta, tx) };
    });
    // The account exists now, so a queue outage must not fail the sign-up; links can be re-sent.
    await this.sendVerification(user, body.identifier.kind).catch((err: unknown) =>
      this.deps.logger.error({ err }, 'verification link not queued'),
    );
    return tokens;
  }

  async login(body: LoginBody, client: ClientType, meta: RequestMeta): Promise<IssuedTokens> {
    const { repository } = this.deps;
    const user = await repository.findByIdentifier(body.identifier);
    if (!(await checkPassword(user?.passwordHash, body.password)) || !user) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Incorrect login details');
    }
    assertActive(user);
    return repository.transaction((tx) => this.startSession(user, client, body.remember, meta, tx));
  }

  async loginWithGoogle(body: GoogleBody, client: ClientType, meta: RequestMeta) {
    const { repository, google, referrals } = this.deps;
    const profile = await google.verify(body.idToken);
    return repository.transaction(async (tx) => {
      const identity = await repository.findIdentity('google', profile.subject, tx);
      let user = identity && (await repository.findUser(identity.userId, tx));

      if (!user) {
        user = await repository.findByIdentifier({ kind: 'email', value: profile.email }, tx);
        if (user && !user.emailVerifiedAt) {
          // Whoever set this password never proved they own the address. Google just did.
          await repository.revokeSessions({ userId: user.id }, 'password_changed', tx);
          await user.update(
            {
              passwordHash: null,
              emailVerifiedAt: new Date(),
              ...(!user.phoneVerifiedAt && { phone: null }),
            },
            { transaction: tx },
          );
        }
        if (!user) {
          user = await repository.createUser(
            {
              fullName: profile.name.slice(0, 120),
              email: profile.email,
              emailVerifiedAt: new Date(),
              referralCode: randomCode(8),
            },
            tx,
          );
          if (body.referralCode) await referrals.record(body.referralCode, user.id, tx);
        }
        await repository.addIdentity(user.id, 'google', profile.subject, tx);
      }
      assertActive(user);
      return this.startSession(user, client, true, meta, tx);
    });
  }

  /** Rotates a refresh token. Presenting a used one again revokes the whole session. */
  async refresh(refreshToken: string | undefined): Promise<IssuedTokens> {
    if (!refreshToken) throw AppError.unauthorized();
    const { repository } = this.deps;
    const result = await repository.transaction(async (tx) => {
      const stored = await repository.findRefreshToken(hashToken(refreshToken), tx);
      const session = stored?.session;
      const user = session?.user;
      const now = new Date();
      if (!stored || !session || !user || session.revokedAt || session.expiresAt <= now) {
        return undefined;
      }
      if (user.status !== 'active') return undefined;
      if (stored.usedAt) {
        // Returned rather than thrown: throwing would roll the revocation back.
        await repository.revokeSessions({ userId: user.id, id: session.id }, 'token_reuse', tx);
        return undefined;
      }
      await stored.update({ usedAt: now }, { transaction: tx });
      await session.update({ lastUsedAt: now }, { transaction: tx });
      const next = randomToken();
      await repository.addRefreshToken(session.id, hashToken(next), session.expiresAt, tx);
      const lifetime = session.expiresAt.getTime() - session.createdAt.getTime();
      return {
        accessToken: this.signAccess(user, session.publicId),
        refreshToken: next,
        sessionExpiresAt: session.expiresAt,
        remember: lifetime > SHORT_SESSION_TTL_MS + MINUTE,
      };
    });
    if (!result) throw AppError.unauthorized('Your session has ended. Please log in again.');
    return result;
  }

  async logout(auth: AuthContext) {
    await this.deps.repository.revokeSessions(
      { userId: auth.userId, id: auth.sessionId },
      'logout',
    );
  }

  async listSessions(auth: AuthContext) {
    const sessions = await this.deps.repository.listSessions(auth.userId);
    return sessions.map((session) => ({
      id: session.publicId,
      clientType: session.clientType,
      userAgent: session.userAgent,
      lastUsedAt: session.lastUsedAt.toISOString(),
      isCurrent: session.id === auth.sessionId,
    }));
  }

  async revokeSession(auth: AuthContext, publicId: string) {
    const count = await this.deps.repository.revokeSessions(
      { userId: auth.userId, publicId },
      'logout',
    );
    if (count === 0) throw AppError.notFound('Session not found');
  }

  /** Silent when the account does not exist, so it cannot be used to discover accounts. */
  async forgotPassword(identifier: Identifier) {
    const user = await this.deps.repository.findByIdentifier(identifier);
    if (user?.status !== 'active') return;
    await this.sendLink(user, 'password_reset', identifier, RESET_TTL_MS, {
      path: '/reset-password',
      subject: 'Reset your Swasthik password',
      text: 'Use this link within 30 minutes to choose a new password. Ignore this message if you did not ask for it.',
    });
  }

  async resetPassword(token: string, password: string) {
    const { repository } = this.deps;
    const passwordHash = await hashPassword(password);
    await repository.transaction(async (tx) => {
      const used = await repository.consumeVerificationToken(
        hashToken(token),
        ['password_reset'],
        tx,
      );
      const user = used && (await repository.findUser(used.userId, tx));
      if (!used || !user) throw invalidLink();
      // Opening the link proves ownership of the contact it was sent to.
      await user.update(
        { passwordHash, ...verifiedFields(user, used.destination) },
        { transaction: tx },
      );
      await repository.revokeSessions({ userId: user.id }, 'password_changed', tx);
    });
  }

  async requestVerification(auth: AuthContext, channel: 'email' | 'phone') {
    const user = await this.deps.repository.findUser(auth.userId);
    if (!user?.[channel]) throw AppError.badRequest(`Add your ${channel} first`);
    if (channel === 'email' ? user.emailVerifiedAt : user.phoneVerifiedAt) return;
    await this.sendVerification(user, channel);
  }

  async confirmVerification(token: string) {
    const { repository } = this.deps;
    await repository.transaction(async (tx) => {
      const used = await repository.consumeVerificationToken(
        hashToken(token),
        ['verify_email', 'verify_phone'],
        tx,
      );
      const user = used && (await repository.findUser(used.userId, tx));
      const fields = used && user ? verifiedFields(user, used.destination) : {};
      if (!user || Object.keys(fields).length === 0) throw invalidLink();
      await user.update(fields, { transaction: tx });
    });
  }

  async sendVerification(user: User, kind: Identifier['kind']) {
    const value = user[kind];
    if (!value) return;
    await this.sendLink(
      user,
      kind === 'email' ? 'verify_email' : 'verify_phone',
      { kind, value },
      VERIFY_TTL_MS,
      {
        path: '/verify',
        subject: 'Verify your Swasthik account',
        text: 'Open this link within 24 hours to verify your account and unlock coupons.',
      },
    );
  }

  private async sendLink(
    user: User,
    purpose: 'password_reset' | 'verify_email' | 'verify_phone',
    to: Identifier,
    ttlMs: number,
    message: { path: string; subject: string; text: string },
  ) {
    const token = randomToken();
    await this.deps.repository.transaction((tx) =>
      this.deps.repository.createVerificationToken(
        {
          userId: user.id,
          purpose,
          destination: to.value,
          tokenHash: hashToken(token),
          expiresAt: new Date(Date.now() + ttlMs),
        },
        tx,
      ),
    );
    await this.deps.jobs.add('send-message', {
      channel: to.kind === 'email' ? 'email' : 'sms',
      to: to.value,
      subject: message.subject,
      text: message.text,
      // The fragment is never sent to servers, keeping the token out of access logs.
      link: `${this.deps.webUrl}${message.path}#token=${token}`,
    });
  }

  private async startSession(
    user: User,
    clientType: ClientType,
    remember: boolean,
    meta: RequestMeta,
    tx: Tx,
  ): Promise<IssuedTokens> {
    const { repository } = this.deps;
    const expiresAt = new Date(Date.now() + (remember ? SESSION_TTL_MS : SHORT_SESSION_TTL_MS));
    const session = await repository.createSession(
      {
        userId: user.id,
        clientType,
        userAgent: meta.userAgent ?? null,
        ipAddress: meta.ip,
        expiresAt,
      },
      tx,
    );
    const refreshToken = randomToken();
    await repository.addRefreshToken(session.id, hashToken(refreshToken), expiresAt, tx);
    await user.update({ lastLoginAt: new Date() }, { transaction: tx });
    return {
      accessToken: this.signAccess(user, session.publicId),
      refreshToken,
      sessionExpiresAt: expiresAt,
      remember,
    };
  }

  private signAccess(user: User, sessionPublicId: string) {
    return jwt.sign({ sid: sessionPublicId }, this.deps.jwtSecret, {
      algorithm: 'HS256',
      audience: 'access',
      subject: user.publicId,
      expiresIn: ACCESS_TTL_MS / 1000,
    });
  }
}

function verifiedFields(user: User, destination: string) {
  return {
    ...(user.email === destination && !user.emailVerifiedAt && { emailVerifiedAt: new Date() }),
    ...(user.phone === destination && !user.phoneVerifiedAt && { phoneVerifiedAt: new Date() }),
  };
}

function assertActive(user: User) {
  if (user.status !== 'active') {
    throw new AppError(403, 'ACCOUNT_SUSPENDED', 'This account is suspended. Contact support.');
  }
}

const alreadyRegistered = () =>
  new AppError(409, 'ALREADY_REGISTERED', 'An account with these details already exists');

const invalidLink = () =>
  new AppError(400, 'INVALID_LINK', 'This link has expired or was already used');

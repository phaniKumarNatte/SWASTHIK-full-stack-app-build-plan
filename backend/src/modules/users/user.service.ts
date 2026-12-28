import { AppError } from '../../common/errors/app-error';
import type { AuthContext } from '../../common/http/types';
import type { GoogleIdentityVerifier } from '../../integrations/google';
import type { User, UserLocation, UserPreferences } from '../../database/models';
import type { AuthRepository } from '../auth/auth.repository';
import type { AuthService } from '../auth/auth.service';
import { checkPassword, hashPassword } from '../auth/passwords';
import type { UploadService } from '../uploads/upload.service';
import type { ReferralRepository } from './referral.repository';
import type { UserRepository } from './user.repository';
import type {
  ChangePasswordBody,
  DeleteAccountBody,
  DeviceBody,
  SaveLocationBody,
  UpdateContactBody,
  UpdatePreferencesBody,
  UpdateProfileBody,
} from './user.validation';

interface Dependencies {
  users: UserRepository;
  referrals: ReferralRepository;
  authRepository: AuthRepository;
  auth: AuthService;
  uploads: UploadService;
  google: GoogleIdentityVerifier;
  webUrl: string;
}

export class UserService {
  constructor(private readonly deps: Dependencies) {}

  async me(auth: AuthContext) {
    const user = await this.deps.users.get(auth.userId);
    return {
      id: user.publicId,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      emailVerified: !!user.emailVerifiedAt,
      phoneVerified: !!user.phoneVerifiedAt,
      hasPassword: !!user.passwordHash,
      avatarUrl: this.deps.uploads.url(user.avatarKey),
      referralCode: user.referralCode,
      roles: [...auth.roles],
      permissions: [...auth.permissions],
    };
  }

  async updateProfile(auth: AuthContext, body: UpdateProfileBody) {
    const user = await this.deps.users.get(auth.userId);
    if (body.avatarKey && body.avatarKey !== user.avatarKey) {
      this.deps.uploads.assertOwned(body.avatarKey, auth);
    }
    await user.update(body);
    return this.me(auth);
  }

  async updateContact(auth: AuthContext, body: UpdateContactBody) {
    const user = await this.deps.users.get(auth.userId);
    await this.confirmPassword(user, body.currentPassword);

    const emailChanged = body.email !== undefined && body.email !== user.email;
    const phoneChanged = body.phone !== undefined && body.phone !== user.phone;
    const email = emailChanged ? body.email : user.email;
    const phone = phoneChanged ? body.phone : user.phone;
    if (!email && !phone) throw AppError.badRequest('Keep at least one way to log in');

    await user.update({
      ...(emailChanged && { email: body.email ?? null, emailVerifiedAt: null }),
      ...(phoneChanged && { phone: body.phone ?? null, phoneVerifiedAt: null }),
    });
    if (emailChanged && email) await this.deps.auth.sendVerification(user, 'email');
    if (phoneChanged && phone) await this.deps.auth.sendVerification(user, 'phone');
    return this.me(auth);
  }

  async changePassword(auth: AuthContext, body: ChangePasswordBody) {
    const user = await this.deps.users.get(auth.userId);
    await this.confirmPassword(user, body.currentPassword);
    await user.update({ passwordHash: await hashPassword(body.newPassword) });
    await this.deps.authRepository.revokeSessions(
      { userId: user.id, exceptId: auth.sessionId },
      'password_changed',
    );
  }

  async deleteAccount(auth: AuthContext, body: DeleteAccountBody) {
    const { users, google } = this.deps;
    if (auth.roles.has('super_admin')) {
      throw AppError.conflict('Transfer the super admin role before deleting this account');
    }
    const user = await users.get(auth.userId);
    if (user.passwordHash) {
      await this.confirmPassword(user, body.password);
    } else {
      if (!body.googleIdToken) {
        throw new AppError(403, 'REAUTH_REQUIRED', 'Sign in with Google again to confirm');
      }
      const { subject } = await google.verify(body.googleIdToken);
      if (!(await users.hasIdentity(user.id, subject))) {
        throw AppError.forbidden('That is a different Google account');
      }
    }
    await users.deleteAccount(user.id);
  }

  async preferences(auth: AuthContext) {
    return toPreferences(await this.deps.users.getPreferences(auth.userId));
  }

  async updatePreferences(auth: AuthContext, body: UpdatePreferencesBody) {
    return toPreferences(await this.deps.users.updatePreferences(auth.userId, body));
  }

  async locations(auth: AuthContext) {
    return (await this.deps.users.listLocations(auth.userId)).map(toLocation);
  }

  async saveLocation(auth: AuthContext, { areaSlug, ...body }: SaveLocationBody, id?: string) {
    const area = areaSlug ? await this.deps.users.findArea(areaSlug) : null;
    if (areaSlug && !area) throw AppError.badRequest('Unknown area');
    const result = await this.deps.users.saveLocation(
      auth.userId,
      { ...body, areaId: area?.id ?? null },
      id,
    );
    if (result === 'missing') throw AppError.notFound('Location not found');
    if (result === 'full') throw AppError.conflict('You can save up to 20 locations');
    return this.locations(auth);
  }

  async deleteLocation(auth: AuthContext, id: string) {
    if (!(await this.deps.users.deleteLocation(auth.userId, id))) {
      throw AppError.notFound('Location not found');
    }
  }

  registerDevice(auth: AuthContext, body: DeviceBody) {
    return this.deps.users.registerDevice(auth.userId, auth.sessionId, body);
  }

  async referral(auth: AuthContext) {
    const user = await this.deps.users.get(auth.userId);
    return {
      code: user.referralCode,
      invitedCount: await this.deps.referrals.countInvited(user.id),
      shareUrl: `${this.deps.webUrl}/invite/${user.referralCode}`,
    };
  }

  /** Google-only accounts have no password; their signed-in session is accepted instead. */
  private async confirmPassword(user: User, password: string | undefined) {
    if (!user.passwordHash) return;
    if (!(await checkPassword(user.passwordHash, password ?? ''))) {
      throw new AppError(403, 'WRONG_PASSWORD', 'Your current password is incorrect');
    }
  }
}

const toPreferences = (row: UserPreferences) => ({
  language: row.language,
  notifyFlashDeals: row.notifyFlashDeals,
  notifyMedicalCamps: row.notifyMedicalCamps,
  notifySavedStores: row.notifySavedStores,
});

const toLocation = (row: UserLocation) => ({
  id: row.publicId,
  label: row.label,
  areaSlug: row.area?.slug ?? null,
  latitude: row.latitude,
  longitude: row.longitude,
  isDefault: row.isDefault,
});

import { literal, Op, type Sequelize, type Transaction } from 'sequelize';
import {
  Area,
  Business,
  BusinessOwner,
  Coupon,
  DeviceToken,
  Offer,
  SavedOffer,
  User,
  UserIdentity,
  UserLocation,
  UserPreferences,
} from '../../database/models';
import type { DeviceBody, UpdatePreferencesBody } from './user.validation';

const MAX_SAVED_LOCATIONS = 20;

export class UserRepository {
  constructor(private readonly sequelize: Sequelize) {}

  transaction<T>(work: (tx: Transaction) => Promise<T>) {
    return this.sequelize.transaction(work);
  }

  get(id: number) {
    return User.findByPk(id, { rejectOnEmpty: true });
  }

  async hasIdentity(userId: number, providerUserId: string) {
    return (
      (await UserIdentity.count({ where: { userId, provider: 'google', providerUserId } })) > 0
    );
  }

  getPreferences(userId: number) {
    return UserPreferences.findByPk(userId, { rejectOnEmpty: true });
  }

  async updatePreferences(userId: number, values: UpdatePreferencesBody) {
    await UserPreferences.update(values, { where: { userId } });
    return this.getPreferences(userId);
  }

  listLocations(userId: number) {
    return UserLocation.findAll({
      where: { userId },
      include: [{ association: 'area' }],
      order: [
        ['isDefault', 'DESC'],
        ['label', 'ASC'],
      ],
    });
  }

  findArea(slug: string) {
    return Area.findOne({ where: { slug, isActive: true } });
  }

  /** Keeps exactly one default whenever any location exists. Returns false at the limit. */
  async saveLocation(
    userId: number,
    values: Pick<UserLocation, 'label' | 'areaId' | 'latitude' | 'longitude' | 'isDefault'>,
    publicId?: string,
  ): Promise<'saved' | 'missing' | 'full'> {
    return this.transaction(async (tx) => {
      // Locking the user covers the first location too, when there are no location rows to lock.
      await User.findByPk(userId, { lock: tx.LOCK.UPDATE, transaction: tx });
      const all = await UserLocation.findAll({ where: { userId }, transaction: tx });
      const existing = all.find((location) => location.publicId === publicId);
      if (publicId && !existing) return 'missing';
      if (!publicId && all.length >= MAX_SAVED_LOCATIONS) return 'full';

      const isDefault =
        values.isDefault || existing?.isDefault || !all.some((location) => location.isDefault);
      if (isDefault) {
        await UserLocation.update({ isDefault: false }, { where: { userId }, transaction: tx });
      }
      // `set` could miss the change made above, so write through a query instead.
      if (existing) {
        await UserLocation.update(
          { ...values, isDefault },
          { where: { id: existing.id }, transaction: tx },
        );
      } else {
        await UserLocation.create({ ...values, userId, isDefault }, { transaction: tx });
      }
      return 'saved';
    });
  }

  async deleteLocation(userId: number, publicId: string) {
    return this.transaction(async (tx) => {
      const deleted = await UserLocation.destroy({ where: { userId, publicId }, transaction: tx });
      const remaining = await UserLocation.findAll({
        where: { userId },
        order: [['id', 'ASC']],
        transaction: tx,
      });
      if (remaining[0] && !remaining.some((location) => location.isDefault)) {
        await remaining[0].update({ isDefault: true }, { transaction: tx });
      }
      return deleted > 0;
    });
  }

  /** A device token belongs to whoever signed in on that device last. */
  async registerDevice(userId: number, sessionId: number, { token, platform }: DeviceBody) {
    await DeviceToken.upsert({ userId, sessionId, token, platform });
  }

  /**
   * Hard-deletes the user. Foreign keys remove personal records and detach redeemed coupons,
   * which survive only as anonymous totals for the business.
   */
  async deleteAccount(userId: number) {
    await this.transaction(async (tx) => {
      const owned = await BusinessOwner.findAll({ where: { userId }, transaction: tx });
      for (const { businessId } of owned) {
        const otherOwners = await BusinessOwner.count({
          where: { businessId, userId: { [Op.ne]: userId } },
          transaction: tx,
        });
        if (otherOwners > 0) continue;
        await Offer.update(
          { status: 'paused' },
          { where: { businessId, status: 'active' }, transaction: tx },
        );
        await Business.destroy({ where: { id: businessId }, transaction: tx });
      }
      const saved = await SavedOffer.findAll({ where: { userId }, transaction: tx });
      if (saved.length > 0) {
        await Offer.update(
          { saveCount: literal('GREATEST(save_count, 1) - 1') },
          { where: { id: saved.map((row) => row.offerId) }, transaction: tx, paranoid: false },
        );
      }
      await Coupon.destroy({ where: { userId, status: { [Op.ne]: 'redeemed' } }, transaction: tx });
      await User.destroy({ where: { id: userId }, transaction: tx });
    });
  }
}

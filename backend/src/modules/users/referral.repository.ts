import type { Transaction } from 'sequelize';
import { Referral, User } from '../../database/models';

export class ReferralRepository {
  /** Ignores unknown codes: a mistyped invitation must not block sign-up. */
  async record(code: string, referredId: number, tx: Transaction) {
    const referrer = await User.findOne({ where: { referralCode: code }, transaction: tx });
    if (referrer && referrer.id !== referredId) {
      await Referral.create({ referrerId: referrer.id, referredId }, { transaction: tx });
    }
  }

  countInvited(referrerId: number) {
    return Referral.count({ where: { referrerId } });
  }
}

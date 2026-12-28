import { UniqueConstraintError } from 'sequelize';
import { AppError } from '../../common/errors/app-error';
import type { AuthContext } from '../../common/http/types';
import { byId, toPage } from '../../common/utils/cursor';
import { randomCode } from '../../common/utils/tokens';
import type { Coupon, Offer } from '../../database/models';
import { isLive } from '../offers/offer.mapper';
import type { CouponRepository } from './coupon.repository';
import type { CouponListQuery } from './coupon.validation';

export const QR_PREFIX = 'SWASTHIK:';
const CODE_LENGTH = 10;

export class CouponService {
  constructor(private readonly repository: CouponRepository) {}

  /** Returns the customer's unused coupon for the offer, creating one if they may have another. */
  async reveal(offerId: string, auth: AuthContext) {
    const user = await this.repository.findUser(auth.userId);
    if (!user.emailVerifiedAt && !user.phoneVerifiedAt) {
      throw new AppError(
        403,
        'VERIFICATION_REQUIRED',
        'Verify your mobile number or Gmail ID to unlock coupons',
      );
    }
    for (let attempt = 1; ; attempt += 1) {
      try {
        return await this.issue(offerId, auth.userId);
      } catch (err) {
        // A random code collided with an existing one; vanishingly rare.
        if (!(err instanceof UniqueConstraintError) || attempt === 3) throw err;
      }
    }
  }

  private issue(offerId: string, userId: number) {
    return this.repository.transaction(async (tx) => {
      const offer = await this.repository.lockOffer({ publicId: offerId }, tx);
      if (!offer || offer.status === 'draft') throw AppError.notFound('Offer not found');
      if (!isLive(offer))
        throw new AppError(410, 'OFFER_ENDED', 'This offer is no longer available');

      const coupons = await this.repository.listForOffer(userId, offer.id, tx);
      const unused = coupons.find((coupon) => coupon.status === 'issued');
      if (unused) return toDto(unused, offer);

      if (coupons.length >= offer.perUserLimit) {
        throw AppError.conflict('You have already used this offer');
      }
      if (offer.maxRedemptions !== null && offer.redemptionCount >= offer.maxRedemptions) {
        throw AppError.conflict('All coupons for this offer have been used');
      }
      const coupon = await this.repository.create(
        {
          userId,
          offerId: offer.id,
          sequenceNo: (coupons.at(-1)?.sequenceNo ?? 0) + 1,
          code: randomCode(CODE_LENGTH),
        },
        tx,
      );
      return toDto(coupon, offer);
    });
  }

  async list(auth: AuthContext, query: CouponListQuery) {
    const page = toPage(await this.repository.list(auth.userId, query), query.limit, byId);
    return { ...page, items: page.items.map((coupon) => toDto(coupon, coupon.offer!)) };
  }
}

function toDto(coupon: Coupon, offer: Offer) {
  const status =
    coupon.status === 'redeemed'
      ? ('redeemed' as const)
      : offer.expiresAt <= new Date()
        ? ('expired' as const)
        : ('active' as const);
  return {
    id: coupon.publicId,
    code: coupon.code,
    qrPayload: `${QR_PREFIX}${coupon.code}`,
    status,
    redeemedAt: coupon.redeemedAt?.toISOString() ?? null,
    expiresAt: offer.expiresAt.toISOString(),
    offer: {
      id: offer.publicId,
      title: offer.title,
      discountLabel: offer.discountLabel,
      businessName: offer.business?.name ?? '',
    },
  };
}

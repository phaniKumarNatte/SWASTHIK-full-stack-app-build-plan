import { AppError } from '../../common/errors/app-error';
import type { PageQuery } from '../../common/http/schemas';
import type { AuthContext } from '../../common/http/types';
import { byId, toPage } from '../../common/utils/cursor';
import type { Coupon, CouponRedemption, Offer } from '../../database/models';
import type { Actor, AuditService } from '../admin/audit.service';
import type { BusinessService } from '../businesses/business.service';
import type { CouponRepository } from '../coupons/coupon.repository';
import type { RedemptionRepository } from './redemption.repository';
import type { RedeemBody } from './redemption.validation';

interface Dependencies {
  redemptions: RedemptionRepository;
  coupons: CouponRepository;
  businesses: BusinessService;
  audit: AuditService;
}

export class RedemptionService {
  constructor(private readonly deps: Dependencies) {}

  /** Lets staff see what a coupon is worth before accepting it. Changes nothing. */
  async check(businessId: string, code: string, auth: AuthContext) {
    const business = await this.deps.businesses.requireOwned(businessId, auth);
    const coupon = await this.findCoupon(code, business.id);
    const offer = coupon.offer!;
    return {
      code: coupon.code,
      offerTitle: offer.title,
      discountLabel: offer.discountLabel,
      minBillAmount: offer.minBillAmount,
      terms: offer.terms,
      // First name only: enough to recognise the customer, not enough to identify them.
      customerName: coupon.user?.fullName.split(/\s+/)[0] ?? '',
      problem: findProblem(coupon, offer, offer.business!.status),
    };
  }

  async redeem(businessId: string, { code, billAmount }: RedeemBody, actor: Actor) {
    const { redemptions, coupons, businesses, audit } = this.deps;
    const business = await businesses.requireOwned(businessId, actor.auth);
    const found = await this.findCoupon(code, business.id);

    return coupons.transaction(async (tx) => {
      const offer = await coupons.lockOffer({ id: found.offerId, businessId: business.id }, tx);
      if (!offer) throw AppError.conflict('This offer is no longer available');
      const coupon = await coupons.lockCoupon(found.id, tx);

      const problem = findProblem(coupon, offer, offer.business!.status);
      if (problem) throw new AppError(409, 'COUPON_NOT_VALID', problem);
      if (offer.minBillAmount !== null && billAmount !== null && billAmount < offer.minBillAmount) {
        throw new AppError(
          409,
          'BELOW_MINIMUM',
          `The minimum bill for this offer is ₹${offer.minBillAmount}`,
        );
      }

      const redeemedAt = new Date();
      const redemption = await redemptions.create(
        {
          couponId: coupon.id,
          offerId: offer.id,
          businessId: business.id,
          redeemedBy: actor.auth.userId,
          billAmount,
          redeemedAt,
        },
        tx,
      );
      await coupon.update({ status: 'redeemed', redeemedAt }, { transaction: tx });
      await offer.update({ redemptionCount: offer.redemptionCount + 1 }, { transaction: tx });
      await audit.record(
        actor,
        'coupon.redeem',
        { type: 'coupon', id: coupon.publicId },
        { offerId: offer.publicId },
        tx,
      );
      return toDto(redemption, coupon, offer, business.name);
    });
  }

  async listOwned(businessId: string, query: PageQuery, auth: AuthContext) {
    const business = await this.deps.businesses.requireOwned(businessId, auth);
    return this.page(query, business.id);
  }

  listAll(query: PageQuery) {
    return this.page(query);
  }

  private async page(query: PageQuery, businessId?: number) {
    const page = toPage(await this.deps.redemptions.list(query, businessId), query.limit, byId);
    return {
      ...page,
      items: page.items.map((row) => toDto(row, row.coupon!, row.offer!, row.business!.name)),
    };
  }

  /** Another shop's coupon looks the same as a wrong code. */
  private async findCoupon(code: string, businessId: number) {
    const coupon = await this.deps.coupons.findByCode(code);
    if (coupon?.offer?.businessId !== businessId) {
      throw AppError.notFound('This coupon does not belong to your business');
    }
    return coupon;
  }
}

function findProblem(coupon: Coupon, offer: Offer, businessStatus: string): string | null {
  const now = new Date();
  if (coupon.status === 'redeemed') return 'This coupon has already been used';
  if (coupon.status === 'void' || !coupon.userId) return 'This coupon is no longer valid';
  if (businessStatus !== 'approved') return 'This business is not active on Swasthik';
  if (offer.deletedAt) return 'This offer has been removed';
  if (offer.expiresAt <= now) return 'This offer has expired';
  if (offer.startsAt > now) return 'This offer has not started yet';
  if (offer.status !== 'active') return 'This offer is paused';
  if (offer.maxRedemptions !== null && offer.redemptionCount >= offer.maxRedemptions) {
    return 'This offer has reached its redemption limit';
  }
  return null;
}

const toDto = (row: CouponRedemption, coupon: Coupon, offer: Offer, businessName: string) => ({
  id: row.publicId,
  code: coupon.code,
  offerTitle: offer.title,
  discountLabel: offer.discountLabel,
  businessName,
  billAmount: row.billAmount,
  redeemedAt: row.redeemedAt.toISOString(),
});

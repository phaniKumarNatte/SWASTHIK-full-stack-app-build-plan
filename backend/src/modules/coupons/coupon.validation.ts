import { z } from 'zod';
import { pageOf, pageQuery, timestamp } from '../../common/http/schemas';

export const couponDto = z
  .object({
    id: z.string(),
    code: z.string(),
    /** Text to encode in the QR code shown at the counter. */
    qrPayload: z.string(),
    status: z.enum(['active', 'redeemed', 'expired']),
    redeemedAt: timestamp.nullable(),
    expiresAt: timestamp,
    offer: z.object({
      id: z.string(),
      title: z.string(),
      discountLabel: z.string(),
      businessName: z.string(),
    }),
  })
  .meta({ id: 'Coupon' });

export const couponPage = pageOf(couponDto, 'CouponPage');

export const couponListQuery = pageQuery.extend({
  status: z.enum(['active', 'redeemed', 'expired']).optional(),
});
export type CouponListQuery = z.output<typeof couponListQuery>;

import { z } from 'zod';
import { pageOf, pageQuery, timestamp } from '../../common/http/schemas';

/** Accepts a typed code or the full text scanned from the QR code. */
const code = z
  .string()
  .max(40)
  .transform((value) =>
    value
      .trim()
      .toUpperCase()
      .replace(/^SWASTHIK:/, '')
      .replace(/[\s-]/g, ''),
  )
  .pipe(z.string().regex(/^[0-9A-Z]{6,16}$/, 'Enter a valid coupon code'));

export const checkCouponBody = z.object({ code });
export type CheckCouponBody = z.output<typeof checkCouponBody>;

export const redeemBody = z.object({
  code,
  billAmount: z.number().positive().max(99_999_999).multipleOf(0.01).nullable().default(null),
});
export type RedeemBody = z.output<typeof redeemBody>;

export const couponCheckDto = z
  .object({
    code: z.string(),
    offerTitle: z.string(),
    discountLabel: z.string(),
    minBillAmount: z.number().nullable(),
    terms: z.array(z.string()),
    customerName: z.string(),
    /** Why the coupon cannot be used, or null when it can. */
    problem: z.string().nullable(),
  })
  .meta({ id: 'CouponCheck' });

export const redemptionDto = z
  .object({
    id: z.string(),
    code: z.string(),
    offerTitle: z.string(),
    discountLabel: z.string(),
    businessName: z.string(),
    billAmount: z.number().nullable(),
    redeemedAt: timestamp,
  })
  .meta({ id: 'Redemption' });

export const redemptionPage = pageOf(redemptionDto, 'RedemptionPage');
export const redemptionQuery = pageQuery;

import { ApiRouter } from '../../common/http/api-router';
import { idParams } from '../../common/http/schemas';
import type { RateLimiter } from '../../common/middleware/rate-limit';
import type { RedemptionController } from './redemption.controller';
import * as v from './redemption.validation';

export function redemptionRoutes(c: RedemptionController, limiter: RateLimiter): ApiRouter {
  const api = new ApiRouter('Redemptions');
  const access = 'business.operate' as const;
  // Generous for a busy counter, far too slow for guessing codes.
  const before = [limiter({ name: 'redeem', windowMs: 60_000, max: 60 })];
  api.post('/business/businesses/:id/coupons/check', {
    summary: 'Look up a coupon without using it',
    access,
    params: idParams,
    body: v.checkCouponBody,
    response: v.couponCheckDto,
    before,
    handler: c.check,
  });
  api.post('/business/businesses/:id/coupons/redeem', {
    summary: 'Redeem a coupon',
    access,
    params: idParams,
    body: v.redeemBody,
    response: v.redemptionDto,
    status: 201,
    before,
    handler: c.redeem,
  });
  api.get('/business/businesses/:id/redemptions', {
    summary: 'Coupons redeemed at my business',
    access,
    params: idParams,
    query: v.redemptionQuery,
    response: v.redemptionPage,
    handler: c.listOwned,
  });
  api.get('/admin/redemptions', {
    summary: 'All coupon redemptions',
    access: 'redemptions.view',
    query: v.redemptionQuery,
    response: v.redemptionPage,
    handler: c.listAll,
  });
  return api;
}

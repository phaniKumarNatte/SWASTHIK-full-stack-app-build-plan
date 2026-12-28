import { ApiRouter } from '../../common/http/api-router';
import { idParams } from '../../common/http/schemas';
import type { RateLimiter } from '../../common/middleware/rate-limit';
import type { CouponController } from './coupon.controller';
import { couponDto, couponListQuery, couponPage } from './coupon.validation';

export function couponRoutes(c: CouponController, limiter: RateLimiter): ApiRouter {
  const api = new ApiRouter('Coupons');
  api.post('/offers/:id/coupon', {
    summary: 'Reveal my coupon code for an offer',
    access: 'user',
    params: idParams,
    response: couponDto,
    before: [limiter({ name: 'coupon-reveal', windowMs: 60_000, max: 30 })],
    handler: c.reveal,
  });
  api.get('/coupons', {
    summary: 'My coupons',
    access: 'user',
    query: couponListQuery,
    response: couponPage,
    handler: c.list,
  });
  return api;
}

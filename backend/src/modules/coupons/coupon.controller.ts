import type { IdParams } from '../../common/http/schemas';
import type { UserRequest } from '../../common/http/types';
import type { CouponService } from './coupon.service';
import type { CouponListQuery } from './coupon.validation';

export class CouponController {
  constructor(private readonly service: CouponService) {}

  reveal = ({ auth, params }: UserRequest<unknown, unknown, IdParams>) =>
    this.service.reveal(params.id, auth);
  list = ({ auth, query }: UserRequest<unknown, CouponListQuery>) => this.service.list(auth, query);
}

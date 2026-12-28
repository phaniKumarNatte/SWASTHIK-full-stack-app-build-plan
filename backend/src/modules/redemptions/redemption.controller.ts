import type { IdParams, PageQuery } from '../../common/http/schemas';
import type { UserRequest } from '../../common/http/types';
import type { RedemptionService } from './redemption.service';
import type { CheckCouponBody, RedeemBody } from './redemption.validation';

export class RedemptionController {
  constructor(private readonly service: RedemptionService) {}

  check = ({ auth, body, params }: UserRequest<CheckCouponBody, unknown, IdParams>) =>
    this.service.check(params.id, body.code, auth);
  redeem = ({ auth, meta, body, params }: UserRequest<RedeemBody, unknown, IdParams>) =>
    this.service.redeem(params.id, body, { auth, meta });
  listOwned = ({ auth, params, query }: UserRequest<unknown, PageQuery, IdParams>) =>
    this.service.listOwned(params.id, query, auth);
  listAll = ({ query }: UserRequest<unknown, PageQuery>) => this.service.listAll(query);
}

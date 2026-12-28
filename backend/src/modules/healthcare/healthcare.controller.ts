import type { IdParams, PageQuery } from '../../common/http/schemas';
import type { GuestRequest, UserRequest } from '../../common/http/types';
import type { OriginQuery } from '../businesses/business.validation';
import type { HealthcareService } from './healthcare.service';
import type { HealthcareBody, HealthcareQuery } from './healthcare.validation';

export class HealthcareController {
  constructor(private readonly service: HealthcareService) {}

  list = ({ query }: GuestRequest<unknown, HealthcareQuery>) => this.service.list(query);
  detail = ({ params, query }: GuestRequest<unknown, OriginQuery, IdParams>) =>
    this.service.detail(params.id, query);
  listAll = ({ query }: UserRequest<unknown, PageQuery>) => this.service.listAll(query);
  create = ({ auth, meta, body }: UserRequest<HealthcareBody>) =>
    this.service.create({ auth, meta }, body);
  update = ({ auth, meta, body, params }: UserRequest<HealthcareBody, unknown, IdParams>) =>
    this.service.update(params.id, { auth, meta }, body);
  remove = ({ auth, meta, params }: UserRequest<unknown, unknown, IdParams>) =>
    this.service.remove(params.id, { auth, meta });
}

import type { IdParams } from '../../common/http/schemas';
import type { GuestRequest, UserRequest } from '../../common/http/types';
import type { OriginQuery } from '../businesses/business.validation';
import type { OfferService } from './offer.service';
import type {
  AdminOfferQuery,
  ManagedOfferQuery,
  OfferBody,
  OfferListQuery,
  OfferStatusBody,
} from './offer.validation';

export class OfferController {
  constructor(private readonly service: OfferService) {}

  list = ({ auth, query }: GuestRequest<unknown, OfferListQuery>) =>
    this.service.list(query, auth?.userId);
  detail = ({ auth, params, query }: GuestRequest<unknown, OriginQuery, IdParams>) =>
    this.service.detail(params.id, query, auth?.userId);

  listOwned = ({ auth, params, query }: UserRequest<unknown, ManagedOfferQuery, IdParams>) =>
    this.service.listOwned(params.id, query, auth);
  getOwned = ({ auth, params }: UserRequest<unknown, unknown, IdParams>) =>
    this.service.getOwned(params.id, auth);
  create = ({ auth, meta, body, params }: UserRequest<OfferBody, unknown, IdParams>) =>
    this.service.create(params.id, { auth, meta }, body);
  update = ({ auth, meta, body, params }: UserRequest<OfferBody, unknown, IdParams>) =>
    this.service.update(params.id, { auth, meta }, body);
  setStatus = ({ auth, meta, body, params }: UserRequest<OfferStatusBody, unknown, IdParams>) =>
    this.service.setStatus(params.id, { auth, meta }, body);
  remove = ({ auth, meta, params }: UserRequest<unknown, unknown, IdParams>) =>
    this.service.remove(params.id, { auth, meta });

  listForAdmin = ({ query }: UserRequest<unknown, AdminOfferQuery>) =>
    this.service.listForAdmin(query);
  moderate = ({ auth, meta, body, params }: UserRequest<OfferStatusBody, unknown, IdParams>) =>
    this.service.moderate(params.id, { auth, meta }, body);
  removeAsAdmin = ({ auth, meta, params }: UserRequest<unknown, unknown, IdParams>) =>
    this.service.removeAsAdmin(params.id, { auth, meta });
}

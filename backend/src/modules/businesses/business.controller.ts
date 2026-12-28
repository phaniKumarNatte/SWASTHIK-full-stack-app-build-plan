import type { IdParams } from '../../common/http/schemas';
import type { GuestRequest, UserRequest } from '../../common/http/types';
import type { BusinessService } from './business.service';
import type {
  AddImageBody,
  AdminBusinessQuery,
  BusinessListQuery,
  CreateBusinessBody,
  HoursBody,
  ImageParams,
  OriginQuery,
  ReviewBody,
  UpdateBusinessBody,
} from './business.validation';

export class BusinessController {
  constructor(private readonly service: BusinessService) {}

  list = ({ auth, query }: GuestRequest<unknown, BusinessListQuery>) =>
    this.service.list(query, auth?.userId);
  detail = ({ auth, params, query }: GuestRequest<unknown, OriginQuery, IdParams>) =>
    this.service.detail(params.id, query, auth?.userId);

  listOwned = ({ auth }: UserRequest) => this.service.listOwned(auth);
  getOwned = ({ auth, params }: UserRequest<unknown, unknown, IdParams>) =>
    this.service.getOwned(params.id, auth);
  register = ({ auth, meta, body }: UserRequest<CreateBusinessBody>) =>
    this.service.register({ auth, meta }, body);
  update = ({ auth, meta, body, params }: UserRequest<UpdateBusinessBody, unknown, IdParams>) =>
    this.service.update(params.id, { auth, meta }, body);
  setHours = ({ auth, body, params }: UserRequest<HoursBody, unknown, IdParams>) =>
    this.service.setHours(params.id, auth, body);
  addImage = ({ auth, body, params }: UserRequest<AddImageBody, unknown, IdParams>) =>
    this.service.addImage(params.id, auth, body.imageKey);
  removeImage = ({ auth, params }: UserRequest<unknown, unknown, ImageParams>) =>
    this.service.removeImage(params.id, auth, params.imageId);
  stats = ({ auth, params }: UserRequest<unknown, unknown, IdParams>) =>
    this.service.stats(params.id, auth);

  listForAdmin = ({ query }: UserRequest<unknown, AdminBusinessQuery>) =>
    this.service.listForAdmin(query);
  review = ({ auth, meta, body, params }: UserRequest<ReviewBody, unknown, IdParams>) =>
    this.service.review(params.id, { auth, meta }, body);
}

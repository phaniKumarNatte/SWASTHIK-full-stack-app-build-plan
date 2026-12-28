import type { IdParams } from '../../common/http/schemas';
import type { UserRequest } from '../../common/http/types';
import type { BannerService } from './banner.service';
import type { BannerBody } from './banner.validation';

export class BannerController {
  constructor(private readonly service: BannerService) {}

  list = () => this.service.list();
  listAll = () => this.service.listAll();
  create = ({ auth, meta, body }: UserRequest<BannerBody>) =>
    this.service.create({ auth, meta }, body);
  update = ({ auth, meta, body, params }: UserRequest<BannerBody, unknown, IdParams>) =>
    this.service.update(params.id, { auth, meta }, body);
  remove = ({ auth, meta, params }: UserRequest<unknown, unknown, IdParams>) =>
    this.service.remove(params.id, { auth, meta });
}

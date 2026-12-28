import type { IdParams, PageQuery } from '../../common/http/schemas';
import type { UserRequest } from '../../common/http/types';
import type { EnquiryService } from './enquiry.service';
import type { CreateEnquiryBody, ReplyBody } from './enquiry.validation';

export class EnquiryController {
  constructor(private readonly service: EnquiryService) {}

  create = ({ auth, body }: UserRequest<CreateEnquiryBody>) => this.service.create(auth, body);
  listMine = ({ auth, query }: UserRequest<unknown, PageQuery>) =>
    this.service.listMine(auth, query);
  listForBusiness = ({ auth, params, query }: UserRequest<unknown, PageQuery, IdParams>) =>
    this.service.listForBusiness(params.id, query, auth);
  reply = ({ auth, body, params }: UserRequest<ReplyBody, unknown, IdParams>) =>
    this.service.reply(params.id, body.reply, auth);
}

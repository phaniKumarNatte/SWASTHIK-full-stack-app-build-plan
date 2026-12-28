import type { IdParams, PageQuery } from '../../common/http/schemas';
import type { UserRequest } from '../../common/http/types';
import type { NotificationService } from './notification.service';
import type { BroadcastBody } from './notification.validation';

export class NotificationController {
  constructor(private readonly service: NotificationService) {}

  list = ({ auth, query }: UserRequest<unknown, PageQuery>) => this.service.list(auth, query);
  unread = ({ auth }: UserRequest) => this.service.unread(auth);
  read = ({ auth, params }: UserRequest<unknown, unknown, IdParams>) =>
    this.service.markRead(auth, params.id);
  readAll = ({ auth }: UserRequest) => this.service.markRead(auth);
  broadcast = ({ auth, meta, body }: UserRequest<BroadcastBody>) =>
    this.service.broadcast({ auth, meta }, body);
}

import type { IdParams } from '../../common/http/schemas';
import type { UserRequest } from '../../common/http/types';
import type { SavedService } from './saved.service';
import type { SavedQuery } from './saved.validation';

type ById = UserRequest<unknown, unknown, IdParams>;

export class SavedController {
  constructor(private readonly service: SavedService) {}

  listOffers = ({ auth, query }: UserRequest<unknown, SavedQuery>) =>
    this.service.listOffers(auth, query);
  listBusinesses = ({ auth, query }: UserRequest<unknown, SavedQuery>) =>
    this.service.listBusinesses(auth, query);
  saveOffer = ({ auth, params }: ById) => this.service.saveOffer(auth, params.id);
  removeOffer = ({ auth, params }: ById) => this.service.removeOffer(auth, params.id);
  saveBusiness = ({ auth, params }: ById) => this.service.saveBusiness(auth, params.id);
  removeBusiness = ({ auth, params }: ById) => this.service.removeBusiness(auth, params.id);
}

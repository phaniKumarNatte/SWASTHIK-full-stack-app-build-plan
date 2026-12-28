import { AppError } from '../../common/errors/app-error';
import type { AuthContext } from '../../common/http/types';
import { type CursorValue, toPage } from '../../common/utils/cursor';
import { distanceMetres } from '../../database/spatial';
import type { BusinessMapper } from '../businesses/business.mapper';
import type { BusinessRepository } from '../businesses/business.repository';
import type { BusinessService } from '../businesses/business.service';
import type { OfferMapper } from '../offers/offer.mapper';
import type { OfferRepository } from '../offers/offer.repository';
import type { SavedRepository } from './saved.repository';
import type { SavedQuery } from './saved.validation';

interface Dependencies {
  repository: SavedRepository;
  offers: OfferRepository;
  offerMapper: OfferMapper;
  businesses: BusinessRepository;
  businessService: BusinessService;
  businessMapper: BusinessMapper;
}

const cursorOf = (row: { id: number; savedAt: number }): CursorValue => [row.savedAt, row.id];

export class SavedService {
  constructor(private readonly deps: Dependencies) {}

  async listOffers(auth: AuthContext, query: SavedQuery) {
    const saved = await this.deps.repository.listOffers(auth.userId, query);
    const page = toPage(saved, query.limit, cursorOf);
    const rows = await this.deps.offers.findManyById(page.items.map((row) => row.id));
    return {
      items: rows.map((row) =>
        this.deps.offerMapper.summary(row, {
          distance: distanceMetres(query, row.business!),
          isSaved: true,
        }),
      ),
      nextCursor: page.nextCursor,
    };
  }

  async listBusinesses(auth: AuthContext, query: SavedQuery) {
    const saved = await this.deps.repository.listBusinesses(auth.userId, query);
    const page = toPage(saved, query.limit, cursorOf);
    const rows = await this.deps.businesses.findManyById(page.items.map((row) => row.id));
    return {
      items: rows.map((row) =>
        this.deps.businessMapper.summary(row, {
          distance: distanceMetres(query, row),
          isSaved: true,
        }),
      ),
      nextCursor: page.nextCursor,
    };
  }

  async saveOffer(auth: AuthContext, id: string) {
    const offer = await this.deps.offers.findByPublicId(id);
    if (!offer || offer.status === 'draft') throw AppError.notFound('Offer not found');
    await this.deps.repository.saveOffer(auth.userId, offer.id);
  }

  async removeOffer(auth: AuthContext, id: string) {
    const offer = await this.deps.offers.findByPublicId(id);
    if (offer) await this.deps.repository.removeOffer(auth.userId, offer.id);
  }

  async saveBusiness(auth: AuthContext, id: string) {
    const business = await this.deps.businessService.requireApproved(id);
    await this.deps.repository.saveBusiness(auth.userId, business.id);
  }

  async removeBusiness(auth: AuthContext, id: string) {
    const business = await this.deps.businesses.findByPublicId(id);
    if (business) await this.deps.repository.removeBusiness(auth.userId, business.id);
  }
}

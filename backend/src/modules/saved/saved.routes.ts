import { ApiRouter } from '../../common/http/api-router';
import { idParams } from '../../common/http/schemas';
import { businessPage } from '../businesses/business.validation';
import { offerPage } from '../offers/offer.validation';
import type { SavedController } from './saved.controller';
import { savedQuery } from './saved.validation';

export function savedRoutes(c: SavedController): ApiRouter {
  const api = new ApiRouter('Saved');
  const access = 'user' as const;
  const params = idParams;
  api.get('/saved/offers', {
    summary: 'Offers I saved',
    access,
    query: savedQuery,
    response: offerPage,
    handler: c.listOffers,
  });
  api.put('/saved/offers/:id', { summary: 'Save an offer', access, params, handler: c.saveOffer });
  api.delete('/saved/offers/:id', {
    summary: 'Remove a saved offer',
    access,
    params,
    handler: c.removeOffer,
  });
  api.get('/saved/businesses', {
    summary: 'Businesses I saved',
    access,
    query: savedQuery,
    response: businessPage,
    handler: c.listBusinesses,
  });
  api.put('/saved/businesses/:id', {
    summary: 'Save a business',
    access,
    params,
    handler: c.saveBusiness,
  });
  api.delete('/saved/businesses/:id', {
    summary: 'Remove a saved business',
    access,
    params,
    handler: c.removeBusiness,
  });
  return api;
}

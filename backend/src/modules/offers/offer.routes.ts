import { ApiRouter } from '../../common/http/api-router';
import { idParams } from '../../common/http/schemas';
import { originQuery } from '../businesses/business.validation';
import type { OfferController } from './offer.controller';
import * as v from './offer.validation';

export function offerRoutes(c: OfferController): ApiRouter {
  const api = new ApiRouter('Offers');
  const params = idParams;
  api.get('/offers', {
    summary: 'Browse live offers',
    access: 'optional',
    query: v.offerListQuery,
    response: v.offerPage,
    handler: c.list,
  });
  api.get('/offers/:id', {
    summary: 'Offer details',
    access: 'optional',
    params,
    query: originQuery,
    response: v.offerDetailDto,
    handler: c.detail,
  });

  const owner = 'business.operate' as const;
  api.get('/business/businesses/:id/offers', {
    summary: 'Offers of one of my businesses',
    access: owner,
    params,
    query: v.managedOfferQuery,
    response: v.managedOfferPage,
    handler: c.listOwned,
  });
  api.post('/business/businesses/:id/offers', {
    summary: 'Create a draft offer',
    access: owner,
    params,
    body: v.offerBody,
    response: v.managedOfferDto,
    status: 201,
    handler: c.create,
  });
  api.get('/business/offers/:id', {
    summary: 'One of my offers',
    access: owner,
    params,
    response: v.managedOfferDto,
    handler: c.getOwned,
  });
  api.put('/business/offers/:id', {
    summary: 'Edit an offer',
    access: owner,
    params,
    body: v.offerBody,
    response: v.managedOfferDto,
    handler: c.update,
  });
  api.post('/business/offers/:id/status', {
    summary: 'Activate or pause an offer',
    access: owner,
    params,
    body: v.offerStatusBody,
    response: v.managedOfferDto,
    handler: c.setStatus,
  });
  api.delete('/business/offers/:id', {
    summary: 'Delete an offer',
    access: owner,
    params,
    handler: c.remove,
  });

  const moderator = 'offers.moderate' as const;
  api.get('/admin/offers', {
    summary: 'All offers',
    access: moderator,
    query: v.adminOfferQuery,
    response: v.managedOfferPage,
    handler: c.listForAdmin,
  });
  api.post('/admin/offers/:id/status', {
    summary: 'Activate or pause any offer',
    access: moderator,
    params,
    body: v.offerStatusBody,
    response: v.managedOfferDto,
    handler: c.moderate,
  });
  api.delete('/admin/offers/:id', {
    summary: 'Remove any offer',
    access: moderator,
    params,
    handler: c.removeAsAdmin,
  });
  return api;
}

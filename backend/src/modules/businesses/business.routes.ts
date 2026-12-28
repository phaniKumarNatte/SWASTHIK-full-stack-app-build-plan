import { z } from 'zod';
import { ApiRouter } from '../../common/http/api-router';
import { idParams } from '../../common/http/schemas';
import type { BusinessController } from './business.controller';
import * as v from './business.validation';

export function businessRoutes(c: BusinessController): ApiRouter {
  const api = new ApiRouter('Businesses');
  api.get('/businesses', {
    summary: 'Browse approved businesses',
    access: 'optional',
    query: v.businessListQuery,
    response: v.businessPage,
    handler: c.list,
  });
  api.get('/businesses/:id', {
    summary: 'Business details',
    access: 'optional',
    params: idParams,
    query: v.originQuery,
    response: v.businessDetailDto,
    handler: c.detail,
  });

  const owner = 'business.operate' as const;
  const base = '/business/businesses';
  api.post(base, {
    summary: 'Register a business for approval',
    access: 'user',
    body: v.createBusinessBody,
    response: v.managedBusinessDto,
    status: 201,
    handler: c.register,
  });
  api.get(base, {
    summary: 'Businesses I own',
    access: 'user',
    response: z.array(v.managedBusinessDto),
    handler: c.listOwned,
  });
  api.get(`${base}/:id`, {
    summary: 'One of my businesses',
    access: owner,
    params: idParams,
    response: v.managedBusinessDto,
    handler: c.getOwned,
  });
  api.patch(`${base}/:id`, {
    summary: 'Update my business profile',
    access: owner,
    params: idParams,
    body: v.updateBusinessBody,
    response: v.managedBusinessDto,
    handler: c.update,
  });
  api.put(`${base}/:id/hours`, {
    summary: 'Replace opening hours',
    access: owner,
    params: idParams,
    body: v.hoursBody,
    response: v.managedBusinessDto,
    handler: c.setHours,
  });
  api.post(`${base}/:id/images`, {
    summary: 'Add an uploaded photo',
    access: owner,
    params: idParams,
    body: v.addImageBody,
    response: v.managedBusinessDto,
    status: 201,
    handler: c.addImage,
  });
  api.delete(`${base}/:id/images/:imageId`, {
    summary: 'Remove a photo',
    access: owner,
    params: v.imageParams,
    handler: c.removeImage,
  });
  api.get(`${base}/:id/stats`, {
    summary: 'Totals and the last 30 days of redemptions',
    access: owner,
    params: idParams,
    response: v.businessStatsDto,
    handler: c.stats,
  });

  const reviewer = 'businesses.review' as const;
  api.get('/admin/businesses', {
    summary: 'All businesses',
    access: reviewer,
    query: v.adminBusinessQuery,
    response: v.managedBusinessPage,
    handler: c.listForAdmin,
  });
  api.post('/admin/businesses/:id/review', {
    summary: 'Approve, reject or suspend a business',
    access: reviewer,
    params: idParams,
    body: v.reviewBody,
    response: v.managedBusinessDto,
    handler: c.review,
  });
  return api;
}

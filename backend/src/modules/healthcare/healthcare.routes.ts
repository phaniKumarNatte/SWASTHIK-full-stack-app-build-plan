import { ApiRouter } from '../../common/http/api-router';
import { idParams, pageQuery } from '../../common/http/schemas';
import { originQuery } from '../businesses/business.validation';
import type { HealthcareController } from './healthcare.controller';
import * as v from './healthcare.validation';

export function healthcareRoutes(c: HealthcareController): ApiRouter {
  const api = new ApiRouter('Healthcare');
  const access = 'healthcare.manage' as const;
  api.get('/healthcare-events', {
    summary: 'Upcoming medical camps and OP schedules',
    access: 'public',
    query: v.healthcareQuery,
    response: v.healthcarePage,
    handler: c.list,
  });
  api.get('/healthcare-events/:id', {
    summary: 'Healthcare event details',
    access: 'public',
    params: idParams,
    query: originQuery,
    response: v.healthcareEventDto,
    handler: c.detail,
  });
  api.get('/admin/healthcare-events', {
    summary: 'All healthcare events',
    access,
    query: pageQuery,
    response: v.healthcarePage,
    handler: c.listAll,
  });
  api.post('/admin/healthcare-events', {
    summary: 'Create a healthcare event',
    access,
    body: v.healthcareBody,
    response: v.healthcareEventDto,
    status: 201,
    handler: c.create,
  });
  api.put('/admin/healthcare-events/:id', {
    summary: 'Edit a healthcare event',
    access,
    params: idParams,
    body: v.healthcareBody,
    response: v.healthcareEventDto,
    handler: c.update,
  });
  api.delete('/admin/healthcare-events/:id', {
    summary: 'Delete a healthcare event',
    access,
    params: idParams,
    handler: c.remove,
  });
  return api;
}

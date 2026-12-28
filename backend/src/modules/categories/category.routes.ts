import { z } from 'zod';
import { ApiRouter } from '../../common/http/api-router';
import type { CategoryController } from './category.controller';
import * as v from './category.validation';

export function categoryRoutes(c: CategoryController): ApiRouter {
  const api = new ApiRouter('Categories');
  const access = 'categories.manage' as const;
  api.get('/categories', {
    summary: 'Active categories',
    access: 'public',
    response: z.array(v.categoryDto),
    handler: c.list,
  });
  api.get('/admin/categories', {
    summary: 'All categories',
    access,
    response: z.array(v.categoryDto),
    handler: c.listAll,
  });
  api.post('/admin/categories', {
    summary: 'Create a category',
    access,
    body: v.createCategoryBody,
    status: 201,
    handler: c.create,
  });
  api.patch('/admin/categories/:slug', {
    summary: 'Update a category',
    access,
    params: v.slugParams,
    body: v.updateCategoryBody,
    handler: c.update,
  });
  api.delete('/admin/categories/:slug', {
    summary: 'Delete an unused category',
    access,
    params: v.slugParams,
    handler: c.remove,
  });
  return api;
}

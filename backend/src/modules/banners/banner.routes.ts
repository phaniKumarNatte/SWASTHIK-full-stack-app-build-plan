import { z } from 'zod';
import { ApiRouter } from '../../common/http/api-router';
import { idParams } from '../../common/http/schemas';
import type { BannerController } from './banner.controller';
import { bannerBody, bannerDto } from './banner.validation';

export function bannerRoutes(c: BannerController): ApiRouter {
  const api = new ApiRouter('Banners');
  const access = 'banners.manage' as const;
  api.get('/banners', {
    summary: 'Banners for the home screen carousel',
    access: 'public',
    response: z.array(bannerDto),
    handler: c.list,
  });
  api.get('/admin/banners', {
    summary: 'All banners',
    access,
    response: z.array(bannerDto),
    handler: c.listAll,
  });
  api.post('/admin/banners', {
    summary: 'Create a banner',
    access,
    body: bannerBody,
    status: 201,
    handler: c.create,
  });
  api.put('/admin/banners/:id', {
    summary: 'Edit a banner',
    access,
    params: idParams,
    body: bannerBody,
    handler: c.update,
  });
  api.delete('/admin/banners/:id', {
    summary: 'Delete a banner',
    access,
    params: idParams,
    handler: c.remove,
  });
  return api;
}

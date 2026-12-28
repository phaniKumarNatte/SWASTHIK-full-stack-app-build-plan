import { z } from 'zod';
import { ApiRouter } from '../../common/http/api-router';
import type { RateLimiter } from '../../common/middleware/rate-limit';
import type { LocationController } from './location.controller';
import { areaDto, geocodeDto, geocodeQuery } from './location.validation';

export function locationRoutes(c: LocationController, limiter: RateLimiter): ApiRouter {
  const api = new ApiRouter('Locations');
  api.get('/areas', {
    summary: 'Cities and areas that can be selected',
    access: 'public',
    response: z.array(areaDto),
    handler: c.areas,
  });
  api.get('/geocode', {
    summary: 'Find the coordinates of an address',
    access: 'user',
    query: geocodeQuery,
    response: geocodeDto,
    before: [limiter({ name: 'geocode', windowMs: 60 * 60_000, max: 60 })],
    handler: c.geocode,
  });
  return api;
}

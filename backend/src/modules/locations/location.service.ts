import { AppError } from '../../common/errors/app-error';
import type { Cache } from '../../common/utils/cache';
import type { Geocoder } from '../../integrations/google';
import type { LocationRepository } from './location.repository';

export class LocationService {
  constructor(
    private readonly repository: LocationRepository,
    private readonly cache: Cache,
    private readonly geocoder: Geocoder,
  ) {}

  areas() {
    return this.cache.remember('areas', 600, async () =>
      (await this.repository.listAreas()).map(({ slug, name, state, latitude, longitude }) => ({
        slug,
        name,
        state,
        latitude,
        longitude,
      })),
    );
  }

  async requireArea(slug: string) {
    const area = await this.repository.findArea(slug);
    if (!area) throw AppError.badRequest('Unknown area');
    return area;
  }

  async geocode(address: string) {
    const result = await this.geocoder.find(address);
    if (!result) throw AppError.notFound('That address could not be found');
    return result;
  }
}

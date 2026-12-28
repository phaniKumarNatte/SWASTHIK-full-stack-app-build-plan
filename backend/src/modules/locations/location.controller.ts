import type { UserRequest } from '../../common/http/types';
import type { LocationService } from './location.service';
import type { GeocodeQuery } from './location.validation';

export class LocationController {
  constructor(private readonly service: LocationService) {}

  areas = () => this.service.areas();
  geocode = ({ query }: UserRequest<unknown, GeocodeQuery>) => this.service.geocode(query.address);
}

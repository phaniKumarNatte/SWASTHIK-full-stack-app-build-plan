import { z } from 'zod';

export const areaDto = z
  .object({
    slug: z.string(),
    name: z.string(),
    state: z.string(),
    latitude: z.number(),
    longitude: z.number(),
  })
  .meta({ id: 'Area' });

export const geocodeQuery = z.object({ address: z.string().trim().min(3).max(255) });
export type GeocodeQuery = z.output<typeof geocodeQuery>;

export const geocodeDto = z
  .object({ formattedAddress: z.string(), latitude: z.number(), longitude: z.number() })
  .meta({ id: 'GeocodeResult' });

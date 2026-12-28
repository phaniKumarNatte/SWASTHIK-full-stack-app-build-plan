import { OAuth2Client } from 'google-auth-library';
import { z } from 'zod';
import { AppError } from '../common/errors/app-error';
import type { Env } from '../config/env';
import type { Coordinates } from '../database/spatial';

export interface GoogleProfile {
  subject: string;
  email: string;
  name: string;
}

export interface GoogleIdentityVerifier {
  verify(idToken: string): Promise<GoogleProfile>;
}

export function createGoogleVerifier(env: Env): GoogleIdentityVerifier {
  const client = new OAuth2Client();
  return {
    async verify(idToken) {
      if (env.GOOGLE_CLIENT_IDS.length === 0) {
        throw new AppError(503, 'NOT_CONFIGURED', 'Google Sign-In is not available yet');
      }
      const payload = await client
        .verifyIdToken({ idToken, audience: env.GOOGLE_CLIENT_IDS })
        .then((ticket) => ticket.getPayload())
        .catch(() => undefined);
      if (!payload?.email || !payload.email_verified) {
        throw AppError.unauthorized('Google could not verify this account');
      }
      return {
        subject: payload.sub,
        email: payload.email.toLowerCase(),
        name: payload.name ?? payload.email,
      };
    },
  };
}

export interface Geocoder {
  find(address: string): Promise<(Coordinates & { formattedAddress: string }) | null>;
}

const geocodeResponse = z.object({
  status: z.string(),
  results: z.array(
    z.object({
      formatted_address: z.string(),
      geometry: z.object({ location: z.object({ lat: z.number(), lng: z.number() }) }),
    }),
  ),
});

export function createGeocoder(env: Env): Geocoder {
  return {
    async find(address) {
      if (!env.GOOGLE_MAPS_API_KEY) {
        throw new AppError(
          503,
          'NOT_CONFIGURED',
          'Address lookup is not available. Enter the coordinates manually.',
        );
      }
      const url = new URL('https://maps.googleapis.com/maps/api/geocode/json');
      url.search = new URLSearchParams({
        address,
        region: 'in',
        key: env.GOOGLE_MAPS_API_KEY,
      }).toString();
      const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
      const { status, results } = geocodeResponse.parse(await response.json());
      if (status !== 'OK' && status !== 'ZERO_RESULTS') {
        throw new Error(`Geocoding failed: ${status}`);
      }
      const [match] = results;
      return match
        ? {
            formattedAddress: match.formatted_address,
            latitude: match.geometry.location.lat,
            longitude: match.geometry.location.lng,
          }
        : null;
    },
  };
}

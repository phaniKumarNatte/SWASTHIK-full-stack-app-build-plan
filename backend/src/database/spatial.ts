export interface Coordinates {
  latitude: number;
  longitude: number;
}

const EARTH_RADIUS_M = 6_370_986; // The radius MySQL's ST_Distance_Sphere uses.
const BOX_PADDING = 1.01; // The box must never cut into the exact circle.

/** WKT polygon (longitude first) enclosing every point within radiusM of the centre. */
export function boundingBoxWkt({ latitude, longitude }: Coordinates, radiusM: number): string {
  const angular = (radiusM * BOX_PADDING) / EARTH_RADIUS_M;
  const latDelta = (angular * 180) / Math.PI;
  const lngDelta = latDelta / Math.max(Math.cos((latitude * Math.PI) / 180), 0.01);
  const south = Math.max(latitude - latDelta, -90);
  const north = Math.min(latitude + latDelta, 90);
  const west = Math.max(longitude - lngDelta, -180);
  const east = Math.min(longitude + lngDelta, 180);
  return `POLYGON((${west} ${south},${east} ${south},${east} ${north},${west} ${north},${west} ${south}))`;
}

/** Fixed SQL fragments for radius searches; all values are bound through `replacements`. */
export const nearbySql = {
  /** Index-assisted prefilter. */
  withinBox: (column: string) =>
    `MBRContains(ST_GeomFromText(:boxWkt, 4326, 'axis-order=long-lat'), ${column})`,
  /** Exact distance in metres. */
  distance: (column: string) =>
    `ST_Distance_Sphere(${column}, ST_SRID(POINT(:longitude, :latitude), 4326))`,
};

export function nearbyReplacements(origin: Coordinates, radiusM: number) {
  return { ...origin, radiusM, boxWkt: boundingBoxWkt(origin, radiusM) };
}

/** Straight-line distance, matching ST_Distance_Sphere. Null when the origin is unknown. */
export function distanceMetres(
  origin: { latitude?: number | undefined; longitude?: number | undefined },
  target: Coordinates,
): number | null {
  if (origin.latitude === undefined || origin.longitude === undefined) return null;
  const rad = Math.PI / 180;
  const a =
    Math.sin(((target.latitude - origin.latitude) * rad) / 2) ** 2 +
    Math.cos(origin.latitude * rad) *
      Math.cos(target.latitude * rad) *
      Math.sin(((target.longitude - origin.longitude) * rad) / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(a)));
}

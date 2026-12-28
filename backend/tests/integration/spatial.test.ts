import { QueryTypes, type Sequelize } from 'sequelize';
import { Area, Business, Category } from '../../src/database/models';
import { createSequelize } from '../../src/database/sequelize';
import { nearbyReplacements, nearbySql } from '../../src/database/spatial';
import { businessValues, createCatalog } from './fixtures';

const CENTRE = { latitude: 17.0005, longitude: 81.804 };
const RADIUS_M = 5000;

/** Independent distance calculation used to check MySQL's answer. */
function haversine(latitude: number, longitude: number) {
  const rad = Math.PI / 180;
  const a =
    Math.sin(((latitude - CENTRE.latitude) * rad) / 2) ** 2 +
    Math.cos(CENTRE.latitude * rad) *
      Math.cos(latitude * rad) *
      Math.sin(((longitude - CENTRE.longitude) * rad) / 2) ** 2;
  return 2 * 6_370_986 * Math.asin(Math.sqrt(a));
}

describe('nearby search', () => {
  let sequelize: Sequelize;
  let catalog: { categoryId: number; areaId: number };

  beforeAll(async () => {
    sequelize = createSequelize();
    catalog = await createCatalog();
    // A 50 x 40 grid covering roughly 110 km x 85 km around the centre.
    const grid = Array.from({ length: 2000 }, (_, i) =>
      businessValues(
        catalog,
        Number((16.5 + (i % 50) * 0.02).toFixed(6)),
        Number((81.4 + Math.floor(i / 50) * 0.02).toFixed(6)),
      ),
    );
    await Business.bulkCreate(grid);
    await sequelize.query('ANALYZE TABLE businesses');
  }, 30_000);

  afterAll(async () => {
    await Business.destroy({ where: { categoryId: catalog.categoryId }, force: true });
    await Category.destroy({ where: { id: catalog.categoryId }, force: true });
    await Area.destroy({ where: { id: catalog.areaId } });
    await sequelize.close();
  });

  const sql = `SELECT id, latitude, longitude, ${nearbySql.distance('location')} AS distance
    FROM businesses
    WHERE ${nearbySql.withinBox('location')} AND category_id = :categoryId
    HAVING distance <= :radiusM ORDER BY distance`;
  const replacements = () => ({
    ...nearbyReplacements(CENTRE, RADIUS_M),
    categoryId: catalog.categoryId,
  });

  it('finds exactly the businesses inside the radius, nearest first', async () => {
    const found = await sequelize.query<{
      id: number;
      latitude: number;
      longitude: number;
      distance: number;
    }>(sql, { type: QueryTypes.SELECT, replacements: replacements() });
    const all = await Business.findAll({ where: { categoryId: catalog.categoryId } });
    const expected = all.filter((b) => haversine(b.latitude, b.longitude) <= RADIUS_M);

    expect(expected.length).toBeGreaterThan(5);
    expect(new Set(found.map((row) => row.id))).toEqual(new Set(expected.map((b) => b.id)));
    for (const row of found) {
      expect(Math.abs(row.distance - haversine(row.latitude, row.longitude))).toBeLessThan(1);
    }
    const distances = found.map((row) => row.distance);
    expect(distances).toEqual([...distances].sort((a, b) => a - b));
  });

  it('can be served by the spatial index', async () => {
    const plan = await sequelize.query<{ possible_keys: string | null; key: string | null }>(
      `EXPLAIN FORMAT=TRADITIONAL SELECT id FROM businesses WHERE ${nearbySql.withinBox('location')}`,
      { type: QueryTypes.SELECT, replacements: replacements() },
    );
    expect(plan[0]?.key).toBe('sx_businesses_location');
  });
});

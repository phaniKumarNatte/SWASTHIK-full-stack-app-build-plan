import { randomUUID } from 'node:crypto';
import { Area, Business, Category, Offer, User } from '../../src/database/models';

const token = () => randomUUID().replaceAll('-', '').slice(0, 10);

export async function createCatalog() {
  const slug = `test-${token()}`;
  const [category, area] = await Promise.all([
    Category.create({ slug, name: 'Test', icon: 'store' }),
    Area.create({ slug, name: 'Test', state: 'Test', latitude: 17.0005, longitude: 81.804 }),
  ]);
  return { categoryId: category.id, areaId: area.id };
}

export function businessValues(
  catalog: { categoryId: number; areaId: number },
  latitude: number,
  longitude: number,
) {
  return {
    ...catalog,
    name: 'Test business',
    phone: '+910000000000',
    address: 'Test street',
    pincode: '533101',
    latitude,
    longitude,
    status: 'approved' as const,
  };
}

export const createUser = () =>
  User.create({ fullName: 'Test', email: `${token()}@example.test`, referralCode: token() });

export const createOffer = (business: Business) =>
  Offer.create({
    businessId: business.id,
    categoryId: business.categoryId,
    title: 'Test offer',
    description: 'Test',
    discountType: 'percentage',
    discountValue: 50,
    discountLabel: '50% OFF',
    terms: ['One per user'],
    status: 'active',
    startsAt: new Date(Date.now() - 60_000),
    expiresAt: new Date(Date.now() + 3_600_000),
  });

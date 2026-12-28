import { env } from '../config/env';
import { randomCode } from '../common/utils/tokens';
import {
  Area,
  Banner,
  BusinessHours,
  Category,
  HealthcareEvent,
  Offer,
  UserLocation,
} from '../database/models';
import { createSequelize } from '../database/sequelize';
import { AuthRepository } from '../modules/auth/auth.repository';
import { hashPassword } from '../modules/auth/passwords';
import { BusinessRepository } from '../modules/businesses/business.repository';

// Fictional data for local development only.
const PASSWORD = 'Demo@12345';
const DAY = 86_400_000;
const inDays = (days: number) => new Date(Date.now() + days * DAY);

const USERS = [
  { email: 'customer@swasthik.test', fullName: 'Demo Customer', role: null },
  { email: 'owner@swasthik.test', fullName: 'Demo Owner', role: 'business_owner' },
  { email: 'admin@swasthik.test', fullName: 'Demo Admin', role: 'admin' },
  { email: 'superadmin@swasthik.test', fullName: 'Demo Super Admin', role: 'super_admin' },
] as const;

type OfferSeed = [
  title: string,
  discountType: 'percentage' | 'flat' | 'other',
  value: number | null,
  label: string,
  minBill: number | null,
  endsInDays: number,
];

const BUSINESSES: [
  name: string,
  category: string,
  area: string,
  latitude: number,
  longitude: number,
  address: string,
  offers: OfferSeed[],
][] = [
  [
    'Godavari Pizza House',
    'restaurants',
    'rajahmundry',
    17.0051,
    81.7832,
    'Main Road, near Clock Tower',
    [
      ['Up to 50% off on all pizzas', 'percentage', 50, '50% OFF', 299, 12],
      ['Buy one garlic bread, get one free', 'other', null, 'BUY 1 GET 1', null, 1],
    ],
  ],
  [
    'Konaseema Ruchulu',
    'restaurants',
    'rajahmundry',
    17.0102,
    81.8045,
    'Danavaipeta, 4th Lane',
    [['Flat 100 off on family thali', 'flat', 100, '₹100 OFF', 499, 20]],
  ],
  [
    'Trendline Fashions',
    'fashion',
    'rajahmundry',
    16.9989,
    81.7936,
    'Devi Chowk',
    [['Flat 40% off on new arrivals', 'percentage', 40, '40% OFF', null, 9]],
  ],
  [
    'Swarna Kala Jewellers',
    'jewellery',
    'rajahmundry',
    17.0007,
    81.7799,
    'Kotagummam Centre',
    [['25% off making charges', 'percentage', 25, '25% OFF', null, 30]],
  ],
  [
    'Bright Digital Store',
    'electronics',
    'rajahmundry',
    16.9921,
    81.8011,
    'AV Apparao Road',
    [['Flat 2,000 off on LED TVs', 'flat', 2000, '₹2,000 OFF', 15000, 2]],
  ],
  [
    'Fresh Basket Supermarket',
    'supermarkets',
    'kakinada',
    16.9604,
    82.2381,
    'Cinema Road',
    [['10% off on monthly groceries', 'percentage', 10, '10% OFF', 1500, 15]],
  ],
  [
    'Coastal Fitness Club',
    'fitness',
    'kakinada',
    16.9731,
    82.2405,
    'Bhanugudi Junction',
    [['First month at half price', 'percentage', 50, '50% OFF', null, 25]],
  ],
  [
    'QuickFix Mobile Care',
    'repair-services',
    'kakinada',
    16.9668,
    82.2292,
    'Main Road, Jagannaickpur',
    [['Free screen guard with every repair', 'other', null, 'FREE GIFT', null, 7]],
  ],
];

async function main() {
  if (env.NODE_ENV === 'production') throw new Error('Demo data must never reach production');
  const sequelize = createSequelize();
  const auth = new AuthRepository(sequelize);
  const businesses = new BusinessRepository(sequelize);
  try {
    if (await auth.findByIdentifier({ kind: 'email', value: USERS[0].email })) {
      console.log('Demo data is already present.');
      return;
    }
    const passwordHash = await hashPassword(PASSWORD);
    const categories = new Map((await Category.findAll()).map((row) => [row.slug, row.id]));
    const areas = new Map((await Area.findAll()).map((row) => [row.slug, row]));
    const idOf = (slug: string) => {
      const id = categories.get(slug);
      if (!id) throw new Error('Run "npm run db:seed:reference" first');
      return id;
    };
    const areaOf = (slug: string) => {
      const area = areas.get(slug);
      if (!area) throw new Error('Run "npm run db:seed:reference" first');
      return area;
    };

    await sequelize.transaction(async (transaction) => {
      const users = new Map<string, number>();
      for (const { email, fullName, role } of USERS) {
        const user = await auth.createUser(
          {
            email,
            fullName,
            passwordHash,
            emailVerifiedAt: new Date(),
            referralCode: randomCode(8),
          },
          transaction,
        );
        if (role) await auth.grantRole(user.id, role, transaction);
        users.set(email, user.id);
      }
      const home = areaOf('rajahmundry');
      await UserLocation.create(
        {
          userId: users.get(USERS[0].email)!,
          areaId: home.id,
          label: 'Home',
          latitude: home.latitude,
          longitude: home.longitude,
          isDefault: true,
        },
        { transaction },
      );

      for (const [name, category, area, latitude, longitude, address, offers] of BUSINESSES) {
        const business = await businesses.create(
          {
            name,
            categoryId: idOf(category),
            areaId: areaOf(area).id,
            description: `${name} is a fictional business for testing.`,
            phone: '+910000000000',
            address,
            pincode: area === 'kakinada' ? '533001' : '533101',
            latitude,
            longitude,
            status: 'approved',
          },
          users.get('owner@swasthik.test')!,
          transaction,
        );
        await BusinessHours.bulkCreate(
          [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
            businessId: business.id,
            dayOfWeek,
            opensAt: '09:30',
            closesAt: '22:00',
          })),
          { transaction },
        );
        await Offer.bulkCreate(
          offers.map(
            ([title, discountType, discountValue, discountLabel, minBillAmount, ends]) => ({
              businessId: business.id,
              categoryId: business.categoryId,
              title,
              description: `${title} at ${name}. Show your Swasthik coupon at the counter before billing.`,
              discountType,
              discountValue,
              discountLabel,
              minBillAmount,
              appliesDineIn: category === 'restaurants',
              appliesTakeaway: category === 'restaurants',
              appliesInStore: category !== 'restaurants',
              terms: ['Not valid with other offers', 'One use per customer'],
              status: 'active' as const,
              startsAt: inDays(-1),
              expiresAt: inDays(ends),
            }),
          ),
          { transaction },
        );
      }

      await HealthcareEvent.bulkCreate(
        [
          {
            title: 'Free Eye Checkup Camp',
            organizerName: 'Lotus Demo Hospital',
            area: 'rajahmundry',
            days: 4,
            eventType: 'medical_camp' as const,
            isFree: true,
            doctorName: null,
          },
          {
            title: 'Diabetes Screening Camp',
            organizerName: 'Sunrise Demo Clinic',
            area: 'kakinada',
            days: 8,
            eventType: 'medical_camp' as const,
            isFree: true,
            doctorName: null,
          },
          {
            title: 'Cardiology OP',
            organizerName: 'Riverside Demo Hospital',
            area: 'rajahmundry',
            days: 2,
            eventType: 'op_schedule' as const,
            isFree: false,
            doctorName: 'Dr. Demo',
          },
        ].map(({ area, days, ...event }) => ({
          ...event,
          areaId: areaOf(area).id,
          latitude: areaOf(area).latitude,
          longitude: areaOf(area).longitude,
          description: 'A fictional event for testing.',
          address: `Community Hall, ${areaOf(area).name}`,
          status: 'published' as const,
          startsAt: inDays(days),
          endsAt: new Date(inDays(days).getTime() + 6 * 3_600_000),
        })),
        { transaction },
      );
      await Banner.bulkCreate(
        [
          {
            title: 'MEGA SALE',
            subtitle: 'Up to 60% off',
            categoryId: idOf('shopping'),
            sortOrder: 1,
          },
          {
            title: 'FOOD FEST',
            subtitle: 'Up to 50% off near you',
            categoryId: idOf('restaurants'),
            sortOrder: 2,
          },
        ],
        { transaction },
      );
    });
    console.log(`Demo accounts (password ${PASSWORD}):`);
    for (const { email } of USERS) console.log(`  ${email}`);
  } finally {
    await sequelize.close();
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});

import { randomUUID } from 'node:crypto';
import type { Sequelize } from 'sequelize';
import {
  Area,
  Business,
  Category,
  Coupon,
  CouponRedemption,
  Offer,
  SavedOffer,
  User,
} from '../../src/database/models';
import { createSequelize } from '../../src/database/sequelize';
import { businessValues, createCatalog, createOffer, createUser } from './fixtures';

const code = () => randomUUID().slice(0, 12);

describe('database safeguards', () => {
  let sequelize: Sequelize;
  let catalog: { categoryId: number; areaId: number };
  let business: Business;
  let offer: Offer;

  beforeAll(async () => {
    sequelize = createSequelize();
    catalog = await createCatalog();
    business = await Business.create(businessValues(catalog, 17, 81.8));
    offer = await createOffer(business);
  });

  afterAll(async () => {
    await CouponRedemption.destroy({ where: { offerId: offer.id } });
    await Coupon.destroy({ where: { offerId: offer.id } });
    await Offer.destroy({ where: { id: offer.id }, force: true });
    await Business.destroy({ where: { id: business.id }, force: true });
    await Category.destroy({ where: { id: catalog.categoryId }, force: true });
    await Area.destroy({ where: { id: catalog.areaId } });
    await sequelize.close();
  });

  it('accepts only one of several simultaneous redemptions of a coupon', async () => {
    const user = await createUser();
    const coupon = await Coupon.create({ offerId: offer.id, userId: user.id, code: code() });
    const attempts = await Promise.allSettled(
      Array.from({ length: 5 }, () =>
        CouponRedemption.create({
          couponId: coupon.id,
          offerId: offer.id,
          businessId: business.id,
          redeemedAt: new Date(),
        }),
      ),
    );
    expect(attempts.filter((a) => a.status === 'fulfilled')).toHaveLength(1);
    await user.destroy();
  });

  it('erases personal data with the account but keeps anonymous redemption totals', async () => {
    const user = await createUser();
    const coupon = await Coupon.create({
      offerId: offer.id,
      userId: user.id,
      code: code(),
      status: 'redeemed',
      redeemedAt: new Date(),
    });
    await SavedOffer.create({ userId: user.id, offerId: offer.id });
    await user.destroy();

    expect(await User.findByPk(user.id)).toBeNull();
    expect(await SavedOffer.count({ where: { userId: user.id } })).toBe(0);
    await coupon.reload();
    expect(coupon.userId).toBeNull();
  });

  it.each([
    ['a discount above 100%', { discountValue: 101 }],
    ['a percentage discount without a value', { discountValue: null }],
    ['an expiry before the start', { expiresAt: new Date(0) }],
    ['more redemptions than allowed', { maxRedemptions: 1, redemptionCount: 2 }],
  ])('rejects %s', async (_name, change) => {
    await expect(Offer.update(change, { where: { id: offer.id } })).rejects.toThrow(/ck_offers/);
  });

  it('rejects a user with no way to sign in', async () => {
    await expect(User.create({ fullName: 'X', referralCode: code() })).rejects.toThrow(
      /ck_users_contact/,
    );
  });
});

import type request from 'supertest';
import { createHarness, createLiveOffer, createShop, type Harness } from './harness';

let h: Harness;
beforeAll(async () => {
  h = await createHarness();
});
afterAll(() => h.close());

describe('coupons', () => {
  const code = (res: request.Response) => (res.body as { code: string }).code;

  it('requires a verified contact, then always returns the same unused code', async () => {
    const shop = await createShop(h);
    const offerId = await createLiveOffer(shop);
    const unverified = await h.register({ verified: false });
    const blocked = await unverified.api.post(`/offers/${offerId}/coupon`).expect(403);
    expect(blocked.body).toMatchObject({ error: { code: 'VERIFICATION_REQUIRED' } });

    const customer = await h.register();
    const reveals = await Promise.all(
      Array.from({ length: 5 }, () => customer.api.post(`/offers/${offerId}/coupon`).expect(200)),
    );
    expect(new Set(reveals.map(code)).size).toBe(1);
    await h.as().post(`/offers/${offerId}/coupon`).expect(401);
  });

  it('accepts exactly one of many simultaneous redemptions', async () => {
    const shop = await createShop(h);
    const offerId = await createLiveOffer(shop);
    const customer = await h.register();
    const coupon = code(await customer.api.post(`/offers/${offerId}/coupon`));
    const redeem = () =>
      shop.owner.api
        .post(`/business/businesses/${shop.businessId}/coupons/redeem`)
        .send({ code: `SWASTHIK:${coupon}` });
    const statuses = (await Promise.all(Array.from({ length: 8 }, redeem))).map((r) => r.status);
    expect(statuses.filter((s) => s === 201)).toHaveLength(1);
    expect(statuses.filter((s) => s === 409)).toHaveLength(7);

    await customer.api.post(`/offers/${offerId}/coupon`).expect(409);
    const stats = await shop.owner.api.get(`/business/businesses/${shop.businessId}/stats`);
    expect(stats.body).toMatchObject({ redemptions: 1, couponsIssued: 1, activeOffers: 1 });
  });

  it('never exceeds the redemption limit when different coupons race', async () => {
    const shop = await createShop(h);
    const offerId = await createLiveOffer(shop, { maxRedemptions: 2 });
    const codes: string[] = [];
    for (let i = 0; i < 4; i += 1) {
      const customer = await h.register();
      codes.push(code(await customer.api.post(`/offers/${offerId}/coupon`)));
    }
    const results = await Promise.all(
      codes.map((value) =>
        shop.owner.api
          .post(`/business/businesses/${shop.businessId}/coupons/redeem`)
          .send({ code: value }),
      ),
    );
    expect(results.filter((r) => r.status === 201)).toHaveLength(2);
  });

  it("refuses expired offers, paused offers, small bills and other shops' coupons", async () => {
    const [shop, other] = [await createShop(h), await createShop(h)];
    const offerId = await createLiveOffer(shop, { minBillAmount: 500 });
    const customer = await h.register();
    const coupon = code(await customer.api.post(`/offers/${offerId}/coupon`));
    const redeem = (target: typeof shop, body: object = {}) =>
      target.owner.api
        .post(`/business/businesses/${target.businessId}/coupons/redeem`)
        .send({ code: coupon, ...body });

    await redeem(other).expect(404);
    await redeem(shop, { billAmount: 499.99 }).expect(409);
    await shop.owner.api.post(`/business/offers/${offerId}/status`).send({ status: 'paused' });
    await redeem(shop, { billAmount: 900 }).expect(409);
    await shop.owner.api.post(`/business/offers/${offerId}/status`).send({ status: 'active' });
    await h.sequelize.query(
      'UPDATE offers SET expires_at = UTC_TIMESTAMP(3) - INTERVAL 1 SECOND WHERE public_id = ?',
      { replacements: [offerId] },
    );
    const late = await redeem(shop, { billAmount: 900 }).expect(409);
    expect(late.body).toMatchObject({ error: { message: 'This offer has expired' } });
  });
});

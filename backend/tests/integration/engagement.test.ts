import type request from 'supertest';
import { createHarness, createLiveOffer, createShop, type Harness } from './harness';

let h: Harness;
beforeAll(async () => {
  h = await createHarness();
});
afterAll(() => h.close());

interface OfferItem {
  id: string;
}
const items = (res: request.Response) => (res.body as { items: OfferItem[] }).items;

describe('saving and notifications', () => {
  it('counts each save once and lists saved offers', async () => {
    const shop = await createShop(h);
    const offerId = await createLiveOffer(shop);
    const customer = await h.register();
    await Promise.all([1, 2, 3].map(() => customer.api.put(`/saved/offers/${offerId}`)));
    const managed = () => shop.owner.api.get(`/business/offers/${offerId}`);
    expect((await managed()).body).toMatchObject({ saveCount: 1 });
    expect(items(await customer.api.get('/saved/offers')).map((o) => o.id)).toEqual([offerId]);
    await customer.api.delete(`/saved/offers/${offerId}`).expect(204);
    await customer.api.delete(`/saved/offers/${offerId}`).expect(204);
    expect((await managed()).body).toMatchObject({ saveCount: 0 });
  });

  it('tells savers and nearby customers once, respecting their settings', async () => {
    const at = { latitude: 9.9, longitude: 76.3 };
    const shop = await createShop(h, at);
    const near = async () => {
      const user = await h.register();
      await user.api
        .post('/me/locations')
        .send({ label: 'Home', ...at })
        .expect(201);
      return user;
    };
    const [saver, neighbour, muted, distant] = [
      await near(),
      await near(),
      await near(),
      await h.register(),
    ];
    await saver.api.put(`/saved/businesses/${shop.businessId}`).expect(204);
    await muted.api.patch('/me/preferences').send({ notifyFlashDeals: false }).expect(200);
    await neighbour.api
      .put('/me/device')
      .send({ token: `device-${neighbour.email}`, platform: 'android' })
      .expect(204);

    const offerId = await createLiveOffer(shop);
    await h.runJobs();
    await shop.owner.api.post(`/business/offers/${offerId}/status`).send({ status: 'paused' });
    await shop.owner.api.post(`/business/offers/${offerId}/status`).send({ status: 'active' });
    await h.runJobs();

    const types = async (user: typeof saver) =>
      ((await user.api.get('/notifications')).body as { items: { type: string }[] }).items.map(
        (n) => n.type,
      );
    expect(await types(saver)).toEqual(['saved_store_update']);
    expect(await types(neighbour)).toEqual(['new_deal']);
    expect(await types(muted)).toEqual([]);
    expect(await types(distant)).toEqual([]);
    const pushed = h.pushes.filter((p) => p.token === `device-${neighbour.email}`);
    expect(pushed[0]?.data).toMatchObject({ screen: 'offer', id: offerId });

    await neighbour.api.post('/notifications/read-all').expect(204);
    await neighbour.api.get('/notifications/unread-count').expect(200, { count: 0 });
  });

  it('reminds savers a day before an offer ends', async () => {
    const shop = await createShop(h);
    const offerId = await createLiveOffer(shop, {
      expiresAt: new Date(Date.now() + 10 * 3_600_000).toISOString(),
    });
    const customer = await h.register();
    await customer.api.put(`/saved/offers/${offerId}`);
    for (let run = 0; run < 2; run += 1) {
      await h.process('remind-expiring', {});
      await h.runJobs();
    }
    const res = await customer.api.get('/notifications');
    expect((res.body as { items: { type: string }[] }).items.map((n) => n.type)).toEqual([
      'offer_expiring',
    ]);
  });

  it('counts views in the background', async () => {
    const shop = await createShop(h);
    const offerId = await createLiveOffer(shop);
    await h.as().get(`/offers/${offerId}`).expect(200);
    await h.as().get(`/offers/${offerId}`).expect(200);
    await h.process('flush-views', {});
    const managed = await shop.owner.api.get(`/business/offers/${offerId}`);
    expect(managed.body).toMatchObject({ viewCount: 2 });
  });
});

import {
  API,
  createHarness,
  createLiveOffer,
  createShop,
  type Harness,
  offerBody,
  PASSWORD,
} from './harness';
import request from 'supertest';

let h: Harness;
beforeAll(async () => {
  h = await createHarness();
});
afterAll(() => h.close());

interface OfferItem {
  id: string;
  title: string;
  distanceKm: number | null;
  status: string;
}
const items = (res: request.Response) => (res.body as { items: OfferItem[] }).items;

describe('business onboarding', () => {
  it('keeps offers private until the business is approved', async () => {
    const owner = await h.register();
    await owner.api.get('/business/businesses').expect(200, []);
    const created = await owner.api.post('/business/businesses').send({
      name: 'Pending Shop',
      categorySlug: 'fashion',
      areaSlug: 'rajahmundry',
      phone: '9876543210',
      address: '2 Test Street',
      pincode: '533101',
      latitude: 17,
      longitude: 81.8,
    });
    const { id, status } = created.body as { id: string; status: string };
    expect(status).toBe('pending');
    const offer = await owner.api.post(`/business/businesses/${id}/offers`).send(offerBody());
    const offerId = (offer.body as { id: string }).id;
    await owner.api
      .post(`/business/offers/${offerId}/status`)
      .send({ status: 'active' })
      .expect(409);
    await h.as().get(`/offers/${offerId}`).expect(404);
    await h.as().get(`/businesses/${id}`).expect(404);
  });

  it("hides one owner's business from another", async () => {
    const [mine, theirs] = [await createShop(h), await createShop(h)];
    const offerId = await createLiveOffer(theirs);
    await mine.owner.api.get(`/business/businesses/${theirs.businessId}`).expect(404);
    await mine.owner.api.put(`/business/offers/${offerId}`).send(offerBody()).expect(404);
    await mine.owner.api.get(`/business/businesses/${theirs.businessId}/stats`).expect(404);
  });
});

describe('browsing offers', () => {
  it('filters by distance, category, text and expiry', async () => {
    // Far from every other fixture, so results are predictable.
    const at = { latitude: 12.5, longitude: 77.5 };
    const near = await createShop(h, { ...at, name: 'Zephyrine Outfitters' });
    const far = await createShop(h, { latitude: 12.95, longitude: 77.5 });
    const nearOffer = await createLiveOffer(near);
    const soonOffer = await createLiveOffer(near, {
      title: 'Closing down bargain',
      expiresAt: new Date(Date.now() + 3_600_000).toISOString(),
    });
    const farOffer = await createLiveOffer(far);
    const list = (query: object) => h.as().get('/offers').query(query).expect(200);

    const nearby = items(await list({ filter: 'nearby', radiusKm: 10, ...at }));
    expect(new Set(nearby.map((o) => o.id))).toEqual(new Set([nearOffer, soonOffer]));
    expect(nearby[0]?.distanceKm).toBe(0);

    const wide = items(await list({ filter: 'nearby', radiusKm: 60, ...at }));
    expect(wide.at(-1)).toMatchObject({ id: farOffer, distanceKm: 50 });

    const soon = items(await list({ filter: 'ending_soon', radiusKm: 10, ...at }));
    expect(soon.map((o) => [o.id, o.status])).toEqual([[soonOffer, 'ending_soon']]);

    // "shopping" is the parent of "fashion".
    expect(items(await list({ category: 'shopping', radiusKm: 10, ...at }))).toHaveLength(2);
    expect(items(await list({ category: 'restaurants', radiusKm: 10, ...at }))).toHaveLength(0);

    expect(items(await list({ q: 'zephyr' }))).toHaveLength(2);
    expect(items(await list({ q: 'bargain zzzz%' }))).toHaveLength(0);
    expect(items(await list({ q: '"+-*(' })).length).toBeGreaterThan(0);
    await h.as().get('/offers').query({ filter: 'nearby' }).expect(400);
  });

  it.each(['all', 'nearby', 'popular'])(
    'pages through "%s" without gaps or repeats',
    async (filter) => {
      const at = { latitude: 20 + filter.length, longitude: 70 };
      const shop = await createShop(h, at);
      const created = new Set<string>();
      for (let i = 0; i < 5; i += 1)
        created.add(await createLiveOffer(shop, { title: `Offer ${i}` }));
      const seen: string[] = [];
      let cursor: string | null = null;
      do {
        const res: request.Response = await h
          .as()
          .get('/offers')
          .query({
            filter,
            ...at,
            businessId: shop.businessId,
            limit: 2,
            ...(cursor && { cursor }),
          })
          .expect(200);
        seen.push(...items(res).map((o) => o.id));
        cursor = (res.body as { nextCursor: string | null }).nextCursor;
      } while (cursor);
      expect(seen).toHaveLength(5);
      expect(new Set(seen)).toEqual(created);
    },
  );

  it('stops listing paused, scheduled and expired offers', async () => {
    const shop = await createShop(h);
    const paused = await createLiveOffer(shop);
    await shop.owner.api.post(`/business/offers/${paused}/status`).send({ status: 'paused' });
    const scheduled = await createLiveOffer(shop, {
      startsAt: new Date(Date.now() + 86_400_000).toISOString(),
    });
    const expired = await createLiveOffer(shop);
    await h.sequelize.query(
      'UPDATE offers SET expires_at = UTC_TIMESTAMP(3) - INTERVAL 1 SECOND WHERE public_id = ?',
      { replacements: [expired] },
    );
    const res = await h.as().get('/offers').query({ businessId: shop.businessId });
    expect(items(res)).toHaveLength(0);
    await h.as().get(`/offers/${scheduled}`).expect(404);

    await h.process('expire-offers', {});
    const managed = await shop.owner.api
      .get(`/business/businesses/${shop.businessId}/offers`)
      .query({ status: 'expired' });
    expect(items(managed).map((o) => o.id)).toEqual([expired]);
  });
});

describe('uploads', () => {
  const png = Buffer.from('89504e470d0a1a0a0000000d', 'hex');

  it('accepts the approved image only and lets only its uploader attach it', async () => {
    const [user, thief] = [await h.register(), await h.register()];
    const ticket = async () =>
      (
        await user.api
          .post('/uploads')
          .send({ contentType: 'image/png', size: png.length })
          .expect(201)
      ).body as { key: string; uploadUrl: string };
    const put = (url: string, body: Buffer) =>
      request(h.app).put(new URL(url).pathname).set('Content-Type', 'image/png').send(body);

    const { key, uploadUrl } = await ticket();
    await put(uploadUrl, Buffer.from('<script></script>'.slice(0, 12))).expect(400);
    await put(uploadUrl, png).expect(200);
    await request(h.app).get(`/local-storage/${key}`).expect(200).expect('Content-Type', /png/);
    await thief.api.patch('/me').send({ avatarKey: key }).expect(400);
    const me = await user.api.patch('/me').send({ avatarKey: key }).expect(200);
    expect((me.body as { avatarUrl: string }).avatarUrl).toContain(key);
  });
});

describe('closing a business account', () => {
  it('takes the shop offline when its only owner leaves', async () => {
    const shop = await createShop(h);
    const offerId = await createLiveOffer(shop);
    await shop.owner.api.post('/me/delete').send({ password: PASSWORD }).expect(204);
    await h.as().get(`/offers/${offerId}`).expect(404);
    await h.as().get(`/businesses/${shop.businessId}`).expect(404);
  });
});

it('publishes an OpenAPI document covering the API', async () => {
  const res = await request(h.app).get('/openapi.json').expect(200);
  const { paths } = res.body as { paths: Record<string, object> };
  expect(Object.keys(paths).length).toBeGreaterThan(50);
  expect(paths['/offers/{id}/coupon']).toHaveProperty('post');
  await request(h.app).get(`${API}/nope`).expect(404);
});

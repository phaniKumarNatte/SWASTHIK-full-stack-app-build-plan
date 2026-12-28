import { describe, expect, it } from 'vitest';
import { type OfferValues, offerValues, toOfferBody, validateOffer } from './offer-form';

const NOW = Date.parse('2026-12-28T20:00:00Z');
const valid: OfferValues = {
  ...offerValues(undefined, 'food', NOW),
  title: 'Half price pizza',
  description: 'Fifty percent off on all pizzas',
  discountValue: '50',
  expiresAt: '2027-01-31T23:59',
};

describe('offer form', () => {
  it('starts a new offer now, in Indian time', () => {
    expect(valid.startsAt).toBe('2026-12-29T01:30');
  });

  it('accepts a valid offer and sends UTC times', () => {
    expect(validateOffer(valid)).toEqual({});
    expect(toOfferBody({ ...valid, terms: ' Dine-in only \n\nOne per bill' })).toMatchObject({
      startsAt: '2026-12-28T20:00:00.000Z',
      expiresAt: '2027-01-31T18:29:00.000Z',
      discountValue: 50,
      minBillAmount: null,
      maxRedemptions: null,
      perUserLimit: 1,
      terms: ['Dine-in only', 'One per bill'],
    });
  });

  it.each<[Partial<OfferValues>, string]>([
    [{ title: ' a ' }, 'title'],
    [{ description: 'short' }, 'description'],
    [{ discountValue: '' }, 'discountValue'],
    [{ discountValue: '101' }, 'discountValue'],
    [{ discountValue: '0' }, 'discountValue'],
    [{ discountType: 'other', discountLabel: '' }, 'discountLabel'],
    [{ appliesInStore: false }, 'appliesInStore'],
    [{ expiresAt: '' }, 'expiresAt'],
    [{ expiresAt: valid.startsAt }, 'expiresAt'],
    [{ maxRedemptions: '1.5' }, 'maxRedemptions'],
    [{ perUserLimit: '0' }, 'perUserLimit'],
    [{ minBillAmount: '-5' }, 'minBillAmount'],
  ])('rejects %o', (change, field) => {
    expect(Object.keys(validateOffer({ ...valid, ...change }))).toEqual([field]);
  });

  it('drops the discount number for an "other" offer', () => {
    const other = { ...valid, discountType: 'other', discountLabel: 'BUY 1 GET 1' } as const;
    expect(validateOffer(other)).toEqual({});
    expect(toOfferBody(other).discountValue).toBeNull();
  });
});

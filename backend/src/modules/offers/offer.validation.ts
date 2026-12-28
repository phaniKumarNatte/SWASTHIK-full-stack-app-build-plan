import { z } from 'zod';
import { latitude, longitude, pageOf, pageQuery, timestamp } from '../../common/http/schemas';
import { businessSummaryDto } from '../businesses/business.validation';

export const offerSummaryDto = z
  .object({
    id: z.string(),
    title: z.string(),
    discountLabel: z.string(),
    imageUrl: z.string().nullable(),
    categorySlug: z.string(),
    status: z.enum(['ongoing', 'ending_soon', 'ended']),
    expiresAt: timestamp,
    distanceKm: z.number().nullable(),
    isSaved: z.boolean(),
    business: z.object({ id: z.string(), name: z.string(), logoUrl: z.string().nullable() }),
  })
  .meta({ id: 'OfferSummary' });

export const offerDetailDto = offerSummaryDto
  .extend({
    description: z.string(),
    minBillAmount: z.number().nullable(),
    appliesDineIn: z.boolean(),
    appliesTakeaway: z.boolean(),
    appliesInStore: z.boolean(),
    terms: z.array(z.string()),
    perUserLimit: z.number(),
    imageUrls: z.array(z.string()),
    business: businessSummaryDto,
  })
  .meta({ id: 'OfferDetail' });

export const offerPage = pageOf(offerSummaryDto, 'OfferPage');

export const offerListQuery = pageQuery
  .extend({
    filter: z.enum(['all', 'nearby', 'ending_soon', 'popular']).default('all'),
    category: z.string().max(80).optional(),
    q: z.string().trim().max(80).optional(),
    businessId: z.uuid().optional(),
    latitude: latitude.optional(),
    longitude: longitude.optional(),
    radiusKm: z.coerce.number().positive().max(200).optional(),
  })
  .refine((q) => (q.latitude === undefined) === (q.longitude === undefined), {
    message: 'Send latitude and longitude together',
    path: ['latitude'],
  })
  .refine((q) => q.filter !== 'nearby' || q.latitude !== undefined, {
    message: 'Choose a location to see nearby offers',
    path: ['latitude'],
  });
export type OfferListQuery = z.output<typeof offerListQuery>;

export const managedOfferDto = z
  .object({
    id: z.string(),
    businessId: z.string(),
    businessName: z.string(),
    title: z.string(),
    description: z.string(),
    categorySlug: z.string(),
    discountType: z.enum(['percentage', 'flat', 'other']),
    discountValue: z.number().nullable(),
    discountLabel: z.string(),
    minBillAmount: z.number().nullable(),
    appliesDineIn: z.boolean(),
    appliesTakeaway: z.boolean(),
    appliesInStore: z.boolean(),
    terms: z.array(z.string()),
    images: z.array(z.object({ key: z.string(), url: z.string() })),
    status: z.enum(['draft', 'scheduled', 'active', 'paused', 'expired']),
    startsAt: timestamp,
    expiresAt: timestamp,
    maxRedemptions: z.number().nullable(),
    perUserLimit: z.number(),
    redemptionCount: z.number(),
    saveCount: z.number(),
    viewCount: z.number(),
  })
  .meta({ id: 'ManagedOffer' });

export const managedOfferPage = pageOf(managedOfferDto, 'ManagedOfferPage');

const money = z.number().positive().max(9_999_999).multipleOf(0.01);

export const offerBody = z
  .object({
    title: z.string().trim().min(3, 'Enter an offer title').max(150),
    description: z.string().trim().min(10, 'Describe the offer in a little more detail').max(3000),
    categorySlug: z.string().max(80),
    discountType: z.enum(['percentage', 'flat', 'other']),
    discountValue: money.nullable(),
    /** Required for "other"; generated for percentage and flat discounts when blank. */
    discountLabel: z.string().trim().max(40).default(''),
    minBillAmount: money.nullable().default(null),
    appliesDineIn: z.boolean(),
    appliesTakeaway: z.boolean(),
    appliesInStore: z.boolean(),
    terms: z.array(z.string().trim().min(1).max(200)).max(15),
    imageKeys: z.array(z.string().max(255)).max(6),
    startsAt: timestamp,
    expiresAt: timestamp,
    maxRedemptions: z.number().int().positive().max(1_000_000).nullable().default(null),
    perUserLimit: z.number().int().min(1).max(50).default(1),
  })
  .superRefine((body, ctx) => {
    const fail = (path: string, message: string) =>
      ctx.addIssue({ code: 'custom', path: [path], message });
    if (body.discountType !== 'other' && !body.discountValue) {
      fail('discountValue', 'Enter the discount');
    }
    if (body.discountType === 'percentage' && (body.discountValue ?? 0) > 100) {
      fail('discountValue', 'A percentage cannot be more than 100');
    }
    if (body.discountType === 'other' && !body.discountLabel) {
      fail('discountLabel', 'Enter the badge text, e.g. "Buy 1 Get 1"');
    }
    if (Date.parse(body.expiresAt) <= Date.parse(body.startsAt)) {
      fail('expiresAt', 'The offer must end after it starts');
    }
    if (!body.appliesDineIn && !body.appliesTakeaway && !body.appliesInStore) {
      fail('appliesInStore', 'Choose where the offer applies');
    }
  });
export type OfferBody = z.output<typeof offerBody>;

export const offerStatusBody = z.object({ status: z.enum(['active', 'paused']) });
export type OfferStatusBody = z.output<typeof offerStatusBody>;

export const managedOfferQuery = pageQuery.extend({
  status: z.enum(['draft', 'active', 'paused', 'expired']).optional(),
});
export type ManagedOfferQuery = z.output<typeof managedOfferQuery>;

export const adminOfferQuery = managedOfferQuery.extend({
  q: z.string().trim().max(80).optional(),
});
export type AdminOfferQuery = z.output<typeof adminOfferQuery>;

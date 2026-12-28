import { z } from 'zod';
import {
  contactPhone,
  email,
  idParams,
  latitude,
  longitude,
  nullableText,
  pageOf,
  pageQuery,
  timestamp,
} from '../../common/http/schemas';

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use 24-hour time, e.g. 09:30');

export const openingSlot = z
  .object({ dayOfWeek: z.number().int().min(0).max(6), opensAt: time, closesAt: time })
  .meta({ id: 'OpeningSlot' });

export const businessImageDto = z.object({ id: z.number(), url: z.string() });

/** What customers see in lists and on offers. */
export const businessSummaryDto = z
  .object({
    id: z.string(),
    name: z.string(),
    logoUrl: z.string().nullable(),
    coverUrl: z.string().nullable(),
    categorySlug: z.string(),
    phone: z.string(),
    address: z.string(),
    latitude: z.number(),
    longitude: z.number(),
    distanceKm: z.number().nullable(),
    isOpen: z.boolean().nullable(),
    isSaved: z.boolean(),
  })
  .meta({ id: 'BusinessSummary' });

export const businessDetailDto = businessSummaryDto
  .extend({
    description: z.string().nullable(),
    website: z.string().nullable(),
    hours: z.array(openingSlot),
    images: z.array(businessImageDto),
  })
  .meta({ id: 'BusinessDetail' });

/** What owners and administrators see. */
export const managedBusinessDto = z
  .object({
    id: z.string(),
    name: z.string(),
    description: z.string().nullable(),
    categorySlug: z.string(),
    areaSlug: z.string(),
    phone: z.string(),
    email: z.string().nullable(),
    website: z.string().nullable(),
    address: z.string(),
    pincode: z.string(),
    latitude: z.number(),
    longitude: z.number(),
    logoUrl: z.string().nullable(),
    coverUrl: z.string().nullable(),
    status: z.enum(['pending', 'approved', 'rejected', 'suspended']),
    statusReason: z.string().nullable(),
    hours: z.array(openingSlot),
    images: z.array(businessImageDto),
    createdAt: timestamp,
  })
  .meta({ id: 'ManagedBusiness' });

export const businessListQuery = pageQuery
  .extend({
    category: z.string().max(80).optional(),
    q: z.string().trim().max(80).optional(),
    latitude: latitude.optional(),
    longitude: longitude.optional(),
    radiusKm: z.coerce.number().positive().max(200).optional(),
  })
  .refine((q) => (q.latitude === undefined) === (q.longitude === undefined), {
    message: 'Send latitude and longitude together',
    path: ['latitude'],
  });
export type BusinessListQuery = z.output<typeof businessListQuery>;

export const originQuery = z.object({
  latitude: latitude.optional(),
  longitude: longitude.optional(),
});
export type OriginQuery = z.output<typeof originQuery>;

const website = z
  .string()
  .trim()
  .transform((value) => value || null)
  .pipe(
    z
      .url({ protocol: /^https?$/, error: 'Enter a full web address' })
      .max(255)
      .nullable(),
  )
  .nullable();

const profile = z.object({
  name: z.string().trim().min(2, 'Enter the business name').max(150),
  description: nullableText(2000),
  categorySlug: z.string().max(80),
  areaSlug: z.string().max(80),
  phone: contactPhone,
  email: z.union([email, z.literal('').transform(() => null)]).nullable(),
  website,
  address: z.string().trim().min(5, 'Enter the full address').max(255),
  pincode: z.string().regex(/^[1-9]\d{5}$/, 'Enter a 6-digit PIN code'),
  latitude,
  longitude,
});

export const createBusinessBody = profile.extend({
  description: profile.shape.description.default(null),
  email: profile.shape.email.default(null),
  website: profile.shape.website.default(null),
});
export type CreateBusinessBody = z.output<typeof createBusinessBody>;

export const updateBusinessBody = profile
  .extend({
    logoKey: z.string().max(255).nullable(),
    coverKey: z.string().max(255).nullable(),
  })
  .partial();
export type UpdateBusinessBody = z.output<typeof updateBusinessBody>;

export const hoursBody = z
  .object({ hours: z.array(openingSlot).max(21) })
  .refine(
    ({ hours }) => new Set(hours.map((h) => `${h.dayOfWeek} ${h.opensAt}`)).size === hours.length,
    { message: 'Two entries open at the same time on the same day', path: ['hours'] },
  );
export type HoursBody = z.output<typeof hoursBody>;

export const addImageBody = z.object({ imageKey: z.string().max(255) });
export type AddImageBody = z.output<typeof addImageBody>;

export const imageParams = idParams.extend({ imageId: z.coerce.number().int().positive() });
export type ImageParams = z.output<typeof imageParams>;

export const businessPage = pageOf(businessSummaryDto, 'BusinessPage');
export const managedBusinessPage = pageOf(managedBusinessDto, 'ManagedBusinessPage');

export const adminBusinessQuery = pageQuery.extend({
  status: z.enum(['pending', 'approved', 'rejected', 'suspended']).optional(),
  q: z.string().trim().max(80).optional(),
});
export type AdminBusinessQuery = z.output<typeof adminBusinessQuery>;

export const reviewBody = z
  .object({
    status: z.enum(['approved', 'rejected', 'suspended']),
    reason: z.string().trim().max(500).optional(),
  })
  .refine((body) => body.status === 'approved' || !!body.reason, {
    message: 'Give the owner a reason',
    path: ['reason'],
  });
export type ReviewBody = z.output<typeof reviewBody>;

export const businessStatsDto = z
  .object({
    activeOffers: z.number(),
    views: z.number(),
    saves: z.number(),
    couponsIssued: z.number(),
    redemptions: z.number(),
    dailyRedemptions: z.array(z.object({ date: z.string(), count: z.number() })),
  })
  .meta({ id: 'BusinessStats' });

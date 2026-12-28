import { z } from 'zod';
import { nullableText, timestamp } from '../../common/http/schemas';

export const bannerDto = z
  .object({
    id: z.string(),
    title: z.string(),
    subtitle: z.string().nullable(),
    ctaLabel: z.string(),
    imageUrl: z.string().nullable(),
    offerId: z.string().nullable(),
    categorySlug: z.string().nullable(),
    sortOrder: z.number(),
    isActive: z.boolean(),
    startsAt: timestamp.nullable(),
    endsAt: timestamp.nullable(),
  })
  .meta({ id: 'Banner' });

export const bannerBody = z
  .object({
    title: z.string().trim().min(2, 'Enter a title').max(100),
    subtitle: nullableText(150).default(null),
    ctaLabel: z.string().trim().min(1).max(30).default('Shop Now'),
    /** Omit to keep the current image, null to remove it. */
    imageKey: z.string().max(255).nullable().optional(),
    offerId: z.uuid().nullable().default(null),
    categorySlug: z.string().max(80).nullable().default(null),
    sortOrder: z.number().int().default(0),
    isActive: z.boolean().default(true),
    startsAt: timestamp.nullable().default(null),
    endsAt: timestamp.nullable().default(null),
  })
  .refine((body) => !(body.offerId && body.categorySlug), {
    message: 'Link to an offer or a category, not both',
    path: ['categorySlug'],
  });
export type BannerBody = z.output<typeof bannerBody>;

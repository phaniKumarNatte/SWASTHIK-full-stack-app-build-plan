import { z } from 'zod';
import {
  contactPhone,
  latitude,
  longitude,
  nullableText,
  pageOf,
  pageQuery,
  timestamp,
} from '../../common/http/schemas';

export const healthcareEventDto = z
  .object({
    id: z.string(),
    eventType: z.enum(['medical_camp', 'op_schedule']),
    title: z.string(),
    description: z.string().nullable(),
    organizerName: z.string(),
    doctorName: z.string().nullable(),
    contactPhone: z.string().nullable(),
    isFree: z.boolean(),
    address: z.string(),
    areaSlug: z.string(),
    latitude: z.number(),
    longitude: z.number(),
    distanceKm: z.number().nullable(),
    imageUrl: z.string().nullable(),
    status: z.enum(['draft', 'published', 'cancelled']),
    startsAt: timestamp,
    endsAt: timestamp,
  })
  .meta({ id: 'HealthcareEvent' });

export const healthcarePage = pageOf(healthcareEventDto, 'HealthcareEventPage');

export const healthcareQuery = pageQuery
  .extend({
    latitude: latitude.optional(),
    longitude: longitude.optional(),
    radiusKm: z.coerce.number().positive().max(200).default(50),
  })
  .refine((q) => (q.latitude === undefined) === (q.longitude === undefined), {
    message: 'Send latitude and longitude together',
    path: ['latitude'],
  });
export type HealthcareQuery = z.output<typeof healthcareQuery>;

export const healthcareBody = z
  .object({
    eventType: z.enum(['medical_camp', 'op_schedule']),
    title: z.string().trim().min(3, 'Enter a title').max(150),
    description: nullableText(2000).default(null),
    organizerName: z.string().trim().min(2, 'Enter the hospital or organiser').max(150),
    doctorName: nullableText(150).default(null),
    contactPhone: z
      .union([contactPhone, z.literal('').transform(() => null)])
      .nullable()
      .default(null),
    isFree: z.boolean(),
    address: z.string().trim().min(5, 'Enter the full address').max(255),
    areaSlug: z.string().max(80),
    latitude,
    longitude,
    /** Omit to keep the current image, null to remove it. */
    imageKey: z.string().max(255).nullable().optional(),
    status: z.enum(['draft', 'published', 'cancelled']),
    startsAt: timestamp,
    endsAt: timestamp,
  })
  .refine((body) => Date.parse(body.endsAt) > Date.parse(body.startsAt), {
    message: 'The event must end after it starts',
    path: ['endsAt'],
  });
export type HealthcareBody = z.output<typeof healthcareBody>;

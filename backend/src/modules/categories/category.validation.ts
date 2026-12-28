import { z } from 'zod';

export const categoryDto = z
  .object({
    slug: z.string(),
    parentSlug: z.string().nullable(),
    name: z.string(),
    nameTe: z.string().nullable(),
    nameHi: z.string().nullable(),
    icon: z.string(),
    sortOrder: z.number(),
    isActive: z.boolean(),
  })
  .meta({ id: 'Category' });

const slug = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and hyphens')
  .max(80);
const name = z.string().trim().min(1, 'Enter a name').max(80);
const translation = z.string().trim().max(80).nullable();

export const createCategoryBody = z.object({
  slug,
  parentSlug: slug.nullable().default(null),
  name,
  nameTe: translation.default(null),
  nameHi: translation.default(null),
  icon: z.string().trim().min(1).max(50),
  sortOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
});
export type CreateCategoryBody = z.output<typeof createCategoryBody>;

export const updateCategoryBody = z
  .object({
    parentSlug: slug.nullable(),
    name,
    nameTe: translation,
    nameHi: translation,
    icon: z.string().trim().min(1).max(50),
    sortOrder: z.number().int(),
    isActive: z.boolean(),
  })
  .partial();
export type UpdateCategoryBody = z.output<typeof updateCategoryBody>;

export const slugParams = z.object({ slug });
export type SlugParams = z.output<typeof slugParams>;

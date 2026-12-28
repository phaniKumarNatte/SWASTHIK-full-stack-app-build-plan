import { AppError } from '../../common/errors/app-error';
import type { Cache } from '../../common/utils/cache';
import type { Category } from '../../database/models';
import type { Actor, AuditService } from '../admin/audit.service';
import type { CategoryRepository } from './category.repository';
import type { CreateCategoryBody, UpdateCategoryBody } from './category.validation';

const CACHE_KEY = 'categories';

export class CategoryService {
  constructor(
    private readonly repository: CategoryRepository,
    private readonly cache: Cache,
    private readonly audit: AuditService,
  ) {}

  list() {
    return this.cache.remember(CACHE_KEY, 600, async () =>
      (await this.repository.list(false)).map(toDto),
    );
  }

  async listAll() {
    return (await this.repository.list(true)).map(toDto);
  }

  async require(slug: string): Promise<Category> {
    const category = await this.repository.findBySlug(slug);
    if (!category) throw AppError.badRequest('Unknown category');
    return category;
  }

  async create(actor: Actor, { parentSlug, ...body }: CreateCategoryBody) {
    const parentId = await this.parentId(parentSlug);
    const category = await this.repository.create({ ...body, parentId });
    await this.changed(actor, 'category.create', category.slug, body);
  }

  async update(actor: Actor, slug: string, { parentSlug, ...body }: UpdateCategoryBody) {
    const category = await this.get(slug);
    if (parentSlug && (await this.repository.list(true)).some((c) => c.parentId === category.id)) {
      throw AppError.badRequest('A category with sub-categories cannot have a parent');
    }
    if (parentSlug === slug) throw AppError.badRequest('A category cannot be its own parent');
    await category.update({
      ...body,
      ...(parentSlug !== undefined && { parentId: await this.parentId(parentSlug) }),
    });
    await this.changed(actor, 'category.update', slug, { parentSlug, ...body });
  }

  async remove(actor: Actor, slug: string) {
    const category = await this.get(slug);
    if (await this.repository.isInUse(category.id)) {
      throw AppError.conflict('This category is in use. Deactivate it instead.');
    }
    // Nothing references it, so free the slug for reuse.
    await category.destroy({ force: true });
    await this.changed(actor, 'category.delete', slug);
  }

  private async get(slug: string) {
    const category = await this.repository.findBySlug(slug);
    if (!category) throw AppError.notFound('Category not found');
    return category;
  }

  /** The app shows two levels, so a parent must itself be top-level. */
  private async parentId(slug: string | null) {
    if (!slug) return null;
    const parent = await this.require(slug);
    if (parent.parentId) throw AppError.badRequest('Choose a top-level parent category');
    return parent.id;
  }

  private async changed(
    actor: Actor,
    action: string,
    slug: string,
    metadata?: Record<string, unknown>,
  ) {
    await this.cache.forget(CACHE_KEY);
    await this.audit.record(actor, action, { type: 'category', id: null }, { slug, ...metadata });
  }
}

const toDto = (row: Category) => ({
  slug: row.slug,
  parentSlug: row.parent?.slug ?? null,
  name: row.name,
  nameTe: row.nameTe,
  nameHi: row.nameHi,
  icon: row.icon,
  sortOrder: row.sortOrder,
  isActive: row.isActive,
});

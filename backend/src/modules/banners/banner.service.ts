import { AppError } from '../../common/errors/app-error';
import type { Cache } from '../../common/utils/cache';
import type { Banner } from '../../database/models';
import type { Actor, AuditService } from '../admin/audit.service';
import type { CategoryService } from '../categories/category.service';
import type { OfferRepository } from '../offers/offer.repository';
import type { UploadService } from '../uploads/upload.service';
import type { BannerRepository } from './banner.repository';
import type { BannerBody } from './banner.validation';

const CACHE_KEY = 'banners';

interface Dependencies {
  repository: BannerRepository;
  offers: OfferRepository;
  categories: CategoryService;
  uploads: UploadService;
  audit: AuditService;
  cache: Cache;
}

export class BannerService {
  constructor(private readonly deps: Dependencies) {}

  async list() {
    const banners = await this.deps.cache.remember(CACHE_KEY, 300, async () =>
      (await this.deps.repository.listActive()).map((row) => this.toDto(row)),
    );
    const now = new Date().toISOString();
    return banners.filter(
      ({ startsAt, endsAt }) => (!startsAt || startsAt <= now) && (!endsAt || endsAt > now),
    );
  }

  async listAll() {
    return (await this.deps.repository.listAll()).map((row) => this.toDto(row));
  }

  async create(actor: Actor, body: BannerBody) {
    const banner = await this.deps.repository.create(await this.toValues(actor, body));
    await this.changed(actor, 'banner.create', banner.publicId);
  }

  async update(id: string, actor: Actor, body: BannerBody) {
    const banner = await this.get(id);
    await banner.update(await this.toValues(actor, body, banner.imageKey));
    await this.changed(actor, 'banner.update', id);
  }

  async remove(id: string, actor: Actor) {
    await (await this.get(id)).destroy();
    await this.changed(actor, 'banner.delete', id);
  }

  private async get(id: string) {
    const banner = await this.deps.repository.findByPublicId(id);
    if (!banner) throw AppError.notFound('Banner not found');
    return banner;
  }

  private async toValues(
    actor: Actor,
    { offerId, categorySlug, imageKey, ...body }: BannerBody,
    currentImage: string | null = null,
  ) {
    if (imageKey && imageKey !== currentImage) this.deps.uploads.assertOwned(imageKey, actor.auth);
    const offer = offerId ? await this.deps.offers.findByPublicId(offerId) : null;
    if (offerId && !offer) throw AppError.badRequest('Unknown offer');
    const category = categorySlug ? await this.deps.categories.require(categorySlug) : null;
    return {
      ...body,
      offerId: offer?.id ?? null,
      categoryId: category?.id ?? null,
      startsAt: body.startsAt ? new Date(body.startsAt) : null,
      endsAt: body.endsAt ? new Date(body.endsAt) : null,
      ...(imageKey !== undefined && { imageKey }),
    };
  }

  private async changed(actor: Actor, action: string, id: string) {
    await this.deps.cache.forget(CACHE_KEY);
    await this.deps.audit.record(actor, action, { type: 'banner', id });
  }

  private toDto(row: Banner) {
    return {
      id: row.publicId,
      title: row.title,
      subtitle: row.subtitle,
      ctaLabel: row.ctaLabel,
      imageUrl: this.deps.uploads.url(row.imageKey),
      offerId: row.offer?.publicId ?? null,
      categorySlug: row.category?.slug ?? null,
      sortOrder: row.sortOrder,
      isActive: row.isActive,
      startsAt: row.startsAt?.toISOString() ?? null,
      endsAt: row.endsAt?.toISOString() ?? null,
    };
  }
}

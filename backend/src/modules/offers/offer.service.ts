import { AppError } from '../../common/errors/app-error';
import type { AuthContext } from '../../common/http/types';
import { byId, toPage } from '../../common/utils/cursor';
import type { Offer } from '../../database/models';
import { distanceMetres } from '../../database/spatial';
import type { JobQueue } from '../../queues/jobs';
import type { Actor, AuditService } from '../admin/audit.service';
import type { BusinessRepository } from '../businesses/business.repository';
import type { BusinessService } from '../businesses/business.service';
import type { OriginQuery } from '../businesses/business.validation';
import type { CategoryService } from '../categories/category.service';
import type { UploadService } from '../uploads/upload.service';
import { isLive, type OfferMapper } from './offer.mapper';
import type { OfferRepository } from './offer.repository';
import type {
  AdminOfferQuery,
  ManagedOfferQuery,
  OfferBody,
  OfferListQuery,
  OfferStatusBody,
} from './offer.validation';
import type { OfferViews } from './offer.views';

const NEARBY_ALERT_RADIUS_M = 10_000;

interface Dependencies {
  repository: OfferRepository;
  mapper: OfferMapper;
  views: OfferViews;
  businesses: BusinessService;
  businessRepository: BusinessRepository;
  categories: CategoryService;
  uploads: UploadService;
  audit: AuditService;
  jobs: JobQueue;
}

export class OfferService {
  constructor(private readonly deps: Dependencies) {}

  async list(query: OfferListQuery, userId?: number) {
    const page = toPage(await this.deps.repository.search(query), query.limit, (row) => [
      row.sortValue,
      row.id,
    ]);
    return { items: await this.summaries(page.items, userId), nextCursor: page.nextCursor };
  }

  async summaries(ranked: { id: number; distance: number | null }[], userId?: number) {
    const ids = ranked.map((row) => row.id);
    const [rows, saved] = await Promise.all([
      this.deps.repository.findManyById(ids),
      this.deps.repository.savedIds(userId, ids),
    ]);
    const distances = new Map(ranked.map((row) => [row.id, row.distance]));
    return rows.map((row) =>
      this.deps.mapper.summary(row, {
        distance: distances.get(row.id) ?? null,
        isSaved: saved.has(row.id),
      }),
    );
  }

  /** Ended offers stay readable so saved items and shared links explain themselves. */
  async detail(id: string, origin: OriginQuery, userId?: number) {
    const offer = await this.deps.repository.findByPublicId(id);
    if (!offer?.business || offer.status === 'draft' || offer.business.status !== 'approved') {
      throw AppError.notFound('Offer not found');
    }
    if (offer.startsAt > new Date()) throw AppError.notFound('Offer not found');
    const [saved, savedBusinesses] = await Promise.all([
      this.deps.repository.savedIds(userId, [offer.id]),
      this.deps.businessRepository.savedIds(userId, [offer.businessId]),
    ]);
    this.deps.views.record(offer.id);
    return this.deps.mapper.detail(offer, {
      distance: distanceMetres(origin, offer.business),
      isSaved: saved.has(offer.id),
      isBusinessSaved: savedBusinesses.has(offer.businessId),
    });
  }

  async listOwned(businessId: string, query: ManagedOfferQuery, auth: AuthContext) {
    const business = await this.deps.businesses.requireOwned(businessId, auth);
    return this.managedPage({ ...query, businessId: business.id });
  }

  listForAdmin(query: AdminOfferQuery) {
    return this.managedPage(query);
  }

  async getOwned(id: string, auth: AuthContext) {
    return this.deps.mapper.managed(await this.requireOwned(id, auth));
  }

  async create(businessId: string, actor: Actor, body: OfferBody) {
    const { auth } = actor;
    const business = await this.deps.businesses.requireOwned(businessId, auth);
    for (const key of body.imageKeys) this.deps.uploads.assertOwned(key, auth);
    const offer = await this.deps.repository.create(
      { ...(await this.toValues(body)), businessId: business.id, createdBy: auth.userId },
      body.imageKeys,
    );
    await this.audit(actor, 'offer.create', offer.publicId);
    return this.getOwned(offer.publicId, auth);
  }

  async update(id: string, actor: Actor, body: OfferBody) {
    const { auth } = actor;
    const offer = await this.requireOwned(id, auth);
    const existing = new Set((offer.images ?? []).map((image) => image.imageKey));
    for (const key of body.imageKeys) {
      if (!existing.has(key)) this.deps.uploads.assertOwned(key, auth);
    }
    const values = await this.toValues(body);
    await this.deps.repository.update(
      offer.id,
      (locked) => {
        if (body.maxRedemptions !== null && body.maxRedemptions < locked.redemptionCount) {
          throw AppError.conflict(`${locked.redemptionCount} coupons have already been redeemed`);
        }
        // Extending an expired offer does not republish it; the owner activates it again.
        const revived = locked.status === 'expired' && values.expiresAt > new Date();
        return { ...values, ...(revived && { status: 'paused' as const }) };
      },
      body.imageKeys,
    );
    const updated = await this.requireOwned(id, auth);
    if (updated.status === 'active') await this.announce(updated);
    await this.audit(actor, 'offer.update', id);
    return this.deps.mapper.managed(updated);
  }

  async setStatus(id: string, actor: Actor, { status }: OfferStatusBody) {
    const offer = await this.requireOwned(id, actor.auth);
    return this.changeStatus(offer, status, actor);
  }

  async moderate(id: string, actor: Actor, { status }: OfferStatusBody) {
    return this.changeStatus(await this.requireAny(id), status, actor);
  }

  async remove(id: string, actor: Actor) {
    await this.delete(await this.requireOwned(id, actor.auth), actor);
  }

  async removeAsAdmin(id: string, actor: Actor) {
    await this.delete(await this.requireAny(id), actor);
  }

  /** Runs when an offer's start time arrives. Safe to run more than once. */
  async notifyLive(offerId: number) {
    const offer = await this.deps.repository.findById(offerId);
    const business = offer?.business;
    if (!offer || !business || !isLive(offer)) return;
    const campaign = {
      title: `${offer.discountLabel} at ${business.name}`.slice(0, 150),
      body: offer.title,
      data: { screen: 'offer', id: offer.publicId },
    };
    await this.deps.jobs.add(
      'notify',
      {
        ...campaign,
        dedupeKey: `offer-savers-${offer.publicId}`,
        type: 'saved_store_update',
        audience: { kind: 'business-savers', businessId: business.id },
      },
      { jobId: `offer-savers-${offer.publicId}` },
    );
    await this.deps.jobs.add(
      'notify',
      {
        ...campaign,
        dedupeKey: `offer-nearby-${offer.publicId}`,
        type: 'new_deal',
        audience: {
          kind: 'nearby',
          latitude: business.latitude,
          longitude: business.longitude,
          radiusM: NEARBY_ALERT_RADIUS_M,
          excludeSaversOf: business.id,
        },
      },
      { jobId: `offer-nearby-${offer.publicId}` },
    );
  }

  async remindExpiring() {
    for (const offer of await this.deps.repository.findExpiringSaved()) {
      const key = `offer-expiring-${offer.publicId}-${new Date(offer.expiresAt).getTime()}`;
      await this.deps.jobs.add(
        'notify',
        {
          dedupeKey: key,
          type: 'offer_expiring',
          title: `Ending soon at ${offer.businessName}`.slice(0, 150),
          body: `"${offer.title}" ends within 24 hours.`,
          data: { screen: 'offer', id: offer.publicId },
          audience: { kind: 'offer-savers', offerId: offer.id },
        },
        { jobId: key },
      );
    }
  }

  private async changeStatus(offer: Offer, status: 'active' | 'paused', actor: Actor) {
    if (status === 'active') {
      if (offer.expiresAt <= new Date()) {
        throw AppError.conflict('This offer has expired. Set a new end date first.');
      }
      if (offer.business?.status !== 'approved') {
        throw AppError.conflict('Offers can go live once your business is approved');
      }
    } else if (offer.status !== 'active') {
      throw AppError.conflict('Only an active offer can be paused');
    }
    await offer.update({ status });
    if (status === 'active') await this.announce(offer);
    await this.audit(actor, `offer.${status}`, offer.publicId);
    return this.deps.mapper.managed(offer);
  }

  private async announce(offer: Offer) {
    const startsAt = offer.startsAt.getTime();
    await this.deps.jobs.add(
      'offer-live',
      { offerId: offer.id },
      { jobId: `offer-live-${offer.id}-${startsAt}`, delayMs: startsAt - Date.now() },
    );
  }

  private async delete(offer: Offer, actor: Actor) {
    await offer.destroy();
    await this.audit(actor, 'offer.delete', offer.publicId);
  }

  private audit(actor: Actor, action: string, id: string) {
    return this.deps.audit.record(actor, action, { type: 'offer', id });
  }

  private async requireOwned(id: string, auth: AuthContext) {
    const offer = await this.deps.repository.findOwned(id, auth.userId);
    if (!offer) throw AppError.notFound('Offer not found');
    return offer;
  }

  private async requireAny(id: string) {
    const offer = await this.deps.repository.findByPublicId(id);
    if (!offer) throw AppError.notFound('Offer not found');
    return offer;
  }

  private async managedPage(query: Parameters<OfferRepository['listManaged']>[0]) {
    const page = toPage(await this.deps.repository.listManaged(query), query.limit, byId);
    return { ...page, items: page.items.map((row) => this.deps.mapper.managed(row)) };
  }

  private async toValues({ categorySlug, ...rest }: OfferBody) {
    const { imageKeys, ...body } = rest;
    void imageKeys; // Stored in their own table by the repository.
    const category = await this.deps.categories.require(categorySlug);
    return {
      ...body,
      categoryId: category.id,
      discountValue: body.discountType === 'other' ? null : body.discountValue,
      discountLabel: body.discountLabel || defaultLabel(body),
      startsAt: new Date(body.startsAt),
      expiresAt: new Date(body.expiresAt),
    };
  }
}

function defaultLabel({
  discountType,
  discountValue,
}: Pick<OfferBody, 'discountType' | 'discountValue'>) {
  const value = (discountValue ?? 0).toLocaleString('en-IN');
  return discountType === 'percentage' ? `${value}% OFF` : `₹${value} OFF`;
}

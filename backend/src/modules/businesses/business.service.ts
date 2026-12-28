import { AppError } from '../../common/errors/app-error';
import type { AuthContext } from '../../common/http/types';
import { byId, toPage } from '../../common/utils/cursor';
import type { Business } from '../../database/models';
import { distanceMetres } from '../../database/spatial';
import type { JobQueue } from '../../queues/jobs';
import type { Actor, AuditService } from '../admin/audit.service';
import type { AuthRepository } from '../auth/auth.repository';
import type { CategoryService } from '../categories/category.service';
import type { LocationService } from '../locations/location.service';
import type { UploadService } from '../uploads/upload.service';
import type { BusinessMapper } from './business.mapper';
import type { BusinessRepository } from './business.repository';
import type {
  AdminBusinessQuery,
  BusinessListQuery,
  CreateBusinessBody,
  HoursBody,
  OriginQuery,
  ReviewBody,
  UpdateBusinessBody,
} from './business.validation';

const MAX_BUSINESSES = 10;
const MAX_IMAGES = 10;
const STATS_DAYS = 30;

interface Dependencies {
  repository: BusinessRepository;
  mapper: BusinessMapper;
  categories: CategoryService;
  locations: LocationService;
  authRepository: AuthRepository;
  uploads: UploadService;
  audit: AuditService;
  jobs: JobQueue;
}

export class BusinessService {
  constructor(private readonly deps: Dependencies) {}

  async list(query: BusinessListQuery, userId?: number) {
    const page = toPage(await this.deps.repository.search(query), query.limit, (row) => [
      row.sortValue,
      row.id,
    ]);
    const distances = new Map(page.items.map((row) => [row.id, row.distance]));
    const rows = await this.deps.repository.findManyById(page.items.map((row) => row.id));
    const saved = await this.deps.repository.savedIds(
      userId,
      rows.map((row) => row.id),
    );
    return {
      items: rows.map((row) =>
        this.deps.mapper.summary(row, {
          distance: distances.get(row.id) ?? null,
          isSaved: saved.has(row.id),
        }),
      ),
      nextCursor: page.nextCursor,
    };
  }

  async detail(id: string, origin: OriginQuery, userId?: number) {
    const business = await this.requireApproved(id);
    const saved = await this.deps.repository.savedIds(userId, [business.id]);
    return this.deps.mapper.detail(business, {
      distance: distanceMetres(origin, business),
      isSaved: saved.has(business.id),
    });
  }

  async requireApproved(id: string): Promise<Business> {
    const business = await this.deps.repository.findApproved(id);
    if (!business) throw AppError.notFound('Business not found');
    return business;
  }

  async requireOwned(id: string, auth: AuthContext): Promise<Business> {
    const business = await this.deps.repository.findOwned(id, auth.userId);
    if (!business) throw AppError.notFound('Business not found');
    return business;
  }

  async listOwned(auth: AuthContext) {
    const rows = await this.deps.repository.listOwned(auth.userId);
    return rows.map((row) => this.deps.mapper.managed(row));
  }

  async getOwned(id: string, auth: AuthContext) {
    return this.deps.mapper.managed(await this.requireOwned(id, auth));
  }

  async register({ auth, meta }: Actor, { categorySlug, areaSlug, ...body }: CreateBusinessBody) {
    const { repository, authRepository, audit } = this.deps;
    if ((await repository.countOwned(auth.userId)) >= MAX_BUSINESSES) {
      throw AppError.conflict(`You can register up to ${MAX_BUSINESSES} businesses`);
    }
    const [category, area] = await Promise.all([
      this.deps.categories.require(categorySlug),
      this.deps.locations.requireArea(areaSlug),
    ]);
    const business = await repository.transaction(async (tx) => {
      const created = await repository.create(
        { ...body, categoryId: category.id, areaId: area.id },
        auth.userId,
        tx,
      );
      await authRepository.grantRole(auth.userId, 'business_owner', tx);
      await audit.record(
        { auth, meta },
        'business.register',
        { type: 'business', id: created.publicId },
        undefined,
        tx,
      );
      return created;
    });
    return this.getOwned(business.publicId, auth);
  }

  async update(id: string, actor: Actor, body: UpdateBusinessBody) {
    const { auth } = actor;
    const business = await this.requireOwned(id, auth);
    const { categorySlug, areaSlug, ...fields } = body;
    for (const [key, current] of [
      [fields.logoKey, business.logoKey],
      [fields.coverKey, business.coverKey],
    ]) {
      if (key && key !== current) this.deps.uploads.assertOwned(key, auth);
    }
    const [category, area] = await Promise.all([
      categorySlug ? this.deps.categories.require(categorySlug) : undefined,
      areaSlug ? this.deps.locations.requireArea(areaSlug) : undefined,
    ]);
    await business.update({
      ...fields,
      ...(category && { categoryId: category.id }),
      ...(area && { areaId: area.id }),
      // Correcting a rejected application sends it back for review.
      ...(business.status === 'rejected' && { status: 'pending', statusReason: null }),
    });
    await this.deps.audit.record(
      actor,
      'business.update',
      { type: 'business', id },
      { fields: Object.keys(body) },
    );
    return this.getOwned(id, auth);
  }

  async setHours(id: string, auth: AuthContext, { hours }: HoursBody) {
    const business = await this.requireOwned(id, auth);
    await this.deps.repository.replaceHours(business.id, hours);
    return this.getOwned(id, auth);
  }

  async addImage(id: string, auth: AuthContext, imageKey: string) {
    const business = await this.requireOwned(id, auth);
    this.deps.uploads.assertOwned(imageKey, auth);
    if (!(await this.deps.repository.addImage(business.id, imageKey, MAX_IMAGES))) {
      throw AppError.conflict(`You can add up to ${MAX_IMAGES} photos`);
    }
    return this.getOwned(id, auth);
  }

  async removeImage(id: string, auth: AuthContext, imageId: number) {
    const business = await this.requireOwned(id, auth);
    if (!(await this.deps.repository.removeImage(business.id, imageId))) {
      throw AppError.notFound('Photo not found');
    }
  }

  async stats(id: string, auth: AuthContext) {
    const business = await this.requireOwned(id, auth);
    const { totals, daily } = await this.deps.repository.stats(business.id, STATS_DAYS);
    return {
      ...(totals ?? { activeOffers: 0, views: 0, saves: 0, couponsIssued: 0, redemptions: 0 }),
      dailyRedemptions: daily,
    };
  }

  async listForAdmin(query: AdminBusinessQuery) {
    const page = toPage(await this.deps.repository.listForAdmin(query), query.limit, byId);
    return { ...page, items: page.items.map((row) => this.deps.mapper.managed(row)) };
  }

  async review(id: string, actor: Actor, { status, reason }: ReviewBody) {
    const { repository, audit, jobs } = this.deps;
    const business = await repository.findByPublicId(id);
    if (!business) throw AppError.notFound('Business not found');
    const reviewedAt = new Date();
    await repository.transaction(async (tx) => {
      await business.update(
        { status, statusReason: reason ?? null, reviewedBy: actor.auth.userId, reviewedAt },
        { transaction: tx },
      );
      await audit.record(
        actor,
        `business.${status}`,
        { type: 'business', id },
        reason ? { reason } : undefined,
        tx,
      );
    });
    await jobs.add('notify', {
      dedupeKey: `business-${id}-${reviewedAt.getTime()}`,
      type: 'account',
      title: `${business.name} is ${status}`.slice(0, 150),
      body: reason ?? 'Your business is live. You can now publish offers.',
      audience: { kind: 'users', userIds: await repository.ownerIds(business.id) },
    });
    return this.deps.mapper.managed(business);
  }
}

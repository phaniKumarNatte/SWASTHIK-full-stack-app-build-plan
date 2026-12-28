import { AppError } from '../../common/errors/app-error';
import type { PageQuery } from '../../common/http/schemas';
import { byId, toPage } from '../../common/utils/cursor';
import type { HealthcareEvent } from '../../database/models';
import { distanceMetres } from '../../database/spatial';
import type { JobQueue } from '../../queues/jobs';
import type { Actor, AuditService } from '../admin/audit.service';
import { toKm } from '../businesses/business.mapper';
import type { OriginQuery } from '../businesses/business.validation';
import type { LocationService } from '../locations/location.service';
import type { UploadService } from '../uploads/upload.service';
import type { HealthcareRepository } from './healthcare.repository';
import type { HealthcareBody, HealthcareQuery } from './healthcare.validation';

const ALERT_RADIUS_M = 50_000;

interface Dependencies {
  repository: HealthcareRepository;
  locations: LocationService;
  uploads: UploadService;
  audit: AuditService;
  jobs: JobQueue;
}

export class HealthcareService {
  constructor(private readonly deps: Dependencies) {}

  async list(query: HealthcareQuery) {
    const page = toPage(await this.deps.repository.search(query), query.limit, (row) => [
      row.sortValue,
      row.id,
    ]);
    const distances = new Map(page.items.map((row) => [row.id, row.distance]));
    const rows = await this.deps.repository.findManyById(page.items.map((row) => row.id));
    return {
      items: rows.map((row) => this.toDto(row, distances.get(row.id) ?? null)),
      nextCursor: page.nextCursor,
    };
  }

  async detail(id: string, origin: OriginQuery) {
    const event = await this.get(id);
    if (event.status === 'draft') throw AppError.notFound('Event not found');
    return this.toDto(event, distanceMetres(origin, event));
  }

  async listAll(query: PageQuery) {
    const page = toPage(await this.deps.repository.listAll(query), query.limit, byId);
    return { ...page, items: page.items.map((row) => this.toDto(row, null)) };
  }

  async create(actor: Actor, body: HealthcareBody) {
    const event = await this.deps.repository.create({
      ...(await this.toValues(actor, body)),
      createdBy: actor.auth.userId,
    });
    return this.saved(actor, 'healthcare.create', event.publicId);
  }

  async update(id: string, actor: Actor, body: HealthcareBody) {
    const event = await this.get(id);
    await event.update(await this.toValues(actor, body, event.imageKey));
    return this.saved(actor, 'healthcare.update', id);
  }

  async remove(id: string, actor: Actor) {
    const event = await this.get(id);
    await event.destroy();
    await this.deps.audit.record(actor, 'healthcare.delete', { type: 'healthcare_event', id });
  }

  private async saved(actor: Actor, action: string, id: string) {
    const event = await this.get(id);
    await this.deps.audit.record(actor, action, { type: 'healthcare_event', id });
    if (event.status === 'published' && event.endsAt > new Date()) {
      await this.deps.jobs.add(
        'notify',
        {
          dedupeKey: `camp-${id}`,
          type: 'medical_camp',
          title: event.title,
          body: `${event.organizerName}, ${formatDate(event.startsAt)}`,
          data: { screen: 'healthcare', id },
          audience: {
            kind: 'nearby',
            latitude: event.latitude,
            longitude: event.longitude,
            radiusM: ALERT_RADIUS_M,
          },
        },
        { jobId: `camp-${id}` },
      );
    }
    return this.toDto(event, null);
  }

  private async get(id: string) {
    const event = await this.deps.repository.findByPublicId(id);
    if (!event) throw AppError.notFound('Event not found');
    return event;
  }

  private async toValues(
    actor: Actor,
    { areaSlug, imageKey, ...body }: HealthcareBody,
    currentImage: string | null = null,
  ) {
    if (imageKey && imageKey !== currentImage) this.deps.uploads.assertOwned(imageKey, actor.auth);
    const area = await this.deps.locations.requireArea(areaSlug);
    return {
      ...body,
      areaId: area.id,
      startsAt: new Date(body.startsAt),
      endsAt: new Date(body.endsAt),
      ...(imageKey !== undefined && { imageKey }),
    };
  }

  private toDto(row: HealthcareEvent, distance: number | null) {
    return {
      id: row.publicId,
      eventType: row.eventType,
      title: row.title,
      description: row.description,
      organizerName: row.organizerName,
      doctorName: row.doctorName,
      contactPhone: row.contactPhone,
      isFree: row.isFree,
      address: row.address,
      areaSlug: row.area?.slug ?? '',
      latitude: row.latitude,
      longitude: row.longitude,
      distanceKm: toKm(distance),
      imageUrl: this.deps.uploads.url(row.imageKey),
      status: row.status,
      startsAt: row.startsAt.toISOString(),
      endsAt: row.endsAt.toISOString(),
    };
  }
}

const formatDate = (date: Date) =>
  date.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });

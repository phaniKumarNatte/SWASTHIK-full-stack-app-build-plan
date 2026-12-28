import { isOpenAt } from '../../common/utils/opening-hours';
import type { Business } from '../../database/models';
import type { UploadService } from '../uploads/upload.service';

export const toKm = (metres: number | null | undefined) =>
  metres === null || metres === undefined ? null : Math.round(metres / 100) / 10;

export class BusinessMapper {
  constructor(private readonly uploads: UploadService) {}

  summary(row: Business, extra: { distance?: number | null; isSaved: boolean }) {
    return {
      id: row.publicId,
      name: row.name,
      logoUrl: this.uploads.url(row.logoKey),
      coverUrl: this.uploads.url(row.coverKey),
      categorySlug: row.category?.slug ?? '',
      phone: row.phone,
      address: row.address,
      latitude: row.latitude,
      longitude: row.longitude,
      distanceKm: toKm(extra.distance),
      isOpen: isOpenAt(row.hours ?? [], new Date()),
      isSaved: extra.isSaved,
    };
  }

  detail(row: Business, extra: { distance?: number | null; isSaved: boolean }) {
    return {
      ...this.summary(row, extra),
      description: row.description,
      website: row.website,
      hours: this.hours(row),
      images: this.images(row),
    };
  }

  managed(row: Business) {
    return {
      id: row.publicId,
      name: row.name,
      description: row.description,
      categorySlug: row.category?.slug ?? '',
      areaSlug: row.area?.slug ?? '',
      phone: row.phone,
      email: row.email,
      website: row.website,
      address: row.address,
      pincode: row.pincode,
      latitude: row.latitude,
      longitude: row.longitude,
      logoUrl: this.uploads.url(row.logoKey),
      coverUrl: this.uploads.url(row.coverKey),
      status: row.status,
      statusReason: row.statusReason,
      hours: this.hours(row),
      images: this.images(row),
      createdAt: row.createdAt.toISOString(),
    };
  }

  private hours(row: Business) {
    return (row.hours ?? [])
      .map(({ dayOfWeek, opensAt, closesAt }) => ({
        dayOfWeek,
        opensAt: opensAt.slice(0, 5),
        closesAt: closesAt.slice(0, 5),
      }))
      .sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.opensAt.localeCompare(b.opensAt));
  }

  private images(row: Business) {
    return (row.images ?? []).map((image) => ({
      id: image.id,
      url: this.uploads.url(image.imageKey),
    }));
  }
}

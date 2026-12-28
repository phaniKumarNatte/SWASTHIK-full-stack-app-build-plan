import type { Offer } from '../../database/models';
import { type BusinessMapper, toKm } from '../businesses/business.mapper';
import type { UploadService } from '../uploads/upload.service';
import { ENDING_SOON_HOURS } from './offer.repository';

export class OfferMapper {
  constructor(
    private readonly uploads: UploadService,
    private readonly businesses: BusinessMapper,
  ) {}

  summary(row: Offer, extra: { distance: number | null; isSaved: boolean }) {
    const business = row.business!;
    const firstImage = row.images?.[0]?.imageKey ?? business.coverKey;
    return {
      id: row.publicId,
      title: row.title,
      discountLabel: row.discountLabel,
      imageUrl: this.uploads.url(firstImage),
      categorySlug: row.category?.slug ?? '',
      status: publicStatus(row),
      expiresAt: row.expiresAt.toISOString(),
      distanceKm: toKm(extra.distance),
      isSaved: extra.isSaved,
      business: {
        id: business.publicId,
        name: business.name,
        logoUrl: this.uploads.url(business.logoKey),
      },
    };
  }

  detail(
    row: Offer,
    extra: { distance: number | null; isSaved: boolean; isBusinessSaved: boolean },
  ) {
    return {
      ...this.summary(row, extra),
      description: row.description,
      minBillAmount: row.minBillAmount,
      appliesDineIn: row.appliesDineIn,
      appliesTakeaway: row.appliesTakeaway,
      appliesInStore: row.appliesInStore,
      terms: row.terms,
      perUserLimit: row.perUserLimit,
      imageUrls: (row.images ?? []).map((image) => this.uploads.url(image.imageKey)),
      business: this.businesses.summary(row.business!, {
        distance: extra.distance,
        isSaved: extra.isBusinessSaved,
      }),
    };
  }

  managed(row: Offer) {
    return {
      id: row.publicId,
      businessId: row.business!.publicId,
      businessName: row.business!.name,
      title: row.title,
      description: row.description,
      categorySlug: row.category?.slug ?? '',
      discountType: row.discountType,
      discountValue: row.discountValue,
      discountLabel: row.discountLabel,
      minBillAmount: row.minBillAmount,
      appliesDineIn: row.appliesDineIn,
      appliesTakeaway: row.appliesTakeaway,
      appliesInStore: row.appliesInStore,
      terms: row.terms,
      images: (row.images ?? []).map(({ imageKey }) => ({
        key: imageKey,
        url: this.uploads.url(imageKey),
      })),
      status: ownerStatus(row),
      startsAt: row.startsAt.toISOString(),
      expiresAt: row.expiresAt.toISOString(),
      maxRedemptions: row.maxRedemptions,
      perUserLimit: row.perUserLimit,
      redemptionCount: row.redemptionCount,
      saveCount: row.saveCount,
      viewCount: row.viewCount,
    };
  }
}

export function isLive(offer: Offer, now = new Date()) {
  return (
    offer.status === 'active' &&
    offer.startsAt <= now &&
    offer.expiresAt > now &&
    offer.business?.status === 'approved'
  );
}

function publicStatus(offer: Offer) {
  if (!isLive(offer)) return 'ended' as const;
  const hoursLeft = (offer.expiresAt.getTime() - Date.now()) / 3_600_000;
  return hoursLeft <= ENDING_SOON_HOURS ? ('ending_soon' as const) : ('ongoing' as const);
}

function ownerStatus(offer: Offer) {
  const now = new Date();
  if (offer.expiresAt <= now && offer.status !== 'draft') return 'expired' as const;
  return offer.status === 'active' && offer.startsAt > now ? ('scheduled' as const) : offer.status;
}

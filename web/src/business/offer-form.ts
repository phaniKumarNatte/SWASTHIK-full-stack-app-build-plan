import type { UploadedImage } from '../api/upload';
import type { FieldErrors } from '../api/errors';
import type { BodyOf, Schemas } from '../api/types';
import { istInputToIso, isoToIstInput } from '../lib/format';
import { toNumber } from '../lib/validate';

type OfferBody = NonNullable<BodyOf<'/business/businesses/{id}/offers', 'post'>>;

export interface OfferValues {
  title: string;
  description: string;
  categorySlug: string;
  discountType: OfferBody['discountType'];
  discountValue: string;
  discountLabel: string;
  minBillAmount: string;
  appliesDineIn: boolean;
  appliesTakeaway: boolean;
  appliesInStore: boolean;
  terms: string;
  imageKeys: UploadedImage[];
  startsAt: string;
  expiresAt: string;
  maxRedemptions: string;
  perUserLimit: string;
}

const text = (value: number | null | undefined) => (value == null ? '' : String(value));

export function offerValues(
  offer: Schemas['ManagedOffer'] | undefined,
  categorySlug: string,
  now: number,
): OfferValues {
  return {
    title: offer?.title ?? '',
    description: offer?.description ?? '',
    categorySlug: offer?.categorySlug ?? categorySlug,
    discountType: offer?.discountType ?? 'percentage',
    discountValue: text(offer?.discountValue),
    discountLabel: offer?.discountLabel ?? '',
    minBillAmount: text(offer?.minBillAmount),
    appliesDineIn: offer?.appliesDineIn ?? false,
    appliesTakeaway: offer?.appliesTakeaway ?? false,
    appliesInStore: offer?.appliesInStore ?? true,
    terms: offer?.terms.join('\n') ?? '',
    imageKeys: offer?.images ?? [],
    startsAt: isoToIstInput(offer?.startsAt ?? new Date(now).toISOString()),
    expiresAt: offer ? isoToIstInput(offer.expiresAt) : '',
    maxRedemptions: text(offer?.maxRedemptions),
    perUserLimit: text(offer?.perUserLimit ?? 1),
  };
}

const isMoney = (value: string) => /^\d{1,7}(\.\d{1,2})?$/.test(value) && Number(value) > 0;
const isCount = (value: string) => /^\d+$/.test(value) && Number(value) >= 1;

/** Mirrors the server's rules so mistakes show before anything is sent. */
export function validateOffer(values: OfferValues): FieldErrors {
  const errors: FieldErrors = {};
  if (values.title.trim().length < 3) errors.title = 'Enter an offer title';
  if (values.description.trim().length < 10) {
    errors.description = 'Describe the offer in a little more detail';
  }
  if (!values.categorySlug) errors.categorySlug = 'Choose a category';
  if (values.discountType === 'other') {
    if (!values.discountLabel.trim()) {
      errors.discountLabel = 'Enter the badge text, e.g. "Buy 1 Get 1"';
    }
  } else if (!isMoney(values.discountValue)) {
    errors.discountValue = 'Enter the discount, e.g. 50';
  } else if (values.discountType === 'percentage' && toNumber(values.discountValue) > 100) {
    errors.discountValue = 'A percentage cannot be more than 100';
  }
  if (values.minBillAmount && !isMoney(values.minBillAmount)) {
    errors.minBillAmount = 'Enter an amount in rupees, or leave blank';
  }
  if (!values.appliesDineIn && !values.appliesTakeaway && !values.appliesInStore) {
    errors.appliesInStore = 'Choose where the offer applies';
  }
  const starts = istInputToIso(values.startsAt);
  const expires = istInputToIso(values.expiresAt);
  if (!starts) errors.startsAt = 'Enter a start date and time';
  if (!expires) errors.expiresAt = 'Enter an end date and time';
  else if (starts && expires <= starts) errors.expiresAt = 'The offer must end after it starts';
  if (values.maxRedemptions && !isCount(values.maxRedemptions)) {
    errors.maxRedemptions = 'Enter a whole number, or leave blank for no limit';
  }
  if (!isCount(values.perUserLimit) || Number(values.perUserLimit) > 50) {
    errors.perUserLimit = 'Enter a number from 1 to 50';
  }
  return errors;
}

/** Only call with values that passed `validateOffer`. */
export function toOfferBody(values: OfferValues): OfferBody {
  return {
    ...values,
    discountValue: values.discountType === 'other' ? null : Number(values.discountValue),
    minBillAmount: values.minBillAmount ? Number(values.minBillAmount) : null,
    terms: values.terms
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean),
    imageKeys: values.imageKeys.map((image) => image.key),
    startsAt: istInputToIso(values.startsAt) ?? '',
    expiresAt: istInputToIso(values.expiresAt) ?? '',
    maxRedemptions: values.maxRedemptions ? Number(values.maxRedemptions) : null,
    perUserLimit: Number(values.perUserLimit),
  };
}

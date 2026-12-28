export const OFFER_STATUSES = [
  { value: '', label: 'All' },
  { value: 'draft', label: 'Draft' },
  { value: 'active', label: 'Active' },
  { value: 'paused', label: 'Paused' },
  { value: 'expired', label: 'Expired' },
] as const;
export type OfferStatusFilter = (typeof OFFER_STATUSES)[number]['value'];

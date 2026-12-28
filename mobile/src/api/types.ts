import type { components, paths } from './schema';

type Schemas = components['schemas'];

export type OfferSummary = Schemas['OfferSummary'];
export type OfferDetail = Schemas['OfferDetail'];
export type BusinessSummary = Schemas['BusinessSummary'];
export type BusinessDetail = Schemas['BusinessDetail'];
export type Category = Schemas['Category'];
export type Area = Schemas['Area'];
export type Banner = Schemas['Banner'];
export type HealthcareEvent = Schemas['HealthcareEvent'];
export type Coupon = Schemas['Coupon'];
export type AppNotification = Schemas['Notification'];
export type Enquiry = Schemas['Enquiry'];
export type Me = Schemas['Me'];
export type Preferences = Schemas['Preferences'];
export type SavedLocation = Schemas['SavedLocation'];
export type ReferralSummary = Schemas['ReferralSummary'];
export type UploadTicket = Schemas['UploadTicket'];
export type AuthResponse = Schemas['AuthResponse'];

export type OfferFilter = NonNullable<
  NonNullable<paths['/offers']['get']['parameters']['query']>['filter']
>;

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

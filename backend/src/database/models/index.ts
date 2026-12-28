import type { Sequelize } from 'sequelize';
import { associateModels } from './associations';
import { initArea } from './areas.model';
import { initAuditLog } from './audit-logs.model';
import { initBanner } from './banners.model';
import { initBusinessHours } from './business-hours.model';
import { initBusinessImage } from './business-images.model';
import { initBusinessOwner } from './business-owners.model';
import { initBusiness } from './businesses.model';
import { initCategory } from './categories.model';
import { initCouponRedemption } from './coupon-redemptions.model';
import { initCoupon } from './coupons.model';
import { initDeviceToken } from './device-tokens.model';
import { initEnquiry } from './enquiries.model';
import { initHealthcareEvent } from './healthcare-events.model';
import { initNotification } from './notifications.model';
import { initOfferImage } from './offer-images.model';
import { initOffer } from './offers.model';
import { initPermission } from './permissions.model';
import { initReferral } from './referrals.model';
import { initRefreshToken } from './refresh-tokens.model';
import { initRolePermission } from './role-permissions.model';
import { initRole } from './roles.model';
import { initSavedBusiness } from './saved-businesses.model';
import { initSavedOffer } from './saved-offers.model';
import { initUserIdentity } from './user-identities.model';
import { initUserLocation } from './user-locations.model';
import { initUserPreferences } from './user-preferences.model';
import { initUserRole } from './user-roles.model';
import { initUserSession } from './user-sessions.model';
import { initUser } from './users.model';
import { initVerificationToken } from './verification-tokens.model';

export { Area } from './areas.model';
export { AuditLog } from './audit-logs.model';
export { Banner } from './banners.model';
export { BusinessHours } from './business-hours.model';
export { BusinessImage } from './business-images.model';
export { BusinessOwner } from './business-owners.model';
export { Business } from './businesses.model';
export { Category } from './categories.model';
export { CouponRedemption } from './coupon-redemptions.model';
export { Coupon } from './coupons.model';
export { DeviceToken } from './device-tokens.model';
export { Enquiry } from './enquiries.model';
export { HealthcareEvent } from './healthcare-events.model';
export { Notification } from './notifications.model';
export { OfferImage } from './offer-images.model';
export { Offer } from './offers.model';
export { Permission } from './permissions.model';
export { Referral } from './referrals.model';
export { RefreshToken } from './refresh-tokens.model';
export { RolePermission } from './role-permissions.model';
export { Role } from './roles.model';
export { SavedBusiness } from './saved-businesses.model';
export { SavedOffer } from './saved-offers.model';
export { UserIdentity } from './user-identities.model';
export { UserLocation } from './user-locations.model';
export { UserPreferences } from './user-preferences.model';
export { UserRole } from './user-roles.model';
export { UserSession } from './user-sessions.model';
export { User } from './users.model';
export { VerificationToken } from './verification-tokens.model';

/** Registers every model, then their associations. Call once per Sequelize instance. */
export function initModels(sequelize: Sequelize): void {
  for (const init of [
    initArea,
    initAuditLog,
    initBanner,
    initBusinessHours,
    initBusinessImage,
    initBusinessOwner,
    initBusiness,
    initCategory,
    initCouponRedemption,
    initCoupon,
    initDeviceToken,
    initEnquiry,
    initHealthcareEvent,
    initNotification,
    initOfferImage,
    initOffer,
    initPermission,
    initReferral,
    initRefreshToken,
    initRolePermission,
    initRole,
    initSavedBusiness,
    initSavedOffer,
    initUserIdentity,
    initUserLocation,
    initUserPreferences,
    initUserRole,
    initUserSession,
    initUser,
    initVerificationToken,
  ]) {
    init(sequelize);
  }
  associateModels();
}

import {
  Area,
  AuditLog,
  Banner,
  Business,
  BusinessHours,
  BusinessImage,
  BusinessOwner,
  Category,
  Coupon,
  CouponRedemption,
  DeviceToken,
  Enquiry,
  HealthcareEvent,
  Notification,
  Offer,
  OfferImage,
  Permission,
  Referral,
  RefreshToken,
  Role,
  RolePermission,
  SavedBusiness,
  SavedOffer,
  User,
  UserIdentity,
  UserLocation,
  UserPreferences,
  UserRole,
  UserSession,
  VerificationToken,
} from './index';

/** Every association lives here so model files never import one another. */
export function associateModels(): void {
  // Identity and access
  User.belongsToMany(Role, { through: UserRole, foreignKey: 'userId', as: 'roles' });
  Role.belongsToMany(User, { through: UserRole, foreignKey: 'roleId', as: 'users' });
  Role.belongsToMany(Permission, {
    through: RolePermission,
    foreignKey: 'roleId',
    as: 'permissions',
  });
  Permission.belongsToMany(Role, {
    through: RolePermission,
    foreignKey: 'permissionId',
    as: 'roles',
  });

  User.hasMany(UserIdentity, { foreignKey: 'userId', as: 'identities' });
  UserIdentity.belongsTo(User, { foreignKey: 'userId', as: 'user' });
  User.hasMany(UserSession, { foreignKey: 'userId', as: 'sessions' });
  UserSession.belongsTo(User, { foreignKey: 'userId', as: 'user' });
  UserSession.hasMany(RefreshToken, { foreignKey: 'sessionId', as: 'refreshTokens' });
  RefreshToken.belongsTo(UserSession, { foreignKey: 'sessionId', as: 'session' });
  UserSession.hasMany(DeviceToken, { foreignKey: 'sessionId', as: 'deviceTokens' });
  DeviceToken.belongsTo(UserSession, { foreignKey: 'sessionId', as: 'session' });
  User.hasMany(DeviceToken, { foreignKey: 'userId', as: 'deviceTokens' });
  DeviceToken.belongsTo(User, { foreignKey: 'userId', as: 'user' });
  User.hasMany(VerificationToken, { foreignKey: 'userId', as: 'verificationTokens' });
  VerificationToken.belongsTo(User, { foreignKey: 'userId', as: 'user' });
  User.hasOne(UserPreferences, { foreignKey: 'userId', as: 'preferences' });
  UserPreferences.belongsTo(User, { foreignKey: 'userId', as: 'user' });
  User.hasMany(UserLocation, { foreignKey: 'userId', as: 'locations' });
  UserLocation.belongsTo(User, { foreignKey: 'userId', as: 'user' });
  UserLocation.belongsTo(Area, { foreignKey: 'areaId', as: 'area' });

  // Businesses
  Category.hasMany(Category, { foreignKey: 'parentId', as: 'children' });
  Category.belongsTo(Category, { foreignKey: 'parentId', as: 'parent' });
  Category.hasMany(Business, { foreignKey: 'categoryId', as: 'businesses' });
  Business.belongsTo(Category, { foreignKey: 'categoryId', as: 'category' });
  Area.hasMany(Business, { foreignKey: 'areaId', as: 'businesses' });
  Business.belongsTo(Area, { foreignKey: 'areaId', as: 'area' });
  Business.belongsTo(User, { foreignKey: 'reviewedBy', as: 'reviewer' });
  Business.belongsToMany(User, { through: BusinessOwner, foreignKey: 'businessId', as: 'owners' });
  User.belongsToMany(Business, { through: BusinessOwner, foreignKey: 'userId', as: 'businesses' });
  Business.hasMany(BusinessHours, { foreignKey: 'businessId', as: 'hours' });
  BusinessHours.belongsTo(Business, { foreignKey: 'businessId', as: 'business' });
  Business.hasMany(BusinessImage, { foreignKey: 'businessId', as: 'images' });
  BusinessImage.belongsTo(Business, { foreignKey: 'businessId', as: 'business' });

  // Offers and coupons
  Business.hasMany(Offer, { foreignKey: 'businessId', as: 'offers' });
  Offer.belongsTo(Business, { foreignKey: 'businessId', as: 'business' });
  Category.hasMany(Offer, { foreignKey: 'categoryId', as: 'offers' });
  Offer.belongsTo(Category, { foreignKey: 'categoryId', as: 'category' });
  Offer.belongsTo(User, { foreignKey: 'createdBy', as: 'creator' });
  Offer.hasMany(OfferImage, { foreignKey: 'offerId', as: 'images' });
  OfferImage.belongsTo(Offer, { foreignKey: 'offerId', as: 'offer' });
  Offer.hasMany(Coupon, { foreignKey: 'offerId', as: 'coupons' });
  Coupon.belongsTo(Offer, { foreignKey: 'offerId', as: 'offer' });
  User.hasMany(Coupon, { foreignKey: 'userId', as: 'coupons' });
  Coupon.belongsTo(User, { foreignKey: 'userId', as: 'user' });
  Coupon.hasOne(CouponRedemption, { foreignKey: 'couponId', as: 'redemption' });
  CouponRedemption.belongsTo(Coupon, { foreignKey: 'couponId', as: 'coupon' });
  Offer.hasMany(CouponRedemption, { foreignKey: 'offerId', as: 'redemptions' });
  CouponRedemption.belongsTo(Offer, { foreignKey: 'offerId', as: 'offer' });
  Business.hasMany(CouponRedemption, { foreignKey: 'businessId', as: 'redemptions' });
  CouponRedemption.belongsTo(Business, { foreignKey: 'businessId', as: 'business' });
  CouponRedemption.belongsTo(User, { foreignKey: 'redeemedBy', as: 'redeemer' });

  // Engagement
  User.belongsToMany(Offer, { through: SavedOffer, foreignKey: 'userId', as: 'savedOffers' });
  Offer.belongsToMany(User, { through: SavedOffer, foreignKey: 'offerId', as: 'savedBy' });
  User.belongsToMany(Business, {
    through: SavedBusiness,
    foreignKey: 'userId',
    as: 'savedBusinesses',
  });
  Business.belongsToMany(User, {
    through: SavedBusiness,
    foreignKey: 'businessId',
    as: 'savedBy',
  });
  Business.hasMany(HealthcareEvent, { foreignKey: 'businessId', as: 'healthcareEvents' });
  HealthcareEvent.belongsTo(Business, { foreignKey: 'businessId', as: 'business' });
  HealthcareEvent.belongsTo(Area, { foreignKey: 'areaId', as: 'area' });
  HealthcareEvent.belongsTo(User, { foreignKey: 'createdBy', as: 'creator' });
  Banner.belongsTo(Offer, { foreignKey: 'offerId', as: 'offer' });
  Banner.belongsTo(Category, { foreignKey: 'categoryId', as: 'category' });
  User.hasMany(Notification, { foreignKey: 'userId', as: 'notifications' });
  Notification.belongsTo(User, { foreignKey: 'userId', as: 'user' });
  User.hasMany(Enquiry, { foreignKey: 'userId', as: 'enquiries' });
  Enquiry.belongsTo(User, { foreignKey: 'userId', as: 'user' });
  Business.hasMany(Enquiry, { foreignKey: 'businessId', as: 'enquiries' });
  Enquiry.belongsTo(Business, { foreignKey: 'businessId', as: 'business' });
  Enquiry.belongsTo(Offer, { foreignKey: 'offerId', as: 'offer' });
  User.hasMany(Referral, { foreignKey: 'referrerId', as: 'referralsMade' });
  Referral.belongsTo(User, { foreignKey: 'referrerId', as: 'referrer' });
  Referral.belongsTo(User, { foreignKey: 'referredId', as: 'referred' });
  User.hasMany(AuditLog, { foreignKey: 'actorId', as: 'auditLogs' });
  AuditLog.belongsTo(User, { foreignKey: 'actorId', as: 'actor' });
}

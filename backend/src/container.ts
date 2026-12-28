import type { Redis } from 'ioredis';
import type { Logger } from 'pino';
import type { Sequelize } from 'sequelize';
import { createRateLimiter } from './common/middleware/rate-limit';
import { Cache } from './common/utils/cache';
import type { Env } from './config/env';
import type { Geocoder, GoogleIdentityVerifier } from './integrations/google';
import type { PushSender } from './integrations/push';
import type { ObjectStorage } from './integrations/storage';
import { AdminController } from './modules/admin/admin.controller';
import { AdminRepository } from './modules/admin/admin.repository';
import { adminRoutes } from './modules/admin/admin.routes';
import { AdminService } from './modules/admin/admin.service';
import { AuditService } from './modules/admin/audit.service';
import { AuthController } from './modules/auth/auth.controller';
import { AuthCookies } from './modules/auth/auth.cookies';
import { AuthRepository } from './modules/auth/auth.repository';
import { authRoutes } from './modules/auth/auth.routes';
import { AuthService } from './modules/auth/auth.service';
import { BannerController } from './modules/banners/banner.controller';
import { BannerRepository } from './modules/banners/banner.repository';
import { bannerRoutes } from './modules/banners/banner.routes';
import { BannerService } from './modules/banners/banner.service';
import { BusinessController } from './modules/businesses/business.controller';
import { BusinessMapper } from './modules/businesses/business.mapper';
import { BusinessRepository } from './modules/businesses/business.repository';
import { businessRoutes } from './modules/businesses/business.routes';
import { BusinessService } from './modules/businesses/business.service';
import { CategoryController } from './modules/categories/category.controller';
import { CategoryRepository } from './modules/categories/category.repository';
import { categoryRoutes } from './modules/categories/category.routes';
import { CategoryService } from './modules/categories/category.service';
import { CouponController } from './modules/coupons/coupon.controller';
import { CouponRepository } from './modules/coupons/coupon.repository';
import { couponRoutes } from './modules/coupons/coupon.routes';
import { CouponService } from './modules/coupons/coupon.service';
import { EnquiryController } from './modules/enquiries/enquiry.controller';
import { EnquiryRepository } from './modules/enquiries/enquiry.repository';
import { enquiryRoutes } from './modules/enquiries/enquiry.routes';
import { EnquiryService } from './modules/enquiries/enquiry.service';
import { HealthcareController } from './modules/healthcare/healthcare.controller';
import { HealthcareRepository } from './modules/healthcare/healthcare.repository';
import { healthcareRoutes } from './modules/healthcare/healthcare.routes';
import { HealthcareService } from './modules/healthcare/healthcare.service';
import { LocationController } from './modules/locations/location.controller';
import { LocationRepository } from './modules/locations/location.repository';
import { locationRoutes } from './modules/locations/location.routes';
import { LocationService } from './modules/locations/location.service';
import { NotificationController } from './modules/notifications/notification.controller';
import { NotificationRepository } from './modules/notifications/notification.repository';
import { notificationRoutes } from './modules/notifications/notification.routes';
import { NotificationService } from './modules/notifications/notification.service';
import { OfferController } from './modules/offers/offer.controller';
import { OfferMapper } from './modules/offers/offer.mapper';
import { OfferRepository } from './modules/offers/offer.repository';
import { offerRoutes } from './modules/offers/offer.routes';
import { OfferService } from './modules/offers/offer.service';
import { OfferViews } from './modules/offers/offer.views';
import { RedemptionController } from './modules/redemptions/redemption.controller';
import { RedemptionRepository } from './modules/redemptions/redemption.repository';
import { redemptionRoutes } from './modules/redemptions/redemption.routes';
import { RedemptionService } from './modules/redemptions/redemption.service';
import { SavedController } from './modules/saved/saved.controller';
import { SavedRepository } from './modules/saved/saved.repository';
import { savedRoutes } from './modules/saved/saved.routes';
import { SavedService } from './modules/saved/saved.service';
import { UploadController } from './modules/uploads/upload.controller';
import { uploadRoutes } from './modules/uploads/upload.routes';
import { UploadService } from './modules/uploads/upload.service';
import { ReferralRepository } from './modules/users/referral.repository';
import { UserController } from './modules/users/user.controller';
import { UserRepository } from './modules/users/user.repository';
import { userRoutes } from './modules/users/user.routes';
import { UserService } from './modules/users/user.service';
import type { JobQueue } from './queues/jobs';

export interface Infrastructure {
  env: Env;
  logger: Logger;
  sequelize: Sequelize;
  redis: Redis;
  jobs: JobQueue;
  storage: ObjectStorage;
  push: PushSender;
  google: GoogleIdentityVerifier;
  geocoder: Geocoder;
}

/** Builds every service once, wiring dependencies by hand. Tests pass fakes for integrations. */
export function createContainer(infra: Infrastructure) {
  const { env, logger, sequelize, redis, jobs, storage, push, google, geocoder } = infra;
  const cache = new Cache(redis, logger);
  const audit = new AuditService();
  const uploads = new UploadService(storage);
  const referrals = new ReferralRepository();

  const authRepository = new AuthRepository(sequelize);
  const auth = new AuthService({
    repository: authRepository,
    referrals,
    google,
    jobs,
    jwtSecret: env.JWT_SECRET,
    logger,
    webUrl: env.WEB_PUBLIC_URL,
  });
  const users = new UserService({
    users: new UserRepository(sequelize),
    referrals,
    authRepository,
    auth,
    uploads,
    google,
    webUrl: env.WEB_PUBLIC_URL,
  });

  const categories = new CategoryService(new CategoryRepository(), cache, audit);
  const locations = new LocationService(new LocationRepository(), cache, geocoder);

  const businessRepository = new BusinessRepository(sequelize);
  const businessMapper = new BusinessMapper(uploads);
  const businesses = new BusinessService({
    repository: businessRepository,
    mapper: businessMapper,
    categories,
    locations,
    authRepository,
    uploads,
    audit,
    jobs,
  });

  const offerRepository = new OfferRepository(sequelize);
  const offerMapper = new OfferMapper(uploads, businessMapper);
  const offerViews = new OfferViews(redis, logger);
  const offers = new OfferService({
    repository: offerRepository,
    mapper: offerMapper,
    views: offerViews,
    businesses,
    businessRepository,
    categories,
    uploads,
    audit,
    jobs,
  });

  const couponRepository = new CouponRepository(sequelize);
  const coupons = new CouponService(couponRepository);
  const redemptions = new RedemptionService({
    redemptions: new RedemptionRepository(),
    coupons: couponRepository,
    businesses,
    audit,
  });
  const healthcare = new HealthcareService({
    repository: new HealthcareRepository(sequelize),
    locations,
    uploads,
    audit,
    jobs,
  });
  const banners = new BannerService({
    repository: new BannerRepository(),
    offers: offerRepository,
    categories,
    uploads,
    audit,
    cache,
  });
  const saved = new SavedService({
    repository: new SavedRepository(sequelize),
    offers: offerRepository,
    offerMapper,
    businesses: businessRepository,
    businessService: businesses,
    businessMapper,
  });
  const notificationRepository = new NotificationRepository(sequelize);
  const notifications = new NotificationService({
    repository: notificationRepository,
    locations,
    push,
    audit,
    jobs,
  });
  const enquiries = new EnquiryService({
    repository: new EnquiryRepository(),
    businesses,
    businessRepository,
    offers: offerRepository,
    jobs,
  });
  const admin = new AdminService(new AdminRepository(sequelize), authRepository, audit);

  const limiter = createRateLimiter(redis);
  const cookies = new AuthCookies(env.NODE_ENV === 'production');
  const routers = [
    authRoutes(new AuthController(auth, cookies), limiter),
    userRoutes(new UserController(users, cookies), limiter),
    categoryRoutes(new CategoryController(categories)),
    locationRoutes(new LocationController(locations), limiter),
    bannerRoutes(new BannerController(banners)),
    offerRoutes(new OfferController(offers)),
    businessRoutes(new BusinessController(businesses)),
    healthcareRoutes(new HealthcareController(healthcare)),
    couponRoutes(new CouponController(coupons), limiter),
    redemptionRoutes(new RedemptionController(redemptions), limiter),
    savedRoutes(new SavedController(saved)),
    notificationRoutes(new NotificationController(notifications)),
    enquiryRoutes(new EnquiryController(enquiries), limiter),
    uploadRoutes(new UploadController(uploads), limiter),
    adminRoutes(new AdminController(admin)),
  ];

  return {
    auth,
    authRepository,
    offers,
    offerRepository,
    offerViews,
    notifications,
    notificationRepository,
    limiter,
    routers,
  };
}

export type Container = ReturnType<typeof createContainer>;

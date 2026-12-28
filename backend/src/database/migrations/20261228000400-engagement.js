'use strict';

const TABLES = [
  `CREATE TABLE saved_offers (
    user_id BIGINT UNSIGNED NOT NULL,
    offer_id BIGINT UNSIGNED NOT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (user_id, offer_id),
    CONSTRAINT fk_saved_offers_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_saved_offers_offer FOREIGN KEY (offer_id) REFERENCES offers (id) ON DELETE CASCADE
  )`,
  `CREATE TABLE saved_businesses (
    user_id BIGINT UNSIGNED NOT NULL,
    business_id BIGINT UNSIGNED NOT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (user_id, business_id),
    CONSTRAINT fk_saved_businesses_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_saved_businesses_business FOREIGN KEY (business_id) REFERENCES businesses (id) ON DELETE CASCADE
  )`,
  `CREATE TABLE healthcare_events (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    public_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    business_id BIGINT UNSIGNED NULL,
    area_id BIGINT UNSIGNED NOT NULL,
    created_by BIGINT UNSIGNED NULL,
    event_type ENUM('medical_camp','op_schedule') NOT NULL,
    title VARCHAR(150) NOT NULL,
    description TEXT NULL,
    organizer_name VARCHAR(150) NOT NULL,
    doctor_name VARCHAR(150) NULL,
    contact_phone VARCHAR(16) NULL,
    is_free TINYINT(1) NOT NULL DEFAULT 0,
    address VARCHAR(255) NOT NULL,
    latitude DECIMAL(9,6) NOT NULL,
    longitude DECIMAL(9,6) NOT NULL,
    location POINT GENERATED ALWAYS AS (ST_SRID(POINT(longitude, latitude), 4326)) STORED NOT NULL SRID 4326,
    image_key VARCHAR(255) NULL,
    status ENUM('draft','published','cancelled') NOT NULL DEFAULT 'draft',
    starts_at DATETIME(3) NOT NULL,
    ends_at DATETIME(3) NOT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    deleted_at DATETIME(3) NULL,
    UNIQUE KEY uq_healthcare_events_public_id (public_id),
    KEY ix_healthcare_events_status_ends (status, ends_at),
    SPATIAL KEY sx_healthcare_events_location (location),
    CONSTRAINT ck_healthcare_events_dates CHECK (ends_at > starts_at),
    CONSTRAINT ck_healthcare_events_latitude CHECK (latitude BETWEEN -90 AND 90),
    CONSTRAINT ck_healthcare_events_longitude CHECK (longitude BETWEEN -180 AND 180),
    CONSTRAINT fk_healthcare_events_business FOREIGN KEY (business_id) REFERENCES businesses (id) ON DELETE SET NULL,
    CONSTRAINT fk_healthcare_events_area FOREIGN KEY (area_id) REFERENCES areas (id) ON DELETE RESTRICT,
    CONSTRAINT fk_healthcare_events_creator FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
  )`,
  `CREATE TABLE banners (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    public_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    offer_id BIGINT UNSIGNED NULL,
    category_id BIGINT UNSIGNED NULL,
    title VARCHAR(100) NOT NULL,
    subtitle VARCHAR(150) NULL,
    cta_label VARCHAR(30) NOT NULL DEFAULT 'Shop Now',
    image_key VARCHAR(255) NULL,
    sort_order INT NOT NULL DEFAULT 0,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    starts_at DATETIME(3) NULL,
    ends_at DATETIME(3) NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    UNIQUE KEY uq_banners_public_id (public_id),
    KEY ix_banners_active_sort (is_active, sort_order),
    CONSTRAINT fk_banners_offer FOREIGN KEY (offer_id) REFERENCES offers (id) ON DELETE CASCADE,
    CONSTRAINT fk_banners_category FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE CASCADE
  )`,
  `CREATE TABLE notifications (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    public_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    user_id BIGINT UNSIGNED NOT NULL,
    type ENUM('new_deal','offer_expiring','medical_camp','saved_store_update','announcement','account') NOT NULL,
    title VARCHAR(150) NOT NULL,
    body VARCHAR(500) NOT NULL,
    data JSON NULL COMMENT 'Deep-link target',
    dedupe_key VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NULL COMMENT 'Stops a retried job notifying twice',
    read_at DATETIME(3) NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    UNIQUE KEY uq_notifications_public_id (public_id),
    UNIQUE KEY uq_notifications_dedupe (user_id, dedupe_key),
    KEY ix_notifications_user_created (user_id, created_at),
    CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
  )`,
  `CREATE TABLE enquiries (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    public_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    user_id BIGINT UNSIGNED NOT NULL,
    business_id BIGINT UNSIGNED NOT NULL,
    offer_id BIGINT UNSIGNED NULL,
    message VARCHAR(1000) NOT NULL,
    reply VARCHAR(1000) NULL,
    replied_at DATETIME(3) NULL,
    status ENUM('open','replied','closed') NOT NULL DEFAULT 'open',
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    UNIQUE KEY uq_enquiries_public_id (public_id),
    KEY ix_enquiries_user_created (user_id, created_at),
    KEY ix_enquiries_business_status (business_id, status, created_at),
    CONSTRAINT fk_enquiries_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_enquiries_business FOREIGN KEY (business_id) REFERENCES businesses (id) ON DELETE CASCADE,
    CONSTRAINT fk_enquiries_offer FOREIGN KEY (offer_id) REFERENCES offers (id) ON DELETE SET NULL
  )`,
  `CREATE TABLE referrals (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    referrer_id BIGINT UNSIGNED NOT NULL,
    referred_id BIGINT UNSIGNED NOT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    UNIQUE KEY uq_referrals_referred (referred_id),
    KEY ix_referrals_referrer (referrer_id, created_at),
    CONSTRAINT fk_referrals_referrer FOREIGN KEY (referrer_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_referrals_referred FOREIGN KEY (referred_id) REFERENCES users (id) ON DELETE CASCADE
  )`,
  `CREATE TABLE audit_logs (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    actor_id BIGINT UNSIGNED NULL,
    action VARCHAR(80) NOT NULL,
    entity_type VARCHAR(50) NOT NULL,
    entity_id VARCHAR(36) NULL COMMENT 'Public ID of the affected record',
    metadata JSON NULL,
    ip_address VARCHAR(45) NULL,
    request_id VARCHAR(64) NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    KEY ix_audit_logs_created (created_at),
    KEY ix_audit_logs_entity (entity_type, entity_id),
    KEY ix_audit_logs_actor (actor_id, created_at),
    CONSTRAINT fk_audit_logs_actor FOREIGN KEY (actor_id) REFERENCES users (id) ON DELETE SET NULL
  )`,
];

const NAMES = [
  'saved_offers',
  'saved_businesses',
  'healthcare_events',
  'banners',
  'notifications',
  'enquiries',
  'referrals',
  'audit_logs',
];

module.exports = {
  async up(queryInterface) {
    for (const sql of TABLES) await queryInterface.sequelize.query(sql);
  },
  async down(queryInterface) {
    for (const name of [...NAMES].reverse()) await queryInterface.dropTable(name);
  },
};

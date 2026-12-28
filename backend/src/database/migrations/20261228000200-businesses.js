'use strict';

const TABLES = [
  `CREATE TABLE categories (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    parent_id BIGINT UNSIGNED NULL,
    slug VARCHAR(80) NOT NULL,
    name VARCHAR(80) NOT NULL,
    name_te VARCHAR(80) NULL,
    name_hi VARCHAR(80) NULL,
    icon VARCHAR(50) NOT NULL,
    sort_order INT NOT NULL DEFAULT 0,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    deleted_at DATETIME(3) NULL,
    UNIQUE KEY uq_categories_slug (slug),
    KEY ix_categories_active_sort (is_active, sort_order),
    CONSTRAINT fk_categories_parent FOREIGN KEY (parent_id) REFERENCES categories (id) ON DELETE RESTRICT
  )`,
  `CREATE TABLE areas (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    slug VARCHAR(80) NOT NULL,
    name VARCHAR(80) NOT NULL,
    state VARCHAR(80) NOT NULL,
    latitude DECIMAL(9,6) NOT NULL,
    longitude DECIMAL(9,6) NOT NULL,
    sort_order INT NOT NULL DEFAULT 0,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    UNIQUE KEY uq_areas_slug (slug)
  )`,
  `CREATE TABLE user_locations (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    public_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    user_id BIGINT UNSIGNED NOT NULL,
    area_id BIGINT UNSIGNED NULL,
    label VARCHAR(80) NOT NULL,
    latitude DECIMAL(9,6) NOT NULL,
    longitude DECIMAL(9,6) NOT NULL,
    is_default TINYINT(1) NOT NULL DEFAULT 0,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    UNIQUE KEY uq_user_locations_public_id (public_id),
    CONSTRAINT fk_user_locations_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_user_locations_area FOREIGN KEY (area_id) REFERENCES areas (id) ON DELETE SET NULL
  )`,
  `CREATE TABLE businesses (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    public_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    category_id BIGINT UNSIGNED NOT NULL,
    area_id BIGINT UNSIGNED NOT NULL,
    name VARCHAR(150) NOT NULL,
    description TEXT NULL,
    phone VARCHAR(16) NOT NULL,
    email VARCHAR(254) NULL,
    website VARCHAR(255) NULL,
    address VARCHAR(255) NOT NULL,
    pincode CHAR(6) NOT NULL,
    latitude DECIMAL(9,6) NOT NULL,
    longitude DECIMAL(9,6) NOT NULL,
    location POINT GENERATED ALWAYS AS (ST_SRID(POINT(longitude, latitude), 4326)) STORED NOT NULL SRID 4326,
    logo_key VARCHAR(255) NULL,
    cover_key VARCHAR(255) NULL,
    status ENUM('pending','approved','rejected','suspended') NOT NULL DEFAULT 'pending',
    status_reason VARCHAR(500) NULL,
    reviewed_by BIGINT UNSIGNED NULL,
    reviewed_at DATETIME(3) NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    deleted_at DATETIME(3) NULL,
    UNIQUE KEY uq_businesses_public_id (public_id),
    KEY ix_businesses_status_category (status, category_id),
    KEY ix_businesses_status_created (status, created_at),
    SPATIAL KEY sx_businesses_location (location),
    FULLTEXT KEY ft_businesses_search (name, description),
    CONSTRAINT ck_businesses_latitude CHECK (latitude BETWEEN -90 AND 90),
    CONSTRAINT ck_businesses_longitude CHECK (longitude BETWEEN -180 AND 180),
    CONSTRAINT fk_businesses_category FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE RESTRICT,
    CONSTRAINT fk_businesses_area FOREIGN KEY (area_id) REFERENCES areas (id) ON DELETE RESTRICT,
    CONSTRAINT fk_businesses_reviewer FOREIGN KEY (reviewed_by) REFERENCES users (id) ON DELETE SET NULL
  )`,
  `CREATE TABLE business_owners (
    business_id BIGINT UNSIGNED NOT NULL,
    user_id BIGINT UNSIGNED NOT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (business_id, user_id),
    CONSTRAINT fk_business_owners_business FOREIGN KEY (business_id) REFERENCES businesses (id) ON DELETE CASCADE,
    CONSTRAINT fk_business_owners_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
  )`,
  `CREATE TABLE business_hours (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    business_id BIGINT UNSIGNED NOT NULL,
    day_of_week TINYINT UNSIGNED NOT NULL COMMENT '0 = Sunday',
    opens_at TIME NOT NULL COMMENT 'Local time (Asia/Kolkata)',
    closes_at TIME NOT NULL COMMENT 'Earlier than opens_at means it closes after midnight',
    UNIQUE KEY uq_business_hours_slot (business_id, day_of_week, opens_at),
    CONSTRAINT ck_business_hours_day CHECK (day_of_week BETWEEN 0 AND 6),
    CONSTRAINT fk_business_hours_business FOREIGN KEY (business_id) REFERENCES businesses (id) ON DELETE CASCADE
  )`,
  `CREATE TABLE business_images (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    business_id BIGINT UNSIGNED NOT NULL,
    image_key VARCHAR(255) NOT NULL,
    sort_order INT NOT NULL DEFAULT 0,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    KEY ix_business_images_order (business_id, sort_order),
    CONSTRAINT fk_business_images_business FOREIGN KEY (business_id) REFERENCES businesses (id) ON DELETE CASCADE
  )`,
];

const NAMES = [
  'categories',
  'areas',
  'user_locations',
  'businesses',
  'business_owners',
  'business_hours',
  'business_images',
];

module.exports = {
  async up(queryInterface) {
    for (const sql of TABLES) await queryInterface.sequelize.query(sql);
  },
  async down(queryInterface) {
    for (const name of [...NAMES].reverse()) await queryInterface.dropTable(name);
  },
};

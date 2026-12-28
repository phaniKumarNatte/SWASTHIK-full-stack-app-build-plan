'use strict';

const TABLES = [
  `CREATE TABLE offers (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    public_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    business_id BIGINT UNSIGNED NOT NULL,
    category_id BIGINT UNSIGNED NOT NULL,
    created_by BIGINT UNSIGNED NULL,
    title VARCHAR(150) NOT NULL,
    description TEXT NOT NULL,
    discount_type ENUM('percentage','flat','other') NOT NULL,
    discount_value DECIMAL(10,2) NULL,
    discount_label VARCHAR(40) NOT NULL COMMENT 'Badge text, e.g. 50% OFF',
    min_bill_amount DECIMAL(10,2) NULL,
    applies_dine_in TINYINT(1) NOT NULL DEFAULT 0,
    applies_takeaway TINYINT(1) NOT NULL DEFAULT 0,
    applies_in_store TINYINT(1) NOT NULL DEFAULT 1,
    terms JSON NOT NULL COMMENT 'Array of strings',
    status ENUM('draft','active','paused','expired') NOT NULL DEFAULT 'draft',
    starts_at DATETIME(3) NOT NULL,
    expires_at DATETIME(3) NOT NULL,
    max_redemptions INT UNSIGNED NULL,
    per_user_limit INT UNSIGNED NOT NULL DEFAULT 1,
    redemption_count INT UNSIGNED NOT NULL DEFAULT 0,
    save_count INT UNSIGNED NOT NULL DEFAULT 0,
    view_count INT UNSIGNED NOT NULL DEFAULT 0,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    deleted_at DATETIME(3) NULL,
    UNIQUE KEY uq_offers_public_id (public_id),
    KEY ix_offers_status_expires (status, expires_at),
    KEY ix_offers_category_status (category_id, status, expires_at),
    KEY ix_offers_business_status (business_id, status),
    FULLTEXT KEY ft_offers_search (title, description),
    CONSTRAINT ck_offers_dates CHECK (expires_at > starts_at),
    CONSTRAINT ck_offers_discount CHECK (
      (discount_type = 'other' AND discount_value IS NULL)
      OR (discount_type = 'flat' AND discount_value IS NOT NULL AND discount_value > 0)
      OR (discount_type = 'percentage' AND discount_value IS NOT NULL AND discount_value > 0 AND discount_value <= 100)
    ),
    CONSTRAINT ck_offers_limits CHECK (
      per_user_limit >= 1 AND (max_redemptions IS NULL OR redemption_count <= max_redemptions)
    ),
    CONSTRAINT fk_offers_business FOREIGN KEY (business_id) REFERENCES businesses (id) ON DELETE RESTRICT,
    CONSTRAINT fk_offers_category FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE RESTRICT,
    CONSTRAINT fk_offers_creator FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
  )`,
  `CREATE TABLE offer_images (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    offer_id BIGINT UNSIGNED NOT NULL,
    image_key VARCHAR(255) NOT NULL,
    sort_order INT NOT NULL DEFAULT 0,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    KEY ix_offer_images_order (offer_id, sort_order),
    CONSTRAINT fk_offer_images_offer FOREIGN KEY (offer_id) REFERENCES offers (id) ON DELETE CASCADE
  )`,
  `CREATE TABLE coupons (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    public_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    offer_id BIGINT UNSIGNED NOT NULL,
    user_id BIGINT UNSIGNED NULL COMMENT 'NULL once the account is deleted',
    sequence_no INT UNSIGNED NOT NULL DEFAULT 1 COMMENT 'Nth coupon of this offer for this user',
    code VARCHAR(16) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    status ENUM('issued','redeemed','void') NOT NULL DEFAULT 'issued',
    redeemed_at DATETIME(3) NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    UNIQUE KEY uq_coupons_public_id (public_id),
    UNIQUE KEY uq_coupons_code (code),
    UNIQUE KEY uq_coupons_offer_user_seq (offer_id, user_id, sequence_no),
    KEY ix_coupons_user_status (user_id, status, created_at),
    CONSTRAINT ck_coupons_redeemed CHECK ((status = 'redeemed') = (redeemed_at IS NOT NULL)),
    CONSTRAINT fk_coupons_offer FOREIGN KEY (offer_id) REFERENCES offers (id) ON DELETE RESTRICT,
    CONSTRAINT fk_coupons_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
  )`,
  `CREATE TABLE coupon_redemptions (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    public_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    coupon_id BIGINT UNSIGNED NOT NULL,
    offer_id BIGINT UNSIGNED NOT NULL,
    business_id BIGINT UNSIGNED NOT NULL,
    redeemed_by BIGINT UNSIGNED NULL COMMENT 'Business user who accepted the coupon',
    bill_amount DECIMAL(10,2) NULL,
    redeemed_at DATETIME(3) NOT NULL,
    UNIQUE KEY uq_coupon_redemptions_public_id (public_id),
    UNIQUE KEY uq_coupon_redemptions_coupon (coupon_id),
    KEY ix_coupon_redemptions_business (business_id, redeemed_at),
    KEY ix_coupon_redemptions_offer (offer_id, redeemed_at),
    CONSTRAINT fk_coupon_redemptions_coupon FOREIGN KEY (coupon_id) REFERENCES coupons (id) ON DELETE RESTRICT,
    CONSTRAINT fk_coupon_redemptions_offer FOREIGN KEY (offer_id) REFERENCES offers (id) ON DELETE RESTRICT,
    CONSTRAINT fk_coupon_redemptions_business FOREIGN KEY (business_id) REFERENCES businesses (id) ON DELETE RESTRICT,
    CONSTRAINT fk_coupon_redemptions_redeemer FOREIGN KEY (redeemed_by) REFERENCES users (id) ON DELETE SET NULL
  )`,
];

const NAMES = ['offers', 'offer_images', 'coupons', 'coupon_redemptions'];

module.exports = {
  async up(queryInterface) {
    for (const sql of TABLES) await queryInterface.sequelize.query(sql);
  },
  async down(queryInterface) {
    for (const name of [...NAMES].reverse()) await queryInterface.dropTable(name);
  },
};

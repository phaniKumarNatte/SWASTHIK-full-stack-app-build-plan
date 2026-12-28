'use strict';

const PERMISSIONS = {
  'users.manage': 'View, suspend and restore customer accounts',
  'admins.manage': 'Grant and revoke admin roles',
  'businesses.review': 'Approve, reject and suspend businesses',
  'categories.manage': 'Create and edit categories',
  'offers.moderate': 'Edit, pause and remove any offer',
  'banners.manage': 'Manage home screen banners',
  'healthcare.manage': 'Manage healthcare events',
  'redemptions.view': 'View all coupon redemptions',
  'notifications.send': 'Send announcements',
  'activity.view': 'View audit logs and platform statistics',
  'business.operate': 'Run an owned business: profile, offers and redemptions',
};

const ADMIN_PERMISSIONS = Object.keys(PERMISSIONS).filter(
  (name) => name !== 'admins.manage' && name !== 'business.operate',
);

const ROLES = {
  customer: { description: 'Mobile app user', permissions: [] },
  business_owner: { description: 'Runs one or more businesses', permissions: ['business.operate'] },
  admin: { description: 'Platform operations', permissions: ADMIN_PERMISSIONS },
  super_admin: {
    description: 'Full platform control, including other admins',
    permissions: [...ADMIN_PERMISSIONS, 'admins.manage'],
  },
};

// Safe to run repeatedly: existing rows are updated in place.
module.exports = {
  async up({ sequelize }) {
    await sequelize.transaction(async (transaction) => {
      for (const [name, description] of Object.entries(PERMISSIONS)) {
        await sequelize.query(
          `INSERT INTO permissions (name, description) VALUES (:name, :description) AS new
           ON DUPLICATE KEY UPDATE description = new.description`,
          { replacements: { name, description }, transaction },
        );
      }
      for (const [name, { description, permissions }] of Object.entries(ROLES)) {
        await sequelize.query(
          `INSERT INTO roles (name, description) VALUES (:name, :description) AS new
           ON DUPLICATE KEY UPDATE description = new.description`,
          { replacements: { name, description }, transaction },
        );
        if (permissions.length === 0) continue;
        await sequelize.query(
          `INSERT IGNORE INTO role_permissions (role_id, permission_id)
           SELECT r.id, p.id FROM roles r JOIN permissions p ON p.name IN (:permissions)
           WHERE r.name = :name`,
          { replacements: { name, permissions }, transaction },
        );
      }
    });
  },
  async down() {
    throw new Error('Reference data is not removed: users and businesses depend on it');
  },
};

'use strict';

// Lets the push worker page through one campaign's recipients without scanning the table.
module.exports = {
  up: (queryInterface) =>
    queryInterface.addIndex('notifications', ['dedupe_key', 'id'], {
      name: 'ix_notifications_dedupe_id',
    }),
  down: (queryInterface) =>
    queryInterface.removeIndex('notifications', 'ix_notifications_dedupe_id'),
};

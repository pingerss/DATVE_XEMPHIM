'use strict';
const bcrypt = require('bcryptjs');

module.exports = {
  async up(queryInterface) {
    const passwordHash = await bcrypt.hash('Admin@123456', 12);

    await queryInterface.bulkDelete('users', { email: 'admin@cinema.com' });

    await queryInterface.bulkInsert('users', [
      {
        email: 'admin@cinema.com',
        phone: '0901234567',
        full_name: 'Super Admin',
        password_hash: passwordHash,
        role: 'admin',
        oauth_provider: 'local',
        is_active: true,
        is_verified: true,
        created_at: new Date(),
        updated_at: new Date(),
      }
    ], {});
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('users', { email: 'admin@cinema.com' });
  }
};
'use strict';
const bcrypt = require('bcryptjs');

module.exports = {
  async up(queryInterface) {
    const passwordHash = await bcrypt.hash('Admin@123456', 12);

    await queryInterface.sequelize.query('SET FOREIGN_KEY_CHECKS = 0;');
    await queryInterface.bulkDelete('users', { email: 'admin@cinema.com' });
    await queryInterface.sequelize.query('SET FOREIGN_KEY_CHECKS = 1;');

    await queryInterface.bulkInsert('users', [
      {
        email: 'admin@cinema.com',
        phone: '0901234567',
        full_name: 'Super Admin',
        password_hash: passwordHash,
        role: 'dev',
        oauth_provider: 'local',
        is_active: true,
        is_verified: true,
        created_at: new Date(),
        updated_at: new Date(),
      }
    ], {});
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query('SET FOREIGN_KEY_CHECKS = 0;');
    await queryInterface.bulkDelete('users', { email: 'admin@cinema.com' });
    await queryInterface.sequelize.query('SET FOREIGN_KEY_CHECKS = 1;');
  }
};
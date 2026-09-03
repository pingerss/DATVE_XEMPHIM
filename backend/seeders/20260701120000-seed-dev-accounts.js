'use strict';
const bcrypt = require('bcryptjs');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const passwordHash = await bcrypt.hash('Dev@123456', 12);

    await queryInterface.bulkInsert('users', [
      {
        id: 10,
        email: 'dev@cinema.vn',
        phone: '0900000001',
        full_name: 'Dev Admin',
        password_hash: passwordHash,
        role: 'dev',
        oauth_provider: 'local',
        is_active: true,
        is_verified: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        id: 11,
        email: 'investor@cinema.vn',
        phone: '0900000002',
        full_name: 'Nhà Đầu Tư',
        password_hash: passwordHash,
        role: 'investor',
        oauth_provider: 'local',
        is_active: true,
        is_verified: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        id: 12,
        email: 'staff_hanoi@cinema.vn',
        phone: '0900000003',
        full_name: 'Nhân viên Hà Nội',
        password_hash: passwordHash,
        role: 'cinema_staff',
        oauth_provider: 'local',
        is_active: true,
        is_verified: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        id: 13,
        email: 'staff_hcm@cinema.vn',
        phone: '0900000004',
        full_name: 'Nhân viên TP.HCM',
        password_hash: passwordHash,
        role: 'cinema_staff',
        oauth_provider: 'local',
        is_active: true,
        is_verified: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
    ], { ignoreDuplicates: true });

    await queryInterface.bulkInsert('staff_assignments', [
      {
        user_id: 12,
        cluster_id: 1, // CGV Vincom Center Bà Triệu (Hà Nội)
        is_active: true,
        created_at: new Date(),
      },
      {
        user_id: 13,
        cluster_id: 2, // Lotte Cinema Landmark 81 (TP. Hồ Chí Minh)
        is_active: true,
        created_at: new Date(),
      },
    ], { ignoreDuplicates: true });
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('staff_assignments', {
      user_id: { [require('sequelize').Op.in]: [12, 13] },
    });
    await queryInterface.bulkDelete('users', {
      email: { [require('sequelize').Op.in]: ['dev@cinema.vn', 'investor@cinema.vn', 'staff_hanoi@cinema.vn', 'staff_hcm@cinema.vn'] },
    });
  },
};

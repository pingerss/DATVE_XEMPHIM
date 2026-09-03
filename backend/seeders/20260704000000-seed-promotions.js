'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const validFrom = new Date();
    const validTo = new Date();
    validTo.setFullYear(validTo.getFullYear() + 1); // Có hiệu lực trong 1 năm

    await queryInterface.sequelize.query('SET FOREIGN_KEY_CHECKS = 0;');
    await queryInterface.bulkDelete('promotions', null, {});
    await queryInterface.sequelize.query('SET FOREIGN_KEY_CHECKS = 1;');

    await queryInterface.bulkInsert('promotions', [
      {
        id: 1,
        code: 'CINE20',
        name: 'Giảm giá 20% tổng hóa đơn',
        description: 'Giảm ngay 20% cho mỗi giao dịch đặt vé online, tối đa 50k.',
        type: 'percent',
        value: 20.00,
        min_seats: 1,
        min_booking_amount: 100000,
        applicable_weekday: null,
        applicable_movie_id: null,
        max_discount: 50000,
        max_uses: 1000,
        max_uses_per_user: 1,
        used_count: 0,
        is_member_only: false,
        is_active: true,
        valid_from: validFrom,
        valid_to: validTo,
        created_at: new Date(),
      },
      {
        id: 2,
        code: 'KM100',
        name: 'Tri ân khách hàng - Giảm 100k',
        description: 'Mã giảm giá trực tiếp 100.000đ khi đặt vé từ 200.000đ.',
        type: 'fixed',
        value: 100000.00,
        min_seats: 1,
        min_booking_amount: 200000,
        applicable_weekday: null,
        applicable_movie_id: null,
        max_discount: 100000,
        max_uses: 500,
        max_uses_per_user: 1,
        used_count: 0,
        is_member_only: false,
        is_active: true,
        valid_from: validFrom,
        valid_to: validTo,
        created_at: new Date(),
      },
    ], {});
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query('SET FOREIGN_KEY_CHECKS = 0;');
    await queryInterface.bulkDelete('promotions', null, {});
    await queryInterface.sequelize.query('SET FOREIGN_KEY_CHECKS = 1;');
  }
};

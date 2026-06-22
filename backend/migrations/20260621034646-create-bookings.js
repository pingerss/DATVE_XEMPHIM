'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('bookings', {
      id: {
        type: Sequelize.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
      },
      booking_code: {
        type: Sequelize.STRING(20),
        unique: true,
        allowNull: false,
        comment: 'Mã đặt vé dạng: BK20240601XXXXX',
      },
      user_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'users', key: 'id' },
      },
      screening_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'screenings', key: 'id' },
      },
      status: {
        type: Sequelize.ENUM('pending', 'confirmed', 'cancelled', 'expired', 'refunded'),
        defaultValue: 'pending',
        allowNull: false,
        comment: 'pending=chờ TT, confirmed=đã TT, cancelled=đã hủy',
      },
      seats_count: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      tickets_amount: {
        type: Sequelize.DECIMAL(15, 0),
        defaultValue: 0,
        comment: 'Tổng tiền vé (chưa giảm giá)',
      },
      fnb_amount: {
        type: Sequelize.DECIMAL(15, 0),
        defaultValue: 0,
        comment: 'Tổng tiền F&B',
      },
      discount_amount: {
        type: Sequelize.DECIMAL(15, 0),
        defaultValue: 0,
        comment: 'Tổng tiền được giảm',
      },
      final_amount: {
        type: Sequelize.DECIMAL(15, 0),
        defaultValue: 0,
        comment: 'Số tiền thực tế cần thanh toán',
      },
      qr_master: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'QR tổng hợp cho toàn bộ booking',
      },
      cancel_reason: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      cancelled_by: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        comment: 'Null = tự hủy, có giá trị = admin/staff hủy',
      },
      booked_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      expires_at: {
        type: Sequelize.DATE,
        allowNull: false,
        comment: 'Booking hết hạn sau 10 phút nếu chưa thanh toán',
      },
      cancel_deadline: {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'Hạn cuối được hủy vé (thường trước giờ chiếu 2 tiếng)',
      },
      confirmed_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      cancelled_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
    });

    await queryInterface.addIndex('bookings', ['booking_code']);
    await queryInterface.addIndex('bookings', ['user_id', 'status']);
    await queryInterface.addIndex('bookings', ['screening_id']);
    await queryInterface.addIndex('bookings', ['expires_at']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('bookings');
  }
};
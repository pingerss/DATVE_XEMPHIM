'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('tickets', {
      id: {
        type: Sequelize.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
      },
      booking_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'bookings', key: 'id' },
        onDelete: 'CASCADE',
      },
      seat_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'seats', key: 'id' },
      },
      seat_label: {
        type: Sequelize.STRING(10),
        allowNull: false,
        comment: 'VD: G7, H12 (lưu snapshot tại thời điểm đặt)',
      },
      seat_type: {
        type: Sequelize.ENUM('standard', 'vip', 'couple', 'disabled'),
        allowNull: false,
      },
      price: {
        type: Sequelize.DECIMAL(12, 0),
        allowNull: false,
        comment: 'Giá vé tại thời điểm đặt (snapshot)',
      },
      qr_code: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Nội dung QR code dạng JSON mã hóa',
      },
      qr_image_url: {
        type: Sequelize.STRING(500),
        allowNull: true,
        comment: 'URL ảnh QR đã tạo sẵn',
      },
      share_token: {
        type: Sequelize.STRING(100),
        unique: true,
        allowNull: true,
        comment: 'Token để chia sẻ vé cho người khác (Smart Ticket Split)',
      },
      status: {
        type: Sequelize.ENUM('active', 'used', 'cancelled', 'transferred'),
        defaultValue: 'active',
      },
      is_checked_in: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      checked_in_by: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        comment: 'Staff thực hiện check-in',
      },
      checked_in_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
    });

    // Mỗi ghế chỉ đặt 1 lần trong 1 booking
    await queryInterface.addConstraint('tickets', {
      fields: ['booking_id', 'seat_id'],
      type: 'unique',
      name: 'unique_booking_seat',
    });
    await queryInterface.addIndex('tickets', ['booking_id']);
    await queryInterface.addIndex('tickets', ['share_token']);
    await queryInterface.addIndex('tickets', ['is_checked_in']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('tickets');
  }
};
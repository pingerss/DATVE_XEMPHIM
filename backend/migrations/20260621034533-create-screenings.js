'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('screenings', {
      id: {
        type: Sequelize.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
      },
      movie_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'movies', key: 'id' },
      },
      room_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'rooms', key: 'id' },
      },
      start_time: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      end_time: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      base_price: {
        type: Sequelize.DECIMAL(12, 0),
        allowNull: false,
        comment: 'Giá gốc cho ghế standard (VNĐ)',
      },
      is_last_minute_deal: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
        comment: 'Bật chế độ giá rẻ phút cuối',
      },
      deal_price: {
        type: Sequelize.DECIMAL(12, 0),
        allowNull: true,
        comment: 'Giá deal phút cuối',
      },
      deal_threshold_pct: {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: 'Kích hoạt deal khi còn X% ghế trống. VD: 30 = còn 30% ghế',
      },
      deal_window_min: {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: 'Kích hoạt deal khi còn X phút trước giờ chiếu. VD: 60',
      },
      status: {
        type: Sequelize.ENUM('scheduled', 'ongoing', 'finished', 'cancelled'),
        defaultValue: 'scheduled',
      },
      cancelled_reason: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      created_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updated_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'),
      },
    });

    // Ràng buộc: không có 2 suất chiếu cùng phòng, cùng giờ
    await queryInterface.addConstraint('screenings', {
      fields: ['room_id', 'start_time'],
      type: 'unique',
      name: 'unique_room_time',
    });
    await queryInterface.addIndex('screenings', ['movie_id', 'start_time']);
    await queryInterface.addIndex('screenings', ['room_id', 'start_time']);
    await queryInterface.addIndex('screenings', ['status']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('screenings');
  }
};
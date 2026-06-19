'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('seats', {
      id: {
        type: Sequelize.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
      },
      room_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'rooms', key: 'id' },
        onDelete: 'CASCADE',
      },
      row_label: {
        type: Sequelize.CHAR(2),
        allowNull: false,
        comment: 'Ký tự hàng ghế: A, B, C... hoặc AA, AB cho phòng lớn',
      },
      col_number: {
        type: Sequelize.INTEGER,
        allowNull: false,
        comment: 'Số cột: 1, 2, 3...',
      },
      seat_type: {
        type: Sequelize.ENUM('standard', 'vip', 'couple', 'disabled'),
        defaultValue: 'standard',
        allowNull: false,
      },
      price_modifier: {
        type: Sequelize.DECIMAL(4, 2),
        defaultValue: 1.00,
        comment: 'Hệ số giá: 1.0=standard, 1.5=vip, 2.0=couple',
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
        comment: 'false = ghế bị hỏng/tạm ngưng',
      },
    });

    // Unique constraint: mỗi phòng không có 2 ghế cùng vị trí
    await queryInterface.addConstraint('seats', {
      fields: ['room_id', 'row_label', 'col_number'],
      type: 'unique',
      name: 'unique_seat_per_room',
    });

    await queryInterface.addIndex('seats', ['room_id']);
    await queryInterface.addIndex('seats', ['seat_type']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('seats');
  }
};
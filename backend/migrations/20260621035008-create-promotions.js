'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('promotions', {
      id: {
        type: Sequelize.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
      },
      code: {
        type: Sequelize.STRING(50),
        unique: true,
        allowNull: false,
        comment: 'Mã KM dạng: SUMMER2024, CGVVIP',
      },
      name: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      type: {
        type: Sequelize.ENUM('percent', 'fixed', 'free_fnb', 'buy_x_get_y'),
        allowNull: false,
        comment: 'percent=%, fixed=số tiền cố định',
      },
      value: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: false,
        comment: 'Nếu type=percent: giá trị % (VD: 20 = giảm 20%). Nếu fixed: số tiền VNĐ',
      },
      min_seats: {
        type: Sequelize.INTEGER,
        defaultValue: 1,
        comment: 'Áp dụng khi mua ít nhất X ghế',
      },
      min_booking_amount: {
        type: Sequelize.DECIMAL(15, 0),
        defaultValue: 0,
        comment: 'Áp dụng khi tổng đơn >= X VNĐ',
      },
      applicable_weekday: {
        type: Sequelize.TINYINT,
        allowNull: true,
        comment: 'Null=mọi ngày, 0=CN, 1=T2...6=T7',
      },
      applicable_movie_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        references: { model: 'movies', key: 'id' },
        comment: 'Null = áp dụng cho tất cả phim',
      },
      max_discount: {
        type: Sequelize.DECIMAL(15, 0),
        allowNull: true,
        comment: 'Giảm tối đa X VNĐ (cho loại percent)',
      },
      max_uses: {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: 'Null = không giới hạn',
      },
      max_uses_per_user: {
        type: Sequelize.INTEGER,
        defaultValue: 1,
      },
      used_count: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },
      is_member_only: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
        comment: 'Chỉ thành viên mới dùng được',
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
      },
      valid_from: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      valid_to: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      created_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('promotions', ['code']);
    await queryInterface.addIndex('promotions', ['is_active', 'valid_from', 'valid_to']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('promotions');
  }
};
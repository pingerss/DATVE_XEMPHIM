'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('fnb_items', {
      id: {
        type: Sequelize.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
      },
      category_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'fnb_categories', key: 'id' },
      },
      name: {
        type: Sequelize.STRING(150),
        allowNull: false,
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      price: {
        type: Sequelize.DECIMAL(12, 0),
        allowNull: false,
      },
      image_url: {
        type: Sequelize.STRING(500),
        allowNull: true,
      },
      min_seats: {
        type: Sequelize.INTEGER,
        defaultValue: 1,
        comment: 'Mua tối thiểu khi đặt X ghế trở lên',
      },
      max_seats: {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: 'Null = không giới hạn',
      },
      is_combo: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
        comment: 'true = combo (gồm nhiều món)',
      },
      is_featured: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
        comment: 'Hiển thị nổi bật ở đầu danh sách',
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
      },
      sort_order: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },
    });

    await queryInterface.addIndex('fnb_items', ['category_id']);
    await queryInterface.addIndex('fnb_items', ['is_active']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('fnb_items');
  }
};
'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('banners', {
      id: {
        type: Sequelize.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
      },
      title: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      image_url: {
        type: Sequelize.STRING(500),
        allowNull: false,
        comment: 'Ảnh desktop',
      },
      mobile_image_url: {
        type: Sequelize.STRING(500),
        allowNull: true,
        comment: 'Ảnh mobile (tỷ lệ khác)',
      },
      link_url: {
        type: Sequelize.STRING(500),
        allowNull: true,
        comment: 'URL khi click vào banner',
      },
      link_target: {
        type: Sequelize.ENUM('movie', 'promotion', 'external', 'none'),
        defaultValue: 'none',
      },
      link_ref_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: 'ID của movie/promotion nếu link_target là movie/promotion',
      },
      position: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
        comment: 'Thứ tự hiển thị (0 = đầu tiên)',
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
      },
      start_at: {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'Bắt đầu hiển thị',
      },
      end_at: {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'Kết thúc hiển thị (null = không giới hạn)',
      },
      created_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('banners', ['is_active', 'position']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('banners');
  }
};
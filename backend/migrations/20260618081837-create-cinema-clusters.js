'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('cinema_clusters', {
      id: {
        type: Sequelize.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
      },
      name: {
        type: Sequelize.STRING(100),
        allowNull: false,
        comment: 'VD: CGV Vincom Center',
      },
      slug: {
        type: Sequelize.STRING(150),
        unique: true,
        allowNull: false,
        comment: 'VD: cgv-vincom-center',
      },
      address: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      district: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      city: {
        type: Sequelize.STRING(100),
        allowNull: false,
        comment: 'VD: Hà Nội, TP. Hồ Chí Minh',
      },
      hotline: {
        type: Sequelize.STRING(20),
        allowNull: true,
      },
      image_url: {
        type: Sequelize.STRING(500),
        allowNull: true,
        comment: 'Ảnh đại diện của cụm rạp',
      },
      images: {
        type: Sequelize.JSON,
        allowNull: true,
        comment: 'Mảng URL ảnh gallery: ["url1", "url2"]',
      },
      lat: {
        type: Sequelize.DECIMAL(10, 8),
        allowNull: true,
        comment: 'Vĩ độ cho Google Maps',
      },
      lng: {
        type: Sequelize.DECIMAL(11, 8),
        allowNull: true,
        comment: 'Kinh độ cho Google Maps',
      },
      amenities: {
        type: Sequelize.JSON,
        allowNull: true,
        comment: 'Tiện ích: ["parking", "food_court", "atm"]',
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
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

    await queryInterface.addIndex('cinema_clusters', ['slug']);
    await queryInterface.addIndex('cinema_clusters', ['city']);
    await queryInterface.addIndex('cinema_clusters', ['is_active']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('cinema_clusters');
  }
};
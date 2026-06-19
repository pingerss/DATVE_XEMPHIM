'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('rooms', {
      id: {
        type: Sequelize.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
      },
      cluster_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'cinema_clusters', key: 'id' },
        onDelete: 'CASCADE',
      },
      name: {
        type: Sequelize.STRING(50),
        allowNull: false,
        comment: 'VD: Phòng 1, Hall A, IMAX Screen',
      },
      type: {
        type: Sequelize.ENUM('2D', '3D', 'IMAX', '4DX', 'SCREENX'),
        defaultValue: '2D',
        allowNull: false,
      },
      total_rows: {
        type: Sequelize.INTEGER,
        allowNull: false,
        comment: 'Số hàng ghế (A, B, C...)',
      },
      total_cols: {
        type: Sequelize.INTEGER,
        allowNull: false,
        comment: 'Số cột ghế (1, 2, 3...)',
      },
      description: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
      },
    });

    await queryInterface.addIndex('rooms', ['cluster_id']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('rooms');
  }
};
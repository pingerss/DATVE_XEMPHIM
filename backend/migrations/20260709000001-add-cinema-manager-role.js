'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. Thêm cinema_manager vào ENUM role của bảng users
    await queryInterface.changeColumn('users', 'role', {
      type: Sequelize.ENUM('dev', 'investor', 'cluster_manager', 'cinema_manager', 'cinema_staff', 'customer'),
      defaultValue: 'customer',
      allowNull: false,
    });

    // 2. Tạo bảng cinema_manager_assignments
    await queryInterface.createTable('cinema_manager_assignments', {
      id: {
        type: Sequelize.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
      },
      user_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onDelete: 'CASCADE',
      },
      cluster_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'cinema_clusters', key: 'id' },
        onDelete: 'CASCADE',
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
      },
      assigned_by: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('cinema_manager_assignments', ['user_id', 'cluster_id']);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('cinema_manager_assignments');

    await queryInterface.changeColumn('users', 'role', {
      type: Sequelize.ENUM('dev', 'investor', 'cluster_manager', 'cinema_staff', 'customer'),
      defaultValue: 'customer',
      allowNull: false,
    });
  },
};

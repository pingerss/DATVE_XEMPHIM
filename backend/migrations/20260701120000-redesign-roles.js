'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // ─── 1. Đổi ENUM role trong bảng users ─────────────────
    // MySQL: phải ALTER COLUMN để đổi ENUM values
    await queryInterface.changeColumn('users', 'role', {
      type: Sequelize.ENUM('dev', 'investor', 'cluster_manager', 'cinema_staff', 'customer'),
      defaultValue: 'customer',
      allowNull: false,
    });

    // Mapping dữ liệu cũ sang mới (nếu có)
    await queryInterface.sequelize.query(
      `UPDATE users SET role = 'dev' WHERE role = 'admin'`
    ).catch(() => {});
    await queryInterface.sequelize.query(
      `UPDATE users SET role = 'cluster_manager' WHERE role = 'manager'`
    ).catch(() => {});
    await queryInterface.sequelize.query(
      `UPDATE users SET role = 'cinema_staff' WHERE role = 'staff'`
    ).catch(() => {});

    // ─── 2. Thêm status vào movie_distribution ─────────────
    await queryInterface.addColumn('movie_distribution', 'status', {
      type: Sequelize.ENUM('active', 'suspended', 'expired'),
      defaultValue: 'active',
      allowNull: false,
      after: 'revenue_share_pct',
    });

    await queryInterface.addColumn('movie_distribution', 'suspended_at', {
      type: Sequelize.DATE,
      allowNull: true,
      after: 'status',
    });

    await queryInterface.addColumn('movie_distribution', 'suspended_by', {
      type: Sequelize.INTEGER.UNSIGNED,
      allowNull: true,
      after: 'suspended_at',
    });

    await queryInterface.addColumn('movie_distribution', 'suspend_reason', {
      type: Sequelize.STRING(255),
      allowNull: true,
      after: 'suspended_by',
    });

    // ─── 3. Thêm created_by vào screenings ─────────────────
    await queryInterface.addColumn('screenings', 'created_by', {
      type: Sequelize.INTEGER.UNSIGNED,
      allowNull: true,
      after: 'cancelled_reason',
    });

    // ─── 4. Thêm fields vào bookings ───────────────────────
    await queryInterface.addColumn('bookings', 'booked_by', {
      type: Sequelize.INTEGER.UNSIGNED,
      allowNull: true,
      after: 'cancelled_at',
      comment: 'Staff user_id nếu đặt dùm, null nếu khách tự đặt',
    });

    await queryInterface.addColumn('bookings', 'booking_channel', {
      type: Sequelize.ENUM('online', 'counter'),
      defaultValue: 'online',
      allowNull: false,
      after: 'booked_by',
    });

    await queryInterface.addColumn('bookings', 'customer_name', {
      type: Sequelize.STRING(100),
      allowNull: true,
      after: 'booking_channel',
      comment: 'Tên khách walk-in (không cần tài khoản)',
    });

    await queryInterface.addColumn('bookings', 'customer_phone', {
      type: Sequelize.STRING(20),
      allowNull: true,
      after: 'customer_name',
      comment: 'SĐT khách walk-in',
    });
  },

  async down(queryInterface, Sequelize) {
    // Revert bookings
    await queryInterface.removeColumn('bookings', 'customer_phone');
    await queryInterface.removeColumn('bookings', 'customer_name');
    await queryInterface.removeColumn('bookings', 'booking_channel');
    await queryInterface.removeColumn('bookings', 'booked_by');

    // Revert screenings
    await queryInterface.removeColumn('screenings', 'created_by');

    // Revert movie_distribution
    await queryInterface.removeColumn('movie_distribution', 'suspend_reason');
    await queryInterface.removeColumn('movie_distribution', 'suspended_by');
    await queryInterface.removeColumn('movie_distribution', 'suspended_at');
    await queryInterface.removeColumn('movie_distribution', 'status');

    // Revert role ENUM
    await queryInterface.changeColumn('users', 'role', {
      type: Sequelize.ENUM('guest', 'customer', 'member', 'staff', 'manager', 'admin'),
      defaultValue: 'customer',
    });
  },
};

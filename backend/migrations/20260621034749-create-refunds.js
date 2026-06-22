'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('refunds', {
      id: {
        type: Sequelize.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
      },
      booking_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'bookings', key: 'id' },
      },
      payment_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'payments', key: 'id' },
      },
      amount: {
        type: Sequelize.DECIMAL(15, 0),
        allowNull: false,
      },
      reason: {
        type: Sequelize.STRING(500),
        allowNull: true,
      },
      status: {
        type: Sequelize.ENUM('pending', 'approved', 'rejected', 'processed'),
        defaultValue: 'pending',
      },
      gateway_refund_id: {
        type: Sequelize.STRING(100),
        allowNull: true,
        comment: 'ID hoàn tiền từ cổng thanh toán',
      },
      processed_by: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        comment: 'Admin duyệt hoàn tiền',
      },
      requested_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      processed_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
    });

    await queryInterface.addIndex('refunds', ['booking_id']);
    await queryInterface.addIndex('refunds', ['status']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('refunds');
  }
};
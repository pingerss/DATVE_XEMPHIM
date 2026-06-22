'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('payments', {
      id: {
        type: Sequelize.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
      },
      booking_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        unique: true,
        references: { model: 'bookings', key: 'id' },
        onDelete: 'CASCADE',
      },
      gateway: {
        type: Sequelize.ENUM('vnpay', 'momo', 'zalopay', 'cash', 'bank_transfer'),
        allowNull: false,
      },
      transaction_id: {
        type: Sequelize.STRING(100),
        unique: true,
        allowNull: true,
        comment: 'ID giao dịch nội bộ',
      },
      gateway_order_id: {
        type: Sequelize.STRING(100),
        allowNull: true,
        comment: 'Order ID phía cổng thanh toán gửi về',
      },
      amount: {
        type: Sequelize.DECIMAL(15, 0),
        allowNull: false,
      },
      currency: {
        type: Sequelize.CHAR(3),
        defaultValue: 'VND',
      },
      status: {
        type: Sequelize.ENUM('pending', 'success', 'failed', 'refunded'),
        defaultValue: 'pending',
      },
      gateway_status: {
        type: Sequelize.STRING(50),
        allowNull: true,
        comment: 'Status code từ cổng TT: VD: 00, 07, PAID',
      },
      payload_request: {
        type: Sequelize.JSON,
        allowNull: true,
        comment: 'Dữ liệu gửi sang cổng TT (để debug)',
      },
      payload_response: {
        type: Sequelize.JSON,
        allowNull: true,
        comment: 'Dữ liệu nhận về từ cổng TT (để debug)',
      },
      paid_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      created_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('payments', ['booking_id']);
    await queryInterface.addIndex('payments', ['gateway_order_id']);
    await queryInterface.addIndex('payments', ['status']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('payments');
  }
};
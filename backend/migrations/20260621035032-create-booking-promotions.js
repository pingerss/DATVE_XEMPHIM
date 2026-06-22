'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('booking_promotions', {
      id: {
        type: Sequelize.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
      },
      booking_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'bookings', key: 'id' },
        onDelete: 'CASCADE',
      },
      promotion_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'promotions', key: 'id' },
      },
      discount_amount: {
        type: Sequelize.DECIMAL(15, 0),
        allowNull: false,
        comment: 'Số tiền thực tế được giảm',
      },
    });

    await queryInterface.addIndex('booking_promotions', ['booking_id']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('booking_promotions');
  }
};
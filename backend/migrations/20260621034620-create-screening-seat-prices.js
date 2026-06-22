'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('screening_seat_prices', {
      id: {
        type: Sequelize.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
      },
      screening_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'screenings', key: 'id' },
        onDelete: 'CASCADE',
      },
      seat_type: {
        type: Sequelize.ENUM('standard', 'vip', 'couple', 'disabled'),
        allowNull: false,
      },
      price: {
        type: Sequelize.DECIMAL(12, 0),
        allowNull: false,
        comment: 'Giá override cho loại ghế này trong suất chiếu này',
      },
    });

    await queryInterface.addConstraint('screening_seat_prices', {
      fields: ['screening_id', 'seat_type'],
      type: 'unique',
      name: 'unique_screening_seat_type',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('screening_seat_prices');
  }
};
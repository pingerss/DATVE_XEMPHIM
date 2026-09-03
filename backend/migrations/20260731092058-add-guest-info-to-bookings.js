'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.changeColumn('bookings', 'user_id', {
      type: Sequelize.INTEGER.UNSIGNED,
      allowNull: true,
    });
    await queryInterface.addColumn('bookings', 'guest_name', {
      type: Sequelize.STRING(100),
      allowNull: true,
    });
    await queryInterface.addColumn('bookings', 'guest_email', {
      type: Sequelize.STRING(100),
      allowNull: true,
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('bookings', 'guest_email');
    await queryInterface.removeColumn('bookings', 'guest_name');
    await queryInterface.changeColumn('bookings', 'user_id', {
      type: Sequelize.INTEGER.UNSIGNED,
      allowNull: false,
    });
  }
};

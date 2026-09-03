'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('promotions', 'is_public', {
      type: Sequelize.BOOLEAN,
      defaultValue: true, // Existing promotions are public by default
      allowNull: false
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn('promotions', 'is_public');
  }
};

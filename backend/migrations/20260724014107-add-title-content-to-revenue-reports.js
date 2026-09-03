'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('cluster_revenue_reports', 'title', {
      type: Sequelize.STRING(255),
      allowNull: true
    });
    await queryInterface.addColumn('cluster_revenue_reports', 'content', {
      type: Sequelize.TEXT,
      allowNull: true
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn('cluster_revenue_reports', 'title');
    await queryInterface.removeColumn('cluster_revenue_reports', 'content');
  }
};

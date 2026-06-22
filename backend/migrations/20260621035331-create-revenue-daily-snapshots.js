'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('revenue_daily_snapshots', {
      id: {
        type: Sequelize.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
      },
      snapshot_date: {
        type: Sequelize.DATEONLY,
        allowNull: false,
      },
      cluster_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'cinema_clusters', key: 'id' },
      },
      movie_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'movies', key: 'id' },
      },
      total_bookings: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },
      total_tickets: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },
      ticket_revenue: {
        type: Sequelize.DECIMAL(15, 0),
        defaultValue: 0,
      },
      fnb_revenue: {
        type: Sequelize.DECIMAL(15, 0),
        defaultValue: 0,
      },
      discount_total: {
        type: Sequelize.DECIMAL(15, 0),
        defaultValue: 0,
      },
      net_revenue: {
        type: Sequelize.DECIMAL(15, 0),
        defaultValue: 0,
      },
    });

    await queryInterface.addConstraint('revenue_daily_snapshots', {
      fields: ['snapshot_date', 'cluster_id', 'movie_id'],
      type: 'unique',
      name: 'unique_daily_snapshot',
    });
    await queryInterface.addIndex('revenue_daily_snapshots', ['snapshot_date', 'cluster_id']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('revenue_daily_snapshots');
  }
};
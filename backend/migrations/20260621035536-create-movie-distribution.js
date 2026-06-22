'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('movie_distribution', {
      id: {
        type: Sequelize.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
      },
      movie_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'movies', key: 'id' },
        onDelete: 'CASCADE',
      },
      cluster_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'cinema_clusters', key: 'id' },
        onDelete: 'CASCADE',
      },
      distributed_by: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        comment: 'Admin phân phối',
      },
      valid_from: {
        type: Sequelize.DATEONLY,
        allowNull: false,
      },
      valid_to: {
        type: Sequelize.DATEONLY,
        allowNull: false,
      },
      max_screenings_per_day: {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: 'Số suất chiếu tối đa mỗi ngày. Null = không giới hạn',
      },
      revenue_share_pct: {
        type: Sequelize.DECIMAL(5, 2),
        allowNull: true,
        comment: '% doanh thu cụm rạp được giữ lại. VD: 40.00 = 40%',
      },
      created_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addConstraint('movie_distribution', {
      fields: ['movie_id', 'cluster_id'],
      type: 'unique',
      name: 'unique_movie_cluster',
    });
    await queryInterface.addIndex('movie_distribution', ['cluster_id', 'valid_from', 'valid_to']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('movie_distribution');
  }
};
'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('movie_distribution', 'cinema_id', {
      type: Sequelize.INTEGER.UNSIGNED,
      allowNull: true,
      references: {
        model: 'cinemas',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE',
    });
    try {
      await queryInterface.sequelize.query('CREATE INDEX idx_movie_id ON movie_distribution (movie_id)');
      await queryInterface.sequelize.query('ALTER TABLE movie_distribution DROP INDEX unique_movie_cluster');
    } catch (e) {
      // Ignored if already dropped
    }
    try {
      await queryInterface.sequelize.query('ALTER TABLE movie_distribution ADD CONSTRAINT unique_movie_cluster_cinema UNIQUE (movie_id, cluster_id, cinema_id)');
    } catch (e) {
      // Ignored if already added
    }
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('movie_distribution', 'cinema_id');
  }
};

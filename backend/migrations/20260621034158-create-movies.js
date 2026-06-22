'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('movies', {
      id: {
        type: Sequelize.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
      },
      title: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      title_en: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      slug: {
        type: Sequelize.STRING,
        allowNull: false,
        unique: true,
      },
      genre: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      sub_genre: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      duration_min: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      director: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      actors: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      country: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      language: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      age_limit: {
        type: Sequelize.INTEGER,
        allowNull: true,
        defaultValue: 0,
      },
      trailer_url: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      poster_url: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      banner_url: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      imdb_rating: {
        type: Sequelize.DECIMAL(3, 1),
        allowNull: true,
        defaultValue: 0.0,
      },
      avg_rating: {
        type: Sequelize.DECIMAL(3, 2),
        allowNull: true,
        defaultValue: 0.0,
      },
      review_count: {
        type: Sequelize.INTEGER,
        allowNull: true,
        defaultValue: 0,
      },
      status: {
        type: Sequelize.ENUM('now_showing', 'coming_soon', 'stopped'),
        allowNull: false,
        defaultValue: 'coming_soon',
      },
      release_date: {
        type: Sequelize.DATEONLY,
        allowNull: true,
      },
      end_date: {
        type: Sequelize.DATEONLY,
        allowNull: true,
      },
      created_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updated_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('movies', ['status']);
    await queryInterface.addIndex('movies', ['slug']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('movies');
  }
};
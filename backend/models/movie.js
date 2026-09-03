'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Movie extends Model {
    static associate(models) {
      if (models.Review) Movie.hasMany(models.Review, { foreignKey: 'movie_id', as: 'reviews' });
      if (models.MovieMedia) Movie.hasMany(models.MovieMedia, { foreignKey: 'movie_id', as: 'media' });
      if (models.Screening) Movie.hasMany(models.Screening, { foreignKey: 'movie_id', as: 'screenings' });
      if (models.UserFavorite) Movie.hasMany(models.UserFavorite, { foreignKey: 'movie_id', as: 'favorites' });
      if (models.MovieDistribution) Movie.hasMany(models.MovieDistribution, { foreignKey: 'movie_id', as: 'distributions' });
    }
  }

  Movie.init({
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    title: { type: DataTypes.STRING(200), allowNull: false },
    title_en: { type: DataTypes.STRING(200), allowNull: true },
    slug: { type: DataTypes.STRING(250), unique: true, allowNull: false },
    genre: { type: DataTypes.STRING(100), allowNull: false },
    sub_genre: { type: DataTypes.STRING(100), allowNull: true },
    duration_min: { type: DataTypes.INTEGER, allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    director: { type: DataTypes.STRING(200), allowNull: true },
    actors: { type: DataTypes.TEXT, allowNull: true },
    country: { type: DataTypes.STRING(100), allowNull: true },
    language: { type: DataTypes.STRING(50), allowNull: true },
    age_limit: { type: DataTypes.INTEGER, defaultValue: 0 },
    trailer_url: { type: DataTypes.STRING(500), allowNull: true },
    poster_url: { type: DataTypes.STRING(500), allowNull: true },
    banner_url: { type: DataTypes.STRING(500), allowNull: true },
    imdb_rating: { type: DataTypes.DECIMAL(3, 1), allowNull: true },
    avg_rating: { type: DataTypes.DECIMAL(3, 2), defaultValue: 0 },
    review_count: { type: DataTypes.INTEGER, defaultValue: 0 },
    status: {
      type: DataTypes.ENUM('coming_soon', 'now_showing', 'ended', 'hidden'),
      defaultValue: 'coming_soon',
    },
    release_date: { type: DataTypes.DATEONLY, allowNull: true },
    end_date: { type: DataTypes.DATEONLY, allowNull: true },
  }, {
    sequelize,
    modelName: 'Movie',
    tableName: 'movies',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  });

  return Movie;
};
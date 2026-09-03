'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class MovieMedia extends Model {
    static associate(models) {
      MovieMedia.belongsTo(models.Movie, { foreignKey: 'movie_id', as: 'movie' });
    }
  }

  MovieMedia.init({
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    movie_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    media_type: {
      type: DataTypes.ENUM('trailer', 'teaser', 'clip', 'image', 'poster'),
      allowNull: false,
    },
    url: { type: DataTypes.STRING(500), allowNull: false },
    title: { type: DataTypes.STRING(200), allowNull: true },
    is_primary: { type: DataTypes.BOOLEAN, defaultValue: false },
    sort_order: { type: DataTypes.INTEGER, defaultValue: 0 },
  }, {
    sequelize,
    modelName: 'MovieMedia',
    tableName: 'movie_media',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
  });

  return MovieMedia;
};
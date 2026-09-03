'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class UserFavorite extends Model {
    static associate(models) {
      UserFavorite.belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
      UserFavorite.belongsTo(models.Movie, { foreignKey: 'movie_id', as: 'movie' });
    }
  }

  UserFavorite.init({
    user_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, allowNull: false },
    movie_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, allowNull: false },
    created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  }, {
    sequelize,
    modelName: 'UserFavorite',
    tableName: 'user_favorites',
    timestamps: false,
  });

  return UserFavorite;
};

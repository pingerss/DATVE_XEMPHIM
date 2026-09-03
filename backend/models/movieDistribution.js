'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class MovieDistribution extends Model {
    static associate(models) {
      MovieDistribution.belongsTo(models.Movie, { foreignKey: 'movie_id', as: 'movie' });
      MovieDistribution.belongsTo(models.CinemaCluster, { foreignKey: 'cluster_id', as: 'cluster' });
      MovieDistribution.belongsTo(models.Cinema, { foreignKey: 'cinema_id', as: 'cinema' });
      MovieDistribution.belongsTo(models.User, { foreignKey: 'distributed_by', as: 'distributor' });
      MovieDistribution.belongsTo(models.User, { foreignKey: 'suspended_by', as: 'suspender' });
    }
  }

  MovieDistribution.init({
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    movie_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    cluster_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    cinema_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    distributed_by: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    valid_from: { type: DataTypes.DATEONLY, allowNull: false },
    valid_to: { type: DataTypes.DATEONLY, allowNull: false },
    max_screenings_per_day: { type: DataTypes.INTEGER, allowNull: true },
    revenue_share_pct: { type: DataTypes.DECIMAL(5, 2), allowNull: true },
    status: {
      type: DataTypes.ENUM('active', 'suspended', 'expired'),
      defaultValue: 'active',
      allowNull: false,
    },
    suspended_at: { type: DataTypes.DATE, allowNull: true },
    suspended_by: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    suspend_reason: { type: DataTypes.STRING(255), allowNull: true },
    created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  }, {
    sequelize,
    modelName: 'MovieDistribution',
    tableName: 'movie_distribution',
    timestamps: false,
  });

  return MovieDistribution;
};

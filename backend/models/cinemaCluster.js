'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class CinemaCluster extends Model {
    static associate(models) {
      if (models.Cinema) {
        CinemaCluster.hasMany(models.Cinema, { foreignKey: 'cluster_id', as: 'cinemas', onDelete: 'CASCADE' });
      }
      if (models.ClusterManagerAssignment) {
        CinemaCluster.hasMany(models.ClusterManagerAssignment, { foreignKey: 'cluster_id', as: 'managerAssignments', onDelete: 'CASCADE' });
      }
      if (models.MovieDistribution) {
        CinemaCluster.hasMany(models.MovieDistribution, { foreignKey: 'cluster_id', as: 'movieDistributions', onDelete: 'CASCADE' });
      }
      if (models.RevenueDailySnapshot) {
        CinemaCluster.hasMany(models.RevenueDailySnapshot, { foreignKey: 'cluster_id', as: 'revenueSnapshots' });
      }
    }
  }

  CinemaCluster.init({
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING(100), allowNull: false },
    slug: { type: DataTypes.STRING(150), unique: true, allowNull: false },
    address: { type: DataTypes.TEXT, allowNull: false },
    district: { type: DataTypes.STRING(100), allowNull: false },
    city: { type: DataTypes.STRING(100), allowNull: false },
    hotline: { type: DataTypes.STRING(20), allowNull: true },
    image_url: { type: DataTypes.STRING(500), allowNull: true },
    images: { type: DataTypes.JSON, allowNull: true },
    lat: { type: DataTypes.DECIMAL(10, 8), allowNull: true },
    lng: { type: DataTypes.DECIMAL(11, 8), allowNull: true },
    amenities: { type: DataTypes.JSON, allowNull: true },
    is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
  }, {
    sequelize,
    modelName: 'CinemaCluster',
    tableName: 'cinema_clusters',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  });

  return CinemaCluster;
};

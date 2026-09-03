'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Cinema extends Model {
    static associate(models) {
      Cinema.belongsTo(models.CinemaCluster, { foreignKey: 'cluster_id', as: 'cluster' });
      Cinema.hasMany(models.Room, { foreignKey: 'cinema_id', as: 'rooms', onDelete: 'CASCADE' });
      if (models.StaffAssignment) {
        Cinema.hasMany(models.StaffAssignment, { foreignKey: 'cinema_id', as: 'staffAssignments' });
      }
      if (models.CinemaManagerAssignment) {
        Cinema.hasMany(models.CinemaManagerAssignment, { foreignKey: 'cinema_id', as: 'managerAssignments' });
      }
      if (models.RevenueDailySnapshot) {
        Cinema.hasMany(models.RevenueDailySnapshot, { foreignKey: 'cinema_id', as: 'revenueSnapshots' });
      }
      if (models.PromotionCinema) {
        Cinema.hasMany(models.PromotionCinema, { foreignKey: 'cinema_id', as: 'promotionCinemas' });
        Cinema.belongsToMany(models.Promotion, {
          through: models.PromotionCinema,
          foreignKey: 'cinema_id',
          otherKey: 'promotion_id',
          as: 'promotions'
        });
      }
    }
  }

  Cinema.init({
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    cluster_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    name: { type: DataTypes.STRING(150), allowNull: false },
    slug: { type: DataTypes.STRING(200), unique: true, allowNull: false },
    address: { type: DataTypes.TEXT, allowNull: false },
    district: { type: DataTypes.STRING(100), allowNull: false },
    city: { type: DataTypes.STRING(100), allowNull: false },
    hotline: { type: DataTypes.STRING(20), allowNull: true },
    image_url: { type: DataTypes.STRING(500), allowNull: true },
    total_screens: { type: DataTypes.INTEGER, defaultValue: 0 },
    is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
  }, {
    sequelize,
    modelName: 'Cinema',
    tableName: 'cinemas',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  });

  return Cinema;
};

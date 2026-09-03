'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class RevenueDailySnapshot extends Model {
    static associate(models) {
      RevenueDailySnapshot.belongsTo(models.CinemaCluster, { foreignKey: 'cluster_id', as: 'cluster' });
      RevenueDailySnapshot.belongsTo(models.Movie, { foreignKey: 'movie_id', as: 'movie' });
      if (models.Cinema) {
        RevenueDailySnapshot.belongsTo(models.Cinema, { foreignKey: 'cinema_id', as: 'cinema' });
      }
    }
  }

  RevenueDailySnapshot.init({
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    snapshot_date: { type: DataTypes.DATEONLY, allowNull: false },
    cluster_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    movie_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    total_bookings: { type: DataTypes.INTEGER, defaultValue: 0 },
    total_tickets: { type: DataTypes.INTEGER, defaultValue: 0 },
    ticket_revenue: { type: DataTypes.DECIMAL(15, 0), defaultValue: 0 },
    fnb_revenue: { type: DataTypes.DECIMAL(15, 0), defaultValue: 0 },
    discount_total: { type: DataTypes.DECIMAL(15, 0), defaultValue: 0 },
    net_revenue: { type: DataTypes.DECIMAL(15, 0), defaultValue: 0 },
    cinema_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
  }, {
    sequelize,
    modelName: 'RevenueDailySnapshot',
    tableName: 'revenue_daily_snapshots',
    timestamps: false,
  });

  return RevenueDailySnapshot;
};

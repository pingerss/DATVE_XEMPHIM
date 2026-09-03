'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class ClusterRevenueReport extends Model {
    static associate(models) {
      ClusterRevenueReport.belongsTo(models.CinemaCluster, { foreignKey: 'cluster_id', as: 'cluster' });
      ClusterRevenueReport.belongsTo(models.User, { foreignKey: 'reported_by', as: 'reporter' });
    }
  }

  ClusterRevenueReport.init({
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    cluster_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    reported_by: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    period: { type: DataTypes.STRING(50), allowNull: false },
    title: { type: DataTypes.STRING(255), allowNull: true },
    content: { type: DataTypes.TEXT, allowNull: true },
    total_revenue: { type: DataTypes.DECIMAL(15, 2), allowNull: false, defaultValue: 0 },
    report_data: { type: DataTypes.JSON, allowNull: false },
    is_read: { type: DataTypes.BOOLEAN, defaultValue: false },
    read_at: { type: DataTypes.DATE, allowNull: true },
    created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  }, {
    sequelize,
    modelName: 'ClusterRevenueReport',
    tableName: 'cluster_revenue_reports',
    timestamps: false,
  });

  return ClusterRevenueReport;
};

'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class ClusterManagerAssignment extends Model {
    static associate(models) {
      ClusterManagerAssignment.belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
      ClusterManagerAssignment.belongsTo(models.CinemaCluster, { foreignKey: 'cluster_id', as: 'cluster' });
    }
  }

  ClusterManagerAssignment.init({
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    cluster_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    permissions: { type: DataTypes.JSON, allowNull: true },
    created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  }, {
    sequelize,
    modelName: 'ClusterManagerAssignment',
    tableName: 'cluster_manager_assignments',
    timestamps: false,
  });

  return ClusterManagerAssignment;
};

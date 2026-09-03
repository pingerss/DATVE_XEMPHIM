'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class CinemaManagerAssignment extends Model {
    static associate(models) {
      CinemaManagerAssignment.belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
      CinemaManagerAssignment.belongsTo(models.Cinema, { foreignKey: 'cinema_id', as: 'cinema' });
    }
  }

  CinemaManagerAssignment.init({
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    cinema_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
    assigned_by: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
  }, {
    sequelize,
    modelName: 'CinemaManagerAssignment',
    tableName: 'cinema_manager_assignments',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  });

  return CinemaManagerAssignment;
};

'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class StaffAssignment extends Model {
    static associate(models) {
      StaffAssignment.belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
      StaffAssignment.belongsTo(models.Cinema, { foreignKey: 'cinema_id', as: 'cinema' });
      StaffAssignment.belongsTo(models.User, { foreignKey: 'assigned_by', as: 'assigner' });
    }
  }

  StaffAssignment.init({
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    cinema_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    assigned_by: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
    created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  }, {
    sequelize,
    modelName: 'StaffAssignment',
    tableName: 'staff_assignments',
    timestamps: false,
  });

  return StaffAssignment;
};

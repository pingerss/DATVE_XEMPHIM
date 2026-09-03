'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class FnbCategory extends Model {
    static associate(models) {
      if (models.FnbItem) {
        FnbCategory.hasMany(models.FnbItem, { foreignKey: 'category_id', as: 'items', onDelete: 'CASCADE' });
      }
    }
  }

  FnbCategory.init({
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING(100), allowNull: false },
    icon_url: { type: DataTypes.STRING(500), allowNull: true },
    sort_order: { type: DataTypes.INTEGER, defaultValue: 0 },
  }, {
    sequelize,
    modelName: 'FnbCategory',
    tableName: 'fnb_categories',
    timestamps: false,
  });

  return FnbCategory;
};

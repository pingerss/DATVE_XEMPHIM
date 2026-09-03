'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class CinemaFnbStock extends Model {
    static associate(models) {
      CinemaFnbStock.belongsTo(models.Cinema, { foreignKey: 'cinema_id', as: 'cinema' });
      CinemaFnbStock.belongsTo(models.FnbItem, { foreignKey: 'fnb_item_id', as: 'fnbItem' });
    }
  }

  CinemaFnbStock.init({
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    cinema_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    fnb_item_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    stock_quantity: { type: DataTypes.INTEGER, defaultValue: 100, allowNull: false },
    is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
  }, {
    sequelize,
    modelName: 'CinemaFnbStock',
    tableName: 'cinema_fnb_stocks',
    timestamps: true,
    underscored: true,
  });

  return CinemaFnbStock;
};

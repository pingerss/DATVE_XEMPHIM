'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class FnbComboDetail extends Model {}

  FnbComboDetail.init({
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    combo_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    item_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    quantity: { type: DataTypes.INTEGER, defaultValue: 1 },
  }, {
    sequelize,
    modelName: 'FnbComboDetail',
    tableName: 'fnb_combo_details',
    timestamps: false,
  });

  return FnbComboDetail;
};

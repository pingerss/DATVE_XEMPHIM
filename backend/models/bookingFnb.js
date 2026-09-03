'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class BookingFnb extends Model {}

  BookingFnb.init({
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    booking_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    fnb_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    quantity: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
    unit_price: { type: DataTypes.DECIMAL(12, 0), allowNull: false },
  }, {
    sequelize,
    modelName: 'BookingFnb',
    tableName: 'booking_fnb',
    timestamps: false,
  });

  return BookingFnb;
};

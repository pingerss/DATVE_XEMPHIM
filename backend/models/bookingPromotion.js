'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class BookingPromotion extends Model {}

  BookingPromotion.init({
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    booking_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    promotion_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    discount_amount: { type: DataTypes.DECIMAL(15, 0), allowNull: false },
  }, {
    sequelize,
    modelName: 'BookingPromotion',
    tableName: 'booking_promotions',
    timestamps: false,
  });

  return BookingPromotion;
};

'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class ScreeningSeatPrice extends Model {
    static associate(models) {
      ScreeningSeatPrice.belongsTo(models.Screening, { foreignKey: 'screening_id', as: 'screening' });
    }
  }

  ScreeningSeatPrice.init({
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    screening_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    seat_type: {
      type: DataTypes.ENUM('standard', 'vip', 'couple', 'disabled'),
      allowNull: false,
    },
    price: { type: DataTypes.DECIMAL(12, 0), allowNull: false },
  }, {
    sequelize,
    modelName: 'ScreeningSeatPrice',
    tableName: 'screening_seat_prices',
    timestamps: false,
  });

  return ScreeningSeatPrice;
};

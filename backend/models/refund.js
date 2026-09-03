'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Refund extends Model {
    static associate(models) {
      Refund.belongsTo(models.Booking, { foreignKey: 'booking_id', as: 'booking' });
      Refund.belongsTo(models.Payment, { foreignKey: 'payment_id', as: 'payment' });
      Refund.belongsTo(models.User, { foreignKey: 'processed_by', as: 'processedByUser' });
    }
  }

  Refund.init({
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    booking_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    payment_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    amount: { type: DataTypes.DECIMAL(15, 0), allowNull: false },
    reason: { type: DataTypes.STRING(500), allowNull: true },
    status: {
      type: DataTypes.ENUM('pending', 'approved', 'rejected', 'processed'),
      defaultValue: 'pending',
      allowNull: false,
    },
    gateway_refund_id: { type: DataTypes.STRING(100), allowNull: true },
    processed_by: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    requested_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    processed_at: { type: DataTypes.DATE, allowNull: true },
  }, {
    sequelize,
    modelName: 'Refund',
    tableName: 'refunds',
    timestamps: false,
  });

  return Refund;
};

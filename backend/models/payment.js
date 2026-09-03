'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Payment extends Model {
    static associate(models) {
      Payment.belongsTo(models.Booking, { foreignKey: 'booking_id', as: 'booking' });
      if (models.Refund) {
        Payment.hasMany(models.Refund, { foreignKey: 'payment_id', as: 'refunds' });
      }
    }
  }

  Payment.init({
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    booking_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, unique: true },
    gateway: {
      type: DataTypes.ENUM('vnpay', 'momo', 'zalopay', 'cash', 'bank_transfer'),
      allowNull: false,
    },
    transaction_id: { type: DataTypes.STRING(100), unique: true, allowNull: true },
    gateway_order_id: { type: DataTypes.STRING(100), allowNull: true },
    amount: { type: DataTypes.DECIMAL(15, 0), allowNull: false },
    currency: { type: DataTypes.CHAR(3), defaultValue: 'VND' },
    status: {
      type: DataTypes.ENUM('pending', 'success', 'failed', 'refunded'),
      defaultValue: 'pending',
      allowNull: false,
    },
    gateway_status: { type: DataTypes.STRING(50), allowNull: true },
    payload_request: { type: DataTypes.JSON, allowNull: true },
    payload_response: { type: DataTypes.JSON, allowNull: true },
    paid_at: { type: DataTypes.DATE, allowNull: true },
    created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  }, {
    sequelize,
    modelName: 'Payment',
    tableName: 'payments',
    timestamps: false,
  });

  return Payment;
};

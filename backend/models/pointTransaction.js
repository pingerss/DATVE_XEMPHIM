'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class PointTransaction extends Model {
    static associate(models) {
      PointTransaction.belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
      if (models.Booking) {
        PointTransaction.belongsTo(models.Booking, { foreignKey: 'booking_id', as: 'booking' });
      }
    }
  }

  PointTransaction.init({
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    booking_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    points_delta: { type: DataTypes.INTEGER, allowNull: false },
    balance_after: { type: DataTypes.INTEGER, allowNull: false },
    reason: {
      type: DataTypes.ENUM('booking_reward', 'promo_redeem', 'tier_bonus', 'admin_adjust', 'expired'),
      allowNull: false,
    },
    note: { type: DataTypes.STRING(255), allowNull: true },
    created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  }, {
    sequelize,
    modelName: 'PointTransaction',
    tableName: 'point_transactions',
    timestamps: false,
  });

  return PointTransaction;
};

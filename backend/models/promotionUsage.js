'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class PromotionUsage extends Model {
    static associate(models) {
      PromotionUsage.belongsTo(models.Promotion, { foreignKey: 'promotion_id', as: 'promotion' });
      PromotionUsage.belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
      PromotionUsage.belongsTo(models.Booking, { foreignKey: 'booking_id', as: 'booking' });
    }
  }

  PromotionUsage.init({
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    promotion_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    booking_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    used_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  }, {
    sequelize,
    modelName: 'PromotionUsage',
    tableName: 'promotion_usages',
    timestamps: false,
  });

  return PromotionUsage;
};

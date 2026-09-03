'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class PromotionCinema extends Model {
    static associate(models) {
      PromotionCinema.belongsTo(models.Promotion, { foreignKey: 'promotion_id', as: 'promotion' });
      PromotionCinema.belongsTo(models.Cinema, { foreignKey: 'cinema_id', as: 'cinema' });
    }
  }

  PromotionCinema.init({
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    promotion_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    cinema_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  }, {
    sequelize,
    modelName: 'PromotionCinema',
    tableName: 'promotion_cinemas',
    timestamps: false,
  });

  return PromotionCinema;
};

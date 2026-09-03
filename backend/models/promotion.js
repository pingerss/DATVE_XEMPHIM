'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Promotion extends Model {
    static associate(models) {
      Promotion.belongsTo(models.Movie, { foreignKey: 'applicable_movie_id', as: 'applicableMovie' });
      Promotion.belongsTo(models.CinemaCluster, { foreignKey: 'cluster_id', as: 'cluster' });
      
      if (models.PromotionCinema) {
        Promotion.hasMany(models.PromotionCinema, { foreignKey: 'promotion_id', as: 'promotionCinemas' });
        Promotion.belongsToMany(models.Cinema, {
          through: models.PromotionCinema,
          foreignKey: 'promotion_id',
          otherKey: 'cinema_id',
          as: 'cinemas'
        });
      }
      
      if (models.Booking && models.BookingPromotion) {
        Promotion.belongsToMany(models.Booking, {
          through: models.BookingPromotion,
          foreignKey: 'promotion_id',
          otherKey: 'booking_id',
          as: 'bookings',
        });
      }
      
      if (models.PromotionUsage) {
        Promotion.hasMany(models.PromotionUsage, { foreignKey: 'promotion_id', as: 'usages' });
      }
    }
  }

  Promotion.init({
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    code: { type: DataTypes.STRING(50), unique: true, allowNull: false },
    name: { type: DataTypes.STRING(200), allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    type: {
      type: DataTypes.ENUM('percent', 'fixed', 'free_fnb', 'buy_x_get_y'),
      allowNull: false,
    },
    value: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    min_seats: { type: DataTypes.INTEGER, defaultValue: 1 },
    min_booking_amount: { type: DataTypes.DECIMAL(15, 0), defaultValue: 0 },
    applicable_weekday: { type: DataTypes.TINYINT, allowNull: true },
    applicable_movie_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    max_discount: { type: DataTypes.DECIMAL(15, 0), allowNull: true },
    max_uses: { type: DataTypes.INTEGER, allowNull: true },
    max_uses_per_user: { type: DataTypes.INTEGER, defaultValue: 1 },
    used_count: { type: DataTypes.INTEGER, defaultValue: 0 },
    is_member_only: { type: DataTypes.BOOLEAN, defaultValue: false },
    is_public: { type: DataTypes.BOOLEAN, defaultValue: true },
    is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
    valid_from: { type: DataTypes.DATE, allowNull: false },
    valid_to: { type: DataTypes.DATE, allowNull: false },
    cluster_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  }, {
    sequelize,
    modelName: 'Promotion',
    tableName: 'promotions',
    timestamps: false,
  });

  return Promotion;
};

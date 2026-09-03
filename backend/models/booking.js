'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Booking extends Model {
    static associate(models) {
      Booking.belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
      Booking.belongsTo(models.Screening, { foreignKey: 'screening_id', as: 'screening' });
      Booking.belongsTo(models.User, { foreignKey: 'cancelled_by', as: 'cancelledByUser' });
      
      // BookingSeat (alias cho tickets table) — dùng trong booking flow
      Booking.hasMany(models.BookingSeat, { foreignKey: 'booking_id', as: 'BookingSeats' });

      if (models.Ticket) {
        Booking.hasMany(models.Ticket, { foreignKey: 'booking_id', as: 'tickets', onDelete: 'CASCADE' });
      }
      if (models.Payment) {
        Booking.hasOne(models.Payment, { foreignKey: 'booking_id', as: 'payment', onDelete: 'CASCADE' });
      }
      if (models.Refund) {
        Booking.hasMany(models.Refund, { foreignKey: 'booking_id', as: 'refunds' });
      }
      if (models.FnbItem && models.BookingFnb) {
        Booking.belongsToMany(models.FnbItem, {
          through: models.BookingFnb,
          foreignKey: 'booking_id',
          otherKey: 'fnb_id',
          as: 'fnbItems',
        });
      }
      if (models.Promotion && models.BookingPromotion) {
        Booking.belongsToMany(models.Promotion, {
          through: models.BookingPromotion,
          foreignKey: 'booking_id',
          otherKey: 'promotion_id',
          as: 'promotions',
        });
      }
      if (models.PromotionUsage) {
        Booking.hasMany(models.PromotionUsage, { foreignKey: 'booking_id', as: 'promotionUsages' });
      }
      if (models.PointTransaction) {
        Booking.hasMany(models.PointTransaction, { foreignKey: 'booking_id', as: 'pointTransactions' });
      }
    }
  }

  Booking.init({
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    booking_code: { type: DataTypes.STRING(20), unique: true, allowNull: false },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    guest_name: { type: DataTypes.STRING(100), allowNull: true },
    guest_email: { type: DataTypes.STRING(100), allowNull: true },
    screening_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    status: {
      type: DataTypes.ENUM('pending', 'confirmed', 'cancelled', 'expired', 'refunded'),
      defaultValue: 'pending',
      allowNull: false,
    },
    seats_count: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    tickets_amount: { type: DataTypes.DECIMAL(15, 0), defaultValue: 0 },
    fnb_amount: { type: DataTypes.DECIMAL(15, 0), defaultValue: 0 },
    discount_amount: { type: DataTypes.DECIMAL(15, 0), defaultValue: 0 },
    final_amount: { type: DataTypes.DECIMAL(15, 0), defaultValue: 0 },
    qr_master: { type: DataTypes.TEXT, allowNull: true },
    cancel_reason: { type: DataTypes.STRING(255), allowNull: true },
    cancelled_by: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    booked_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    expires_at: { type: DataTypes.DATE, allowNull: false },
    cancel_deadline: { type: DataTypes.DATE, allowNull: true },
    confirmed_at: { type: DataTypes.DATE, allowNull: true },
    cancelled_at: { type: DataTypes.DATE, allowNull: true },
    booked_by: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    booking_channel: {
      type: DataTypes.ENUM('online', 'counter'),
      defaultValue: 'online',
      allowNull: false,
    },
    customer_name: { type: DataTypes.STRING(100), allowNull: true },
    customer_phone: { type: DataTypes.STRING(20), allowNull: true },
  }, {
    sequelize,
    modelName: 'Booking',
    tableName: 'bookings',
    timestamps: false,
  });

  return Booking;
};

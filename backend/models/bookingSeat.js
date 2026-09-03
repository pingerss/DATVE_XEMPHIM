'use strict';
const { Model } = require('sequelize');

/**
 * BookingSeat — alias model cho bảng `tickets`
 * Dùng để lưu trữ thông tin từng ghế trong một booking (pending → confirmed)
 * Tương đương với Ticket nhưng dùng tên BookingSeat trong booking flow
 * Khi booking confirmed, mỗi BookingSeat trở thành 1 Ticket chính thức
 */
module.exports = (sequelize, DataTypes) => {
  class BookingSeat extends Model {
    static associate(models) {
      BookingSeat.belongsTo(models.Booking, { foreignKey: 'booking_id' });
      BookingSeat.belongsTo(models.Seat, { foreignKey: 'seat_id', as: 'seat' });
    }
  }

  BookingSeat.init({
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    booking_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    seat_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    seat_label: { type: DataTypes.STRING(10), allowNull: false, defaultValue: '' },
    seat_type: {
      type: DataTypes.ENUM('standard', 'vip', 'couple', 'disabled'),
      allowNull: false,
      defaultValue: 'standard',
    },
    price: { type: DataTypes.DECIMAL(12, 0), allowNull: false, defaultValue: 0 },
    status: {
      type: DataTypes.ENUM('active', 'used', 'cancelled', 'transferred'),
      defaultValue: 'active',
    },
    qr_code: { type: DataTypes.TEXT, allowNull: true },
    qr_image_url: { type: DataTypes.STRING(500), allowNull: true },
    share_token: { type: DataTypes.STRING(100), unique: true, allowNull: true },
    is_checked_in: { type: DataTypes.BOOLEAN, defaultValue: false },
    checked_in_by: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    checked_in_at: { type: DataTypes.DATE, allowNull: true },
  }, {
    sequelize,
    modelName: 'BookingSeat',
    tableName: 'tickets',   // Trỏ vào cùng bảng tickets
    timestamps: false,
  });

  return BookingSeat;
};

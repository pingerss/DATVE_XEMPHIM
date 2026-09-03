'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Ticket extends Model {
    static associate(models) {
      Ticket.belongsTo(models.Booking, { foreignKey: 'booking_id', as: 'booking' });
      Ticket.belongsTo(models.Seat, { foreignKey: 'seat_id', as: 'seat' });
      Ticket.belongsTo(models.User, { foreignKey: 'checked_in_by', as: 'checkedInByUser' });
    }
  }

  Ticket.init({
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    booking_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    seat_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    seat_label: { type: DataTypes.STRING(10), allowNull: false },
    seat_type: {
      type: DataTypes.ENUM('standard', 'vip', 'couple', 'disabled'),
      allowNull: false,
    },
    price: { type: DataTypes.DECIMAL(12, 0), allowNull: false },
    qr_code: { type: DataTypes.TEXT, allowNull: true },
    qr_image_url: { type: DataTypes.STRING(500), allowNull: true },
    share_token: { type: DataTypes.STRING(100), unique: true, allowNull: true },
    status: {
      type: DataTypes.ENUM('active', 'used', 'cancelled', 'transferred'),
      defaultValue: 'active',
      allowNull: false,
    },
    is_checked_in: { type: DataTypes.BOOLEAN, defaultValue: false },
    checked_in_by: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    checked_in_at: { type: DataTypes.DATE, allowNull: true },
  }, {
    sequelize,
    modelName: 'Ticket',
    tableName: 'tickets',
    timestamps: false,
  });

  return Ticket;
};

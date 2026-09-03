'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Seat extends Model {
    static associate(models) {
      Seat.belongsTo(models.Room, { foreignKey: 'room_id', as: 'room' });
      if (models.Ticket) {
        Seat.hasMany(models.Ticket, { foreignKey: 'seat_id', as: 'tickets' });
      }
    }
  }

  Seat.init({
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    room_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    row_label: { type: DataTypes.CHAR(2), allowNull: false },
    col_number: { type: DataTypes.INTEGER, allowNull: false },
    seat_type: {
      type: DataTypes.ENUM('standard', 'vip', 'couple', 'disabled'),
      defaultValue: 'standard',
      allowNull: false,
    },
    price_modifier: { type: DataTypes.DECIMAL(4, 2), defaultValue: 1.00 },
    is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
  }, {
    sequelize,
    modelName: 'Seat',
    tableName: 'seats',
    timestamps: false,
  });

  return Seat;
};

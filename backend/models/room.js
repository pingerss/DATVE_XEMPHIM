'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Room extends Model {
    static associate(models) {
      Room.belongsTo(models.Cinema, { foreignKey: 'cinema_id', as: 'cinema' });
      if (models.Seat) {
        Room.hasMany(models.Seat, { foreignKey: 'room_id', as: 'seats', onDelete: 'CASCADE' });
      }
      if (models.Screening) {
        Room.hasMany(models.Screening, { foreignKey: 'room_id', as: 'screenings', onDelete: 'CASCADE' });
      }
    }
  }

  Room.init({
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    cinema_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    name: { type: DataTypes.STRING(50), allowNull: false },
    type: {
      type: DataTypes.ENUM('2D', '3D', 'IMAX', '4DX', 'SCREENX'),
      defaultValue: '2D',
      allowNull: false,
    },
    total_rows: { type: DataTypes.INTEGER, allowNull: false },
    total_cols: { type: DataTypes.INTEGER, allowNull: false },
    description: { type: DataTypes.STRING(255), allowNull: true },
    is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
  }, {
    sequelize,
    modelName: 'Room',
    tableName: 'rooms',
    timestamps: false,
  });

  return Room;
};

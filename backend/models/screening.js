'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Screening extends Model {
    static associate(models) {
      Screening.belongsTo(models.Movie, { foreignKey: 'movie_id', as: 'movie' });
      Screening.belongsTo(models.Room, { foreignKey: 'room_id', as: 'room' });
      if (models.ScreeningSeatPrice) {
        Screening.hasMany(models.ScreeningSeatPrice, { foreignKey: 'screening_id', as: 'seatPrices', onDelete: 'CASCADE' });
      }
      if (models.Booking) {
        Screening.hasMany(models.Booking, { foreignKey: 'screening_id', as: 'bookings' });
      }
    }
  }

  Screening.init({
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    movie_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    room_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    start_time: { type: DataTypes.DATE, allowNull: false },
    end_time: { type: DataTypes.DATE, allowNull: false },
    base_price: { type: DataTypes.DECIMAL(12, 0), allowNull: false },
    is_last_minute_deal: { type: DataTypes.BOOLEAN, defaultValue: false },
    deal_price: { type: DataTypes.DECIMAL(12, 0), allowNull: true },
    deal_threshold_pct: { type: DataTypes.INTEGER, allowNull: true },
    deal_window_min: { type: DataTypes.INTEGER, allowNull: true },
    status: {
      type: DataTypes.ENUM('scheduled', 'ongoing', 'finished', 'cancelled'),
      defaultValue: 'scheduled',
      allowNull: false,
    },
    is_hidden: { type: DataTypes.BOOLEAN, defaultValue: false },
    cancelled_reason: { type: DataTypes.STRING(255), allowNull: true },
    created_by: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
  }, {
    sequelize,
    modelName: 'Screening',
    tableName: 'screenings',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  });

  return Screening;
};

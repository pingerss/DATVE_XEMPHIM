'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class FnbItem extends Model {
    static associate(models) {
      FnbItem.belongsTo(models.FnbCategory, { foreignKey: 'category_id', as: 'category' });
      
      if (models.Booking && models.BookingFnb) {
        FnbItem.belongsToMany(models.Booking, {
          through: models.BookingFnb,
          foreignKey: 'fnb_id',
          otherKey: 'booking_id',
          as: 'bookings',
        });
      }
      
      if (models.FnbComboDetail) {
        FnbItem.belongsToMany(models.FnbItem, {
          through: models.FnbComboDetail,
          foreignKey: 'combo_id',
          otherKey: 'item_id',
          as: 'itemsInCombo',
        });
        FnbItem.belongsToMany(models.FnbItem, {
          through: models.FnbComboDetail,
          foreignKey: 'item_id',
          otherKey: 'combo_id',
          as: 'combosContainingItem',
        });
      }
    }
  }

  FnbItem.init({
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    category_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    name: { type: DataTypes.STRING(150), allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    price: { type: DataTypes.DECIMAL(12, 0), allowNull: false },
    image_url: { type: DataTypes.STRING(500), allowNull: true },
    min_seats: { type: DataTypes.INTEGER, defaultValue: 1 },
    max_seats: { type: DataTypes.INTEGER, allowNull: true },
    is_combo: { type: DataTypes.BOOLEAN, defaultValue: false },
    is_featured: { type: DataTypes.BOOLEAN, defaultValue: false },
    is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
    sort_order: { type: DataTypes.INTEGER, defaultValue: 0 },
  }, {
    sequelize,
    modelName: 'FnbItem',
    tableName: 'fnb_items',
    timestamps: false,
  });

  return FnbItem;
};

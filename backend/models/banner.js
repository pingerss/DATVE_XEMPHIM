'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Banner extends Model {}

  Banner.init({
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    title: { type: DataTypes.STRING(200), allowNull: false },
    image_url: { type: DataTypes.STRING(500), allowNull: false },
    mobile_image_url: { type: DataTypes.STRING(500), allowNull: true },
    link_url: { type: DataTypes.STRING(500), allowNull: true },
    link_target: {
      type: DataTypes.ENUM('movie', 'promotion', 'external', 'none'),
      defaultValue: 'none',
    },
    link_ref_id: { type: DataTypes.INTEGER, allowNull: true },
    position: { type: DataTypes.INTEGER, defaultValue: 0 },
    is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
    start_at: { type: DataTypes.DATE, allowNull: true },
    end_at: { type: DataTypes.DATE, allowNull: true },
  }, {
    sequelize,
    modelName: 'Banner',
    tableName: 'banners',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
  });

  return Banner;
};
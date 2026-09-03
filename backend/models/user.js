'use strict';
const { Model } = require('sequelize');
const bcrypt = require('bcryptjs');

module.exports = (sequelize, DataTypes) => {
  class User extends Model {
    // Kiểm tra mật khẩu khi đăng nhập
    async comparePassword(plainPassword) {
      if (!this.password_hash) return false;
      return bcrypt.compare(plainPassword, this.password_hash);
    }

    // Lấy thông tin public (không trả password)
    toPublicJSON() {
      const { password_hash, ...rest } = this.toJSON();
      return rest;
    }

    static associate(models) {
      User.hasMany(models.RefreshToken, { foreignKey: 'user_id', as: 'refreshTokens' });
      User.hasOne(models.Member, { foreignKey: 'user_id', as: 'member' });
      if (models.Booking) {
        User.hasMany(models.Booking, { foreignKey: 'user_id', as: 'bookings' });
      }
      if (models.Notification) {
        User.hasMany(models.Notification, { foreignKey: 'user_id', as: 'notifications' });
      }
      if (models.ClusterManagerAssignment) {
        User.hasMany(models.ClusterManagerAssignment, { foreignKey: 'user_id', as: 'clusterAssignments' });
      }
      if (models.CinemaManagerAssignment) {
        User.hasMany(models.CinemaManagerAssignment, { foreignKey: 'user_id', as: 'cinemaManagerAssignments' });
      }
      if (models.StaffAssignment) {
        User.hasMany(models.StaffAssignment, { foreignKey: 'user_id', as: 'staffAssignments' });
      }
    }
  }

  User.init({
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    email: { type: DataTypes.STRING(255), unique: true, allowNull: true },
    phone: { type: DataTypes.STRING(20), unique: true, allowNull: true },
    full_name: { type: DataTypes.STRING(100), allowNull: false },
    password_hash: { type: DataTypes.STRING(255), allowNull: true },
    role: {
      type: DataTypes.ENUM('dev', 'investor', 'cluster_manager', 'cinema_manager', 'cinema_staff', 'customer'),
      defaultValue: 'customer',
    },
    oauth_provider: {
      type: DataTypes.ENUM('local', 'google', 'facebook'),
      defaultValue: 'local',
    },
    oauth_id: { type: DataTypes.STRING(255), allowNull: true },
    is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
    is_verified: { type: DataTypes.BOOLEAN, defaultValue: false },
    avatar_url: { type: DataTypes.STRING(500), allowNull: true },
    date_of_birth: { type: DataTypes.DATEONLY, allowNull: true },
    gender: { type: DataTypes.ENUM('male', 'female', 'other'), allowNull: true },
  }, {
    sequelize,
    modelName: 'User',
    tableName: 'users',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    hooks: {
      // Tự động hash password trước khi lưu
      beforeCreate: async (user) => {
        if (user.password_hash) {
          user.password_hash = await bcrypt.hash(user.password_hash, 12);
        }
      },
      beforeUpdate: async (user) => {
        if (user.changed('password_hash') && user.password_hash) {
          user.password_hash = await bcrypt.hash(user.password_hash, 12);
        }
      },
    },
  });

  return User;
};
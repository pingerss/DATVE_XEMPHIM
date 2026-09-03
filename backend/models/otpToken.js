'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class OtpToken extends Model {
    isExpired() {
      return new Date() > new Date(this.expires_at);
    }

    isMaxAttempts() {
      return this.attempts >= 5;
    }
  }

  OtpToken.init({
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    identifier: { type: DataTypes.STRING(255), allowNull: false },
    token: { type: DataTypes.STRING(10), allowNull: false },
    purpose: {
      type: DataTypes.ENUM('register', 'forgot_password', 'verify_email', 'verify_phone', 'login'),
      allowNull: false,
    },
    channel: { type: DataTypes.ENUM('email', 'sms'), allowNull: false },
    attempts: { type: DataTypes.INTEGER, defaultValue: 0 },
    is_used: { type: DataTypes.BOOLEAN, defaultValue: false },
    expires_at: { type: DataTypes.DATE, allowNull: false },
  }, {
    sequelize,
    modelName: 'OtpToken',
    tableName: 'otp_tokens',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
  });

  return OtpToken;
};
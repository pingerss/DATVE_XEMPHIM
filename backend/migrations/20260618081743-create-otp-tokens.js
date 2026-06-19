'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('otp_tokens', {
      id: {
        type: Sequelize.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
      },
      identifier: {
        type: Sequelize.STRING(255),
        allowNull: false,
        comment: 'Email hoặc số điện thoại nhận OTP',
      },
      token: {
        type: Sequelize.STRING(10),
        allowNull: false,
        comment: 'Mã OTP 6 chữ số',
      },
      purpose: {
        type: Sequelize.ENUM('register', 'forgot_password', 'verify_email', 'verify_phone', 'login'),
        allowNull: false,
      },
      channel: {
        type: Sequelize.ENUM('email', 'sms'),
        allowNull: false,
      },
      attempts: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
        comment: 'Số lần nhập sai, max 5 lần',
      },
      is_used: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      expires_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      created_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('otp_tokens', ['identifier', 'purpose']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('otp_tokens');
  }
};
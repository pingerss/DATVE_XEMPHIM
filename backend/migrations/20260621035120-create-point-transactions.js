'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('point_transactions', {
      id: {
        type: Sequelize.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
      },
      user_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onDelete: 'CASCADE',
      },
      booking_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        references: { model: 'bookings', key: 'id' },
      },
      points_delta: {
        type: Sequelize.INTEGER,
        allowNull: false,
        comment: 'Dương = cộng điểm, âm = trừ điểm',
      },
      balance_after: {
        type: Sequelize.INTEGER,
        allowNull: false,
        comment: 'Số điểm còn lại sau giao dịch',
      },
      reason: {
        type: Sequelize.ENUM('booking_reward', 'promo_redeem', 'tier_bonus', 'admin_adjust', 'expired'),
        allowNull: false,
      },
      note: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      created_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('point_transactions', ['user_id']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('point_transactions');
  }
};